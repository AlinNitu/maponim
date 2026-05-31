// User-triggered "re-read my Stripe state" endpoint. Useful when the webhook
// missed an event (e.g. was deployed after the event fired) or got into a
// bad state. Authenticated; only syncs the calling user's own profile.

import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { stripe, tierForPriceId } from "@/lib/stripe";
import type { Tier } from "@/lib/billing";

export const runtime = "nodejs";

const TIER_RANK: Record<Tier, number> = { free: 0, pro: 1, agency: 2 };

function tierForSub(sub: Stripe.Subscription): Tier {
  const priceId = sub.items?.data?.[0]?.price?.id;
  if (!priceId) return "pro";
  return tierForPriceId(priceId) ?? "pro";
}

export async function POST() {
  const { supabase, user } = await requireUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("stripe_customer_id")
    .eq("id", user.id)
    .single();

  const customerId = profile?.stripe_customer_id;
  if (!customerId) {
    return NextResponse.json({ tier: "free", source: "no-stripe-customer" });
  }

  const admin = createAdminClient();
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
    const { error } = await admin
      .from("profiles")
      .update({
        tier: chosenTier,
        stripe_customer_id: customerId,
        stripe_subscription_id: chosen.id,
        subscription_status: chosen.status,
      })
      .eq("id", user.id);
    if (error) {
      return new NextResponse(`Profile update failed: ${error.message}`, {
        status: 500,
      });
    }
    return NextResponse.json({
      tier: chosenTier,
      subscription_id: chosen.id,
      considered: candidates.length,
    });
  }

  const { error } = await admin
    .from("profiles")
    .update({
      tier: "free",
      stripe_subscription_id: null,
      subscription_status: "canceled",
    })
    .eq("id", user.id);
  if (error) {
    return new NextResponse(`Profile update failed: ${error.message}`, {
      status: 500,
    });
  }
  return NextResponse.json({
    tier: "free",
    considered: 0,
  });
}
