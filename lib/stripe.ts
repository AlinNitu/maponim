import Stripe from "stripe";
import { assertEnv } from "@/lib/utils";
import type { Tier } from "@/lib/billing";

let _client: Stripe | null = null;

export function stripe(): Stripe {
  if (_client) return _client;
  _client = new Stripe(assertEnv("STRIPE_SECRET_KEY"), {
    apiVersion: "2025-02-24.acacia",
  });
  return _client;
}

// Price IDs per tier. Pro is required; Agency is optional until Slice B is
// shipped (env vars not set yet → tierForPriceId() returns "pro" for safety).
export const PRICES = {
  proMonthly: () => assertEnv("STRIPE_PRICE_MONTHLY"),
  proYearly: () => assertEnv("STRIPE_PRICE_YEARLY"),
  agencyMonthly: () => assertEnv("STRIPE_PRICE_AGENCY_MONTHLY"),
  agencyYearly: () => assertEnv("STRIPE_PRICE_AGENCY_YEARLY"),
};

export type Plan = "monthly" | "yearly";

/**
 * Resolve a Stripe price ID to one of our tiers. Returns null if the ID
 * doesn't match any of the configured prices (caller should default to "pro"
 * for backwards-compat — we only had one paid plan historically).
 */
export function tierForPriceId(priceId: string): Tier | null {
  const proMonthly = process.env.STRIPE_PRICE_MONTHLY;
  const proYearly = process.env.STRIPE_PRICE_YEARLY;
  const agencyMonthly = process.env.STRIPE_PRICE_AGENCY_MONTHLY;
  const agencyYearly = process.env.STRIPE_PRICE_AGENCY_YEARLY;

  if (priceId === agencyMonthly || priceId === agencyYearly) return "agency";
  if (priceId === proMonthly || priceId === proYearly) return "pro";
  return null;
}

// Detects whether we're running against Stripe test keys. We use this to skip
// real Vercel domain purchases when we're testing the flow with fake cards —
// Vercel has no sandbox so otherwise we'd spend real money provisioning
// domains that nobody actually paid for.
export function isStripeTestMode(): boolean {
  const key = process.env.STRIPE_SECRET_KEY ?? "";
  return key.startsWith("sk_test_");
}
