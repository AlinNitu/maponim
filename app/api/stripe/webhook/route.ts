import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { assertEnv } from "@/lib/utils";

export const runtime = "nodejs";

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
        // Re-fetch via the SDK so the object shape matches our pinned API version.
        // Webhook payloads are serialized in the account's default API version,
        // which may differ from the SDK version (e.g. `current_period_end` was
        // moved to subscription items in newer versions).
        const subId = (event.data.object as Stripe.Subscription).id;
        const subscription = await stripe().subscriptions.retrieve(subId);
        await upsertSubscriptionToProfile(admin, subscription);
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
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

// `current_period_end` lives at the top level in older API versions and on the
// subscription item in newer ones. Try both, fall back to null.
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
