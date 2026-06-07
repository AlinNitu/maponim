import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe, isStripeTestMode } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { assertEnv } from "@/lib/utils";
import { reconcileByCustomerId } from "@/lib/billing-sync";

export const runtime = "nodejs";
export const maxDuration = 60;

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
        await reconcileByCustomerId(session.customer);
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        if (subscription.metadata?.type === "domain") break;
        await reconcileByCustomerId(subscription.customer as string);
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        if (subscription.metadata?.type === "domain") break;
        await reconcileByCustomerId(subscription.customer as string);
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

  // Idempotency check: skip if this domain (by subscription or host) already
  // exists. Use separate .eq() queries rather than a single interpolated .or()
  // filter string — that avoids any PostgREST filter-injection risk from the
  // Stripe-supplied metadata values (commas/parens could otherwise alter the
  // filter), at the cost of one extra round trip in this non-hot webhook path.
  let existing: { id: string } | null = null;
  if (subscriptionId) {
    const { data } = await admin
      .from("domains")
      .select("id")
      .eq("stripe_subscription_id", subscriptionId)
      .maybeSingle();
    existing = data;
  }
  if (!existing) {
    const { data } = await admin
      .from("domains")
      .select("id")
      .eq("host", host)
      .maybeSingle();
    existing = data;
  }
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
