import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe, isStripeTestMode } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { assertEnv } from "@/lib/utils";
import { reconcileByCustomerId } from "@/lib/billing-sync";
import { buyDomain, type DomainContact } from "@/lib/vercel";
import {
  advanceProvisioningOrder,
  refundDomainSubscription,
  describeBuyError,
} from "@/lib/domains-flow";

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
    // Test mode: skip Vercel entirely, insert a mock active row so the UX
    // is testable end-to-end without spending real money.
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

  // Live mode: pull the WHOIS contact info from the session metadata that the
  // purchase endpoint embedded, call Vercel's buy endpoint, and synchronously
  // poll the order for up to ~20s. Slower registrations get caught up by
  // the GET /api/domains polling on the frontend.
  const contact = parseContactFromMetadata(meta);
  if (!contact) {
    console.error(
      `[webhook] domain ${host} missing contact info in session metadata — refunding`,
    );
    await refundDomainSubscription(subscriptionId);
    await admin.from("domains").insert({
      site_id: siteId,
      host,
      status: "error",
      stripe_subscription_id: subscriptionId,
      error:
        "Missing contact information — please try again. Your payment has been refunded.",
    });
    return;
  }

  const wholesaleCents = Number(meta.wholesale_cents ?? 0);
  if (!wholesaleCents) {
    console.error(`[webhook] domain ${host} missing wholesale_cents — refunding`);
    await refundDomainSubscription(subscriptionId);
    await admin.from("domains").insert({
      site_id: siteId,
      host,
      status: "error",
      stripe_subscription_id: subscriptionId,
      error: "Internal error during purchase. Your payment has been refunded.",
    });
    return;
  }

  // Initiate the Vercel registrar buy. Use the wholesale price (what Vercel
  // expects) — not the retail price the customer paid us.
  let orderId: string;
  try {
    const result = await buyDomain({
      name: host,
      expectedPriceUsd: wholesaleCents / 100,
      autoRenew: false,
      years: 1,
      contact,
    });
    orderId = result.orderId;
  } catch (err) {
    console.error(
      `[webhook] buyDomain failed for ${host}:`,
      describeBuyError(err),
    );
    await refundDomainSubscription(subscriptionId);
    await admin.from("domains").insert({
      site_id: siteId,
      host,
      status: "error",
      stripe_subscription_id: subscriptionId,
      error: `Domain registration failed: ${describeBuyError(err)}. Your payment has been refunded.`,
    });
    return;
  }

  // Insert the provisioning row immediately so the user's preview page can
  // start polling. We have ~20s budget remaining (Stripe webhook deadline
  // is 30s; we've used some already). Poll Vercel a few times to try to
  // flip the row to 'active' before we return. Anything still pending will
  // be caught up by the frontend's polling loop hitting GET /api/domains.
  const { data: inserted, error: insertError } = await admin
    .from("domains")
    .insert({
      site_id: siteId,
      host,
      status: "provisioning",
      stripe_subscription_id: subscriptionId,
      vercel_order_id: orderId,
    })
    .select("id, host, status, vercel_order_id, stripe_subscription_id")
    .single();
  if (insertError || !inserted) {
    console.error(
      `[webhook] domain provisioning row insert failed for ${host}:`,
      insertError?.message ?? "no row returned",
    );
    return;
  }

  // Sync-poll the order for up to ~20s. Each iteration: query Vercel,
  // advance state if complete or failed, otherwise wait and retry.
  const deadline = Date.now() + 20_000;
  let row = inserted;
  while (Date.now() < deadline) {
    const result = await advanceProvisioningOrder(admin, row);
    if (result.status !== "provisioning") {
      // Order landed (active or error); we're done.
      return;
    }
    await new Promise((r) => setTimeout(r, 2500));
    // Re-fetch the row in case status changed via another path.
    const { data: refreshed } = await admin
      .from("domains")
      .select("id, host, status, vercel_order_id, stripe_subscription_id")
      .eq("id", inserted.id)
      .maybeSingle();
    if (!refreshed) return;
    row = refreshed;
    if (row.status !== "provisioning") return;
  }
  // Out of time — leave row as provisioning. Frontend polling will pick up.
}

/**
 * Reconstruct a DomainContact from the flat `contact_*` keys we wrote on
 * the Stripe session metadata. Returns null if any required field is
 * missing (we refund instead of trying to register with bad data).
 */
function parseContactFromMetadata(
  meta: Record<string, string | undefined>,
): DomainContact | null {
  const required = [
    "contact_firstName",
    "contact_lastName",
    "contact_email",
    "contact_phone",
    "contact_address1",
    "contact_city",
    "contact_state",
    "contact_zip",
    "contact_country",
  ] as const;
  for (const k of required) {
    if (!meta[k] || meta[k]!.trim() === "") return null;
  }
  return {
    firstName: meta.contact_firstName!,
    lastName: meta.contact_lastName!,
    email: meta.contact_email!,
    phone: meta.contact_phone!,
    address1: meta.contact_address1!,
    address2: meta.contact_address2 || undefined,
    city: meta.contact_city!,
    state: meta.contact_state!,
    zip: meta.contact_zip!,
    country: meta.contact_country!,
  };
}
