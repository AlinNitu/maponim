import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe, isStripeTestMode } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { assertEnv } from "@/lib/utils";
import {
  buyDomain,
  addDomainToProject,
  VercelApiError,
} from "@/lib/vercel";

export const runtime = "nodejs";
export const maxDuration = 60;

// Stripe-status → our tier mapping. Anything other than active/trialing demotes
// the user to free (canceled, unpaid, past_due, incomplete, etc).
function tierFromStatus(status: Stripe.Subscription.Status): "free" | "pro" {
  return status === "active" || status === "trialing" ? "pro" : "free";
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

        // Domain purchase has its own provisioning path; everything else is a
        // Pro plan upgrade.
        if (session.metadata?.type === "domain") {
          await handleDomainPurchase(admin, session);
          break;
        }

        if (!session.subscription || typeof session.subscription !== "string") {
          break;
        }
        const subscription = await stripe().subscriptions.retrieve(
          session.subscription,
        );
        await upsertSubscriptionToProfile(admin, subscription);
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const subId = (event.data.object as Stripe.Subscription).id;
        const subscription = await stripe().subscriptions.retrieve(subId);
        // Domain subscriptions are tracked on the `domains` table — don't touch
        // the user's tier when they fire.
        if (subscription.metadata?.type === "domain") break;
        await upsertSubscriptionToProfile(admin, subscription);
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        if (subscription.metadata?.type === "domain") {
          // Domain renewal cancelled. Per spec, the domain stays live until its
          // current registration expires — Vercel won't auto-renew because we
          // passed renew=false. Nothing to do here for MVP.
          break;
        }
        const customerId = subscription.customer as string;
        await admin
          .from("profiles")
          .update({
            tier: "free",
            subscription_status: subscription.status,
            stripe_subscription_id: null,
          })
          .eq("stripe_customer_id", customerId);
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

async function upsertSubscriptionToProfile(
  admin: ReturnType<typeof createAdminClient>,
  subscription: Stripe.Subscription,
) {
  const customerId = subscription.customer as string;
  await admin
    .from("profiles")
    .update({
      tier: tierFromStatus(subscription.status),
      stripe_customer_id: customerId,
      stripe_subscription_id: subscription.id,
      subscription_status: subscription.status,
      current_period_end: getPeriodEnd(subscription),
    })
    .eq("stripe_customer_id", customerId);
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

// ---------- Domain purchase ----------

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

  // Idempotency — Stripe may deliver the same event twice. If we already have
  // a row for this subscription or host, do nothing.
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

  // Test mode: skip real purchase, insert a mock row so the UX is testable end
  // to end without spending real money.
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

  // Live mode: real Vercel purchase + project attachment.
  const wholesaleCents = Number(meta.wholesale_cents) || 0;
  const expectedPriceUsd = wholesaleCents / 100;

  try {
    const purchase = await buyDomain({
      name: host,
      expectedPriceUsd,
      renew: false, // we control renewals through Stripe
    });

    // Attach to our Vercel project so middleware routing works. Best-effort —
    // if this fails we still record the purchase; the domain is registered to
    // our account and can be attached manually.
    try {
      await addDomainToProject(host);
    } catch (attachErr) {
      console.error(
        `Vercel project-attach failed for ${host}:`,
        attachErr instanceof Error ? attachErr.message : attachErr,
      );
    }

    await admin.from("domains").insert({
      site_id: siteId,
      host,
      status: "active",
      vercel_domain_id: purchase.vercelDomainId,
      stripe_subscription_id: subscriptionId,
      expires_at: purchase.expiresAt?.toISOString() ?? null,
    });
  } catch (err) {
    console.error(
      `Vercel domain purchase failed for ${host}:`,
      err instanceof Error ? err.message : err,
    );
    await refundDomainSubscription(subscriptionId);
    await admin.from("domains").insert({
      site_id: siteId,
      host,
      status: "error",
      stripe_subscription_id: subscriptionId,
      error:
        err instanceof VercelApiError
          ? `Vercel API ${err.status}: ${JSON.stringify(err.payload)}`
          : err instanceof Error
            ? err.message
            : String(err),
    });
  }
}

// Cancel the subscription + refund the most recent invoice when a domain
// purchase fails after we already charged the customer.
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
