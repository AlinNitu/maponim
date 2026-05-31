import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe, isStripeTestMode, tierForPriceId } from "@/lib/stripe";
import type { Tier } from "@/lib/billing";
import { createAdminClient } from "@/lib/supabase/admin";
import { assertEnv } from "@/lib/utils";

export const runtime = "nodejs";
export const maxDuration = 60;

// Rank tiers for "best wins" reconciliation when a customer has multiple
// active subscriptions. Higher number = better.
const TIER_RANK: Record<Tier, number> = { free: 0, pro: 1, agency: 2 };

function tierForSub(sub: Stripe.Subscription): Tier {
  const priceId = sub.items?.data?.[0]?.price?.id;
  if (!priceId) return "pro";
  const matched = tierForPriceId(priceId);
  if (!matched) {
    console.warn(
      `[webhook] price ${priceId} did not match any STRIPE_PRICE_* env var — defaulting to pro. Check STRIPE_PRICE_AGENCY_MONTHLY/YEARLY are set.`,
    );
    return "pro";
  }
  return matched;
}

export async function POST(request: Request) {
  const sig = request.headers.get("stripe-signature");
  if (!sig) return new NextResponse("Missing signature", { status: 400 });

  const body = await request.text();
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(
      body,
      sig,
      assertEnv("STRIPE_WEBHOOK_SECRET"),
    );
  } catch (err) {
    return new NextResponse(
      `Webhook signature verification failed: ${err instanceof Error ? err.message : err}`,
      { status: 400 },
    );
  }

  const admin = createAdminClient();

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.metadata?.type === "domain") {
          await handleDomainPurchase(admin, session);
          break;
        }
        if (!session.customer || typeof session.customer !== "string") break;
        await reconcileCustomer(admin, session.customer);
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        // Domain subs are tracked on the `domains` table — don't touch tier.
        if (subscription.metadata?.type === "domain") break;
        const customerId = subscription.customer as string;
        await reconcileCustomer(admin, customerId);
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        if (subscription.metadata?.type === "domain") break;
        const customerId = subscription.customer as string;
        await reconcileCustomer(admin, customerId);
        break;
      }

      default:
        // Ignore unrelated events
        break;
    }
  } catch (err) {
    console.error(
      `Webhook handler failed for ${event.type}:`,
      err instanceof Error ? err.message : err,
    );
    return new NextResponse("Handler failed", { status: 500 });
  }

  return NextResponse.json({ received: true });
}

// Re-fetch all of a customer's subscriptions and set their profile to reflect
// the BEST active non-domain sub. This makes the webhook resilient to:
//   - duplicate active subs (picks highest tier, then newest)
//   - events arriving out of order
//   - .updated events from a dying/cancelling sub overwriting a healthy one
async function reconcileCustomer(
  admin: ReturnType<typeof createAdminClient>,
  customerId: string,
): Promise<void> {
  const all = await stripe().subscriptions.list({
    customer: customerId,
    status: "all",
    limit: 50,
  });

  const candidates = all.data.filter(
    (s) =>
      (s.status === "active" || s.status === "trialing") &&
      s.metadata?.type !== "domain",
  );

  // Pick the best: highest tier wins; ties broken by newest created_at.
  let chosen: Stripe.Subscription | null = null;
  let chosenTier: Tier = "free";
  for (const s of candidates) {
    const t = tierForSub(s);
    if (
      !chosen ||
      TIER_RANK[t] > TIER_RANK[chosenTier] ||
      (TIER_RANK[t] === TIER_RANK[chosenTier] && s.created > chosen.created)
    ) {
      chosen = s;
      chosenTier = t;
    }
  }

  if (chosen) {
    console.log(
      `[webhook] reconcile customer ${customerId} → tier=${chosenTier} sub=${chosen.id}`,
    );
    const { error } = await admin
      .from("profiles")
      .update({
        tier: chosenTier,
        stripe_customer_id: customerId,
        stripe_subscription_id: chosen.id,
        subscription_status: chosen.status,
        current_period_end: getPeriodEnd(chosen),
      })
      .eq("stripe_customer_id", customerId);
    if (error) {
      console.error(
        `[webhook] reconcile UPDATE FAILED for customer ${customerId} → tier=${chosenTier}: ${error.message}`,
      );
    }
  } else {
    console.log(
      `[webhook] reconcile customer ${customerId} → no active subs, demoting to free`,
    );
    const { error } = await admin
      .from("profiles")
      .update({
        tier: "free",
        stripe_subscription_id: null,
        subscription_status: "canceled",
        current_period_end: null,
      })
      .eq("stripe_customer_id", customerId);
    if (error) {
      console.error(
        `[webhook] reconcile DEMOTE FAILED for customer ${customerId}: ${error.message}`,
      );
    }
  }
}

function getPeriodEnd(subscription: Stripe.Subscription): string | null {
  const direct = (subscription as { current_period_end?: number })
    .current_period_end;
  if (typeof direct === "number") {
    return new Date(direct * 1000).toISOString();
  }
  const item = subscription.items?.data?.[0] as
    | { current_period_end?: number }
    | undefined;
  if (item && typeof item.current_period_end === "number") {
    return new Date(item.current_period_end * 1000).toISOString();
  }
  return null;
}

// ---------- Domain purchase (unchanged) ----------

async function handleDomainPurchase(
  admin: ReturnType<typeof createAdminClient>,
  session: Stripe.Checkout.Session,
) {
  const meta = session.metadata ?? {};
  const host = meta.host;
  const siteId = meta.site_id;
  const subscriptionId =
    typeof session.subscription === "string" ? session.subscription : null;

  if (!host || !siteId) {
    console.error("Domain purchase webhook missing metadata:", meta);
    return;
  }

  const { data: existing } = await admin
    .from("domains")
    .select("id")
    .or(
      subscriptionId
        ? `stripe_subscription_id.eq.${subscriptionId},host.eq.${host}`
        : `host.eq.${host}`,
    )
    .maybeSingle();
  if (existing) return;

  if (isStripeTestMode()) {
    const oneYearFromNow = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
    const { error } = await admin.from("domains").insert({
      site_id: siteId,
      host,
      status: "active",
      vercel_domain_id: `mock_${Math.random().toString(36).slice(2, 12)}`,
      stripe_subscription_id: subscriptionId,
      expires_at: oneYearFromNow.toISOString(),
    });
    if (error) {
      console.error("Mock domain insert failed:", error.message);
    }
    return;
  }

  // TODO(live mode): the new Vercel Registrar buy endpoint requires WHOIS
  // contact information per ICANN rules. We currently fail the purchase +
  // refund because we don't collect it yet.
  console.error(
    `Live-mode domain purchase for ${host} is not yet wired (missing contact-info collection). Refunding.`,
  );
  await refundDomainSubscription(subscriptionId);
  await admin.from("domains").insert({
    site_id: siteId,
    host,
    status: "error",
    stripe_subscription_id: subscriptionId,
    error:
      "Live-mode domain purchase is not yet wired — contact information collection is pending. Payment refunded.",
  });
}

async function refundDomainSubscription(
  subscriptionId: string | null,
): Promise<void> {
  if (!subscriptionId) return;
  try {
    await stripe().subscriptions.cancel(subscriptionId);
    const sub = await stripe().subscriptions.retrieve(subscriptionId, {
      expand: ["latest_invoice"],
    });
    const inv = sub.latest_invoice;
    if (inv && typeof inv === "object" && "payment_intent" in inv) {
      const pi = (inv as { payment_intent?: string | { id: string } | null })
        .payment_intent;
      if (pi) {
        const pid = typeof pi === "string" ? pi : pi.id;
        await stripe().refunds.create({ payment_intent: pid });
      }
    }
  } catch (err) {
    console.error(
      "Refund attempt failed (will need manual cleanup):",
      err instanceof Error ? err.message : err,
    );
  }
}
