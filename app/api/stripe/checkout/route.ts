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
  tier: z.enum(["pro", "agency"]).default("pro"),
});

function priceFor(tier: "pro" | "agency", plan: "monthly" | "yearly"): string {
  if (tier === "agency") {
    return plan === "monthly" ? PRICES.agencyMonthly() : PRICES.agencyYearly();
  }
  return plan === "monthly" ? PRICES.proMonthly() : PRICES.proYearly();
}

// Statuses we treat as "the user already has a plan." past_due/unpaid are
// included so we modify the existing subscription instead of creating a
// duplicate while they sort out a billing issue.
const ACTIVE_STATUSES = new Set<string>([
  "active",
  "trialing",
  "past_due",
  "unpaid",
]);

export async function POST(request: Request) {
  if (PAID_PLANS_DISCONTINUED) {
    return new NextResponse(DISCONTINUED_API_MESSAGE, { status: 410 });
  }
  const { supabase, user } = await requireUser();
  const parsed = BodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return new NextResponse(parsed.error.message, { status: 400 });
  }

  // Ensure the user has a Stripe customer attached, creating one on first
  // checkout. We store the ID on profiles so webhook events can find the user.
  const { data: profile } = await supabase
    .from("profiles")
    .select("stripe_customer_id, email")
    .eq("id", user.id)
    .single();

  let customerId = profile?.stripe_customer_id ?? null;
  if (!customerId) {
    const customer = await stripe().customers.create({
      email: profile?.email ?? user.email,
      metadata: { user_id: user.id },
    });
    customerId = customer.id;
    await supabase
      .from("profiles")
      .update({ stripe_customer_id: customerId })
      .eq("id", user.id);
  }

  const priceId = priceFor(parsed.data.tier, parsed.data.plan);

  const origin =
    process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin;

  // Consolidate active non-domain subscriptions. If the user has 0 → new
  // Checkout. If 1 → update its price (or no-op if already correct). If >1
  // → keep the newest, cancel the rest, then update the survivor. This
  // self-heals past states where a buggy code path created duplicates.
  const subs = await stripe().subscriptions.list({
    customer: customerId,
    status: "all",
    limit: 50,
  });
  const activeNonDomain = subs.data
    .filter(
      (s) => ACTIVE_STATUSES.has(s.status) && s.metadata?.type !== "domain",
    )
    .sort((a, b) => b.created - a.created); // newest first

  if (activeNonDomain.length === 0) {
    // First-time checkout flow.
    const session = await stripe().checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${origin}/dashboard?upgraded=${parsed.data.tier}`,
      cancel_url: `${origin}/pricing`,
      allow_promotion_codes: true,
      subscription_data: {
        metadata: { user_id: user.id },
      },
    });
    if (!session.url) {
      return new NextResponse("Could not create checkout session", {
        status: 500,
      });
    }
    return NextResponse.json({ url: session.url });
  }

  const keep = activeNonDomain[0];
  const duplicates = activeNonDomain.slice(1);

  // Cancel any duplicate active subs (defensive — should be zero in steady
  // state, but cleans up if anything ever creates more than one).
  for (const dup of duplicates) {
    try {
      await stripe().subscriptions.cancel(dup.id, { invoice_now: false });
      console.warn(
        `[checkout] cancelled duplicate sub ${dup.id} for customer ${customerId}`,
      );
    } catch (err) {
      console.error(
        `[checkout] failed to cancel duplicate sub ${dup.id}:`,
        err instanceof Error ? err.message : err,
      );
    }
  }

  // If the survivor already has the requested price, skip the Stripe write —
  // just sync the profile in case it drifted.
  const currentPriceId = keep.items.data[0]?.price?.id;
  const itemId = keep.items.data[0]?.id;

  if (currentPriceId !== priceId) {
    if (!itemId) {
      return new NextResponse(
        "Existing subscription has no items — please contact support.",
        { status: 500 },
      );
    }
    // If the user is switching between monthly and yearly billing, we MUST
    // reset the billing cycle anchor to today. Without this, Stripe keeps
    // the original anchor (e.g. one year out for a yearly→monthly switch),
    // which means a brand-new annual subscriber who switches intervals
    // gets the new tier for free until their old anchor date. With
    // anchor=now, Stripe immediately prorates correctly and starts billing
    // on the new interval.
    const currentInterval = keep.items.data[0]?.price?.recurring?.interval;
    const newInterval = parsed.data.plan === "monthly" ? "month" : "year";
    const intervalChanged =
      Boolean(currentInterval) && currentInterval !== newInterval;

    await stripe().subscriptions.update(keep.id, {
      items: [{ id: itemId, price: priceId }],
      proration_behavior: "always_invoice",
      metadata: { user_id: user.id },
      ...(intervalChanged && { billing_cycle_anchor: "now" as const }),
    });
  }

  // Optimistic profile sync so the redirect lands on a fresh tier; the
  // webhook will reconcile authoritatively.
  await supabase
    .from("profiles")
    .update({
      tier: parsed.data.tier,
      stripe_subscription_id: keep.id,
    })
    .eq("id", user.id);

  return NextResponse.json({
    url: `${origin}/dashboard?upgraded=${parsed.data.tier}`,
  });
}
