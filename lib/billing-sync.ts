// Single source of truth for "look at the user's Stripe state and update
// the profile to match". Called from three places:
//   - Stripe webhook (when an event fires)
//   - /api/billing/sync (user manually clicks "Refresh subscription")
//   - Dashboard server component (when ?upgraded= is present in the URL,
//     to defend against webhook delays/failures and Stripe redirect races)
//
// All three converge to the same logic. The only difference is HOW we
// identify the user's profile row: webhooks know the Stripe customer ID,
// the other two know the Supabase user ID.

import type Stripe from "stripe";
import { stripe, tierForPriceId } from "./stripe";
import { createAdminClient } from "./supabase/admin";
import type { Tier } from "./billing";

const TIER_RANK: Record<Tier, number> = { free: 0, pro: 1, agency: 2 };

function tierForSub(sub: Stripe.Subscription): Tier {
  const priceId = sub.items?.data?.[0]?.price?.id;
  if (!priceId) {
    console.warn(
      `[billing-sync] sub ${sub.id} has no price ID — defaulting to pro`,
    );
    return "pro";
  }
  const matched = tierForPriceId(priceId);
  if (!matched) {
    console.warn(
      `[billing-sync] price ${priceId} did not match any STRIPE_PRICE_* env var — defaulting to pro. Check that STRIPE_PRICE_AGENCY_MONTHLY/YEARLY are set.`,
    );
    return "pro";
  }
  return matched;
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

interface PickResult {
  chosen: Stripe.Subscription | null;
  chosenTier: Tier;
  considered: number;
}

/**
 * List the customer's subscriptions and pick the best active non-domain one.
 * Highest tier wins; ties broken by newest created_at.
 */
async function pickBestSubscription(customerId: string): Promise<PickResult> {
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

  return { chosen, chosenTier, considered: candidates.length };
}

export interface ReconcileResult {
  tier: Tier;
  subscription_id: string | null;
  considered: number;
  /** Set when the DB update failed (rare — Postgres constraint, etc). */
  error?: string;
}

/**
 * Reconcile by Stripe customer ID. Use this from the webhook, where we
 * receive `event.data.object.customer` and want to update the matching
 * profile row.
 */
export async function reconcileByCustomerId(
  customerId: string,
): Promise<ReconcileResult> {
  const admin = createAdminClient();
  const { chosen, chosenTier, considered } =
    await pickBestSubscription(customerId);

  if (chosen) {
    console.log(
      `[billing-sync] reconcile customer ${customerId} → tier=${chosenTier} sub=${chosen.id}`,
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
        `[billing-sync] UPDATE FAILED for customer ${customerId} → tier=${chosenTier}: ${error.message}`,
      );
      return {
        tier: chosenTier,
        subscription_id: chosen.id,
        considered,
        error: error.message,
      };
    }
    return { tier: chosenTier, subscription_id: chosen.id, considered };
  }

  console.log(
    `[billing-sync] reconcile customer ${customerId} → no active subs, demoting to free`,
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
      `[billing-sync] DEMOTE FAILED for customer ${customerId}: ${error.message}`,
    );
    return { tier: "free", subscription_id: null, considered, error: error.message };
  }
  return { tier: "free", subscription_id: null, considered };
}

/**
 * Reconcile by Supabase user ID. Use this from /api/billing/sync and from
 * the dashboard when ?upgraded= is present. Looks up the user's profile,
 * finds their Stripe customer ID, and updates the row keyed by user ID
 * (which is robust to stale stripe_customer_id values).
 *
 * Returns the resulting tier, OR { tier: "free", subscription_id: null,
 * considered: 0 } if the user has no Stripe customer yet (still on Free).
 */
export async function reconcileByUserId(
  userId: string,
): Promise<ReconcileResult> {
  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("stripe_customer_id")
    .eq("id", userId)
    .single();

  const customerId = profile?.stripe_customer_id;
  if (!customerId) {
    return { tier: "free", subscription_id: null, considered: 0 };
  }

  const { chosen, chosenTier, considered } =
    await pickBestSubscription(customerId);

  if (chosen) {
    const { error } = await admin
      .from("profiles")
      .update({
        tier: chosenTier,
        stripe_customer_id: customerId,
        stripe_subscription_id: chosen.id,
        subscription_status: chosen.status,
        current_period_end: getPeriodEnd(chosen),
      })
      .eq("id", userId);
    if (error) {
      return {
        tier: chosenTier,
        subscription_id: chosen.id,
        considered,
        error: error.message,
      };
    }
    return { tier: chosenTier, subscription_id: chosen.id, considered };
  }

  const { error } = await admin
    .from("profiles")
    .update({
      tier: "free",
      stripe_subscription_id: null,
      subscription_status: "canceled",
      current_period_end: null,
    })
    .eq("id", userId);
  if (error) {
    return { tier: "free", subscription_id: null, considered, error: error.message };
  }
  return { tier: "free", subscription_id: null, considered };
}
