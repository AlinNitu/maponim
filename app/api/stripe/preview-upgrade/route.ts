// Returns a Stripe proration preview for an in-place subscription upgrade.
// The pricing page calls this BEFORE actually triggering the upgrade so the
// user sees exactly what their card will be charged today + when the new
// rate takes over.
//
// Three response kinds for the caller to branch on:
//   - "new_customer"   → user has no active sub; UI should send them to
//                        regular checkout instead.
//   - "same_plan"      → already on the requested tier+plan; UI says
//                        "you're already on this plan".
//   - "upgrade"        → returns the prorated amount due today and the
//                        next billing date so UI can render a confirmation
//                        modal.

import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { stripe, PRICES } from "@/lib/stripe";
import {
  PAID_PLANS_DISCONTINUED,
  DISCONTINUED_API_MESSAGE,
} from "@/lib/billing";

export const runtime = "nodejs";

const BodySchema = z.object({
  plan: z.enum(["monthly", "yearly"]),
  tier: z.enum(["pro", "agency"]),
});

const ACTIVE_STATUSES = new Set<string>([
  "active",
  "trialing",
  "past_due",
  "unpaid",
]);

function priceFor(tier: "pro" | "agency", plan: "monthly" | "yearly"): string {
  if (tier === "agency") {
    return plan === "monthly" ? PRICES.agencyMonthly() : PRICES.agencyYearly();
  }
  return plan === "monthly" ? PRICES.proMonthly() : PRICES.proYearly();
}

export async function POST(request: Request) {
  if (PAID_PLANS_DISCONTINUED) {
    return new NextResponse(DISCONTINUED_API_MESSAGE, { status: 410 });
  }
  const { supabase, user } = await requireUser();
  const parsed = BodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return new NextResponse(parsed.error.message, { status: 400 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("stripe_customer_id")
    .eq("id", user.id)
    .single();

  const customerId = profile?.stripe_customer_id;
  if (!customerId) {
    return NextResponse.json({ kind: "new_customer" });
  }

  // Find the active non-domain sub (the same one /api/stripe/checkout
  // would target).
  const subs = await stripe().subscriptions.list({
    customer: customerId,
    status: "all",
    limit: 50,
  });
  const existing = subs.data
    .filter(
      (s) => ACTIVE_STATUSES.has(s.status) && s.metadata?.type !== "domain",
    )
    .sort((a, b) => b.created - a.created)[0];

  if (!existing) {
    return NextResponse.json({ kind: "new_customer" });
  }

  const newPriceId = priceFor(parsed.data.tier, parsed.data.plan);
  const itemId = existing.items.data[0]?.id;
  const currentPriceId = existing.items.data[0]?.price?.id;

  if (!itemId) {
    return new NextResponse("Existing subscription has no items", {
      status: 500,
    });
  }

  if (currentPriceId === newPriceId) {
    return NextResponse.json({ kind: "same_plan" });
  }

  // Ask Stripe what the next invoice would look like if we updated the sub
  // to the new price. We don't actually charge anything here. We try
  // retrieveUpcoming first (universally supported across recent SDK
  // versions), then createPreview (newer API) as fallback.
  let preview: { amount_due: number; currency: string } | undefined;
  let lastErr: unknown;
  type PreviewFn = (args: unknown) => Promise<{
    amount_due: number;
    currency: string;
  }>;
  const invoices = stripe().invoices as unknown as {
    createPreview?: PreviewFn;
    retrieveUpcoming?: PreviewFn;
  };

  // Match the real upgrade flow EXACTLY: use `always_invoice` (so the
  // preview shows today's prorated charge), and if the user is switching
  // intervals (monthly ↔ yearly), reset the billing cycle anchor to now.
  // Without the anchor reset, a yearly subscriber switching to monthly
  // would see "$0 due today, next charge in 1 year" — which would also be
  // what we'd actually do, and that's the revenue leak we're closing.
  const currentInterval = existing.items.data[0]?.price?.recurring?.interval;
  const newInterval = parsed.data.plan === "monthly" ? "month" : "year";
  const intervalChanged =
    Boolean(currentInterval) && currentInterval !== newInterval;

  if (typeof invoices.retrieveUpcoming === "function") {
    try {
      preview = await invoices.retrieveUpcoming({
        customer: customerId,
        subscription: existing.id,
        subscription_items: [{ id: itemId, price: newPriceId }],
        subscription_proration_behavior: "always_invoice",
        ...(intervalChanged && { subscription_billing_cycle_anchor: "now" }),
      });
    } catch (err) {
      lastErr = err;
      console.warn(
        "[preview-upgrade] retrieveUpcoming failed, will try createPreview:",
        err instanceof Error ? err.message : err,
      );
    }
  }

  if (!preview && typeof invoices.createPreview === "function") {
    try {
      preview = await invoices.createPreview({
        customer: customerId,
        subscription: existing.id,
        subscription_details: {
          items: [{ id: itemId, price: newPriceId }],
          proration_behavior: "always_invoice",
          ...(intervalChanged && { billing_cycle_anchor: "now" }),
        },
      });
    } catch (err) {
      lastErr = err;
    }
  }

  if (!preview) {
    const msg = lastErr instanceof Error ? lastErr.message : String(lastErr);
    console.error("[preview-upgrade] all Stripe preview attempts failed:", msg);
    return new NextResponse("Could not preview the upgrade. Please try again.", {
      status: 500,
    });
  }

  // current_period_end can live on the subscription or the first item
  // depending on Stripe API version — pick whichever has it.
  const subDirectEnd = (existing as { current_period_end?: number })
    .current_period_end;
  const subItemEnd = (
    existing.items.data[0] as { current_period_end?: number } | undefined
  )?.current_period_end;
  const nextBillingUnix =
    typeof subDirectEnd === "number"
      ? subDirectEnd
      : typeof subItemEnd === "number"
        ? subItemEnd
        : null;

  return NextResponse.json({
    kind: "upgrade",
    amount_due_cents: preview.amount_due,
    currency: preview.currency,
    next_billing_at: nextBillingUnix
      ? new Date(nextBillingUnix * 1000).toISOString()
      : null,
    new_tier: parsed.data.tier,
    new_plan: parsed.data.plan,
  });
}
