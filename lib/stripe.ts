import Stripe from "stripe";
import { assertEnv } from "@/lib/utils";

let _client: Stripe | null = null;

export function stripe(): Stripe {
  if (_client) return _client;
  _client = new Stripe(assertEnv("STRIPE_SECRET_KEY"), {
    apiVersion: "2025-02-24.acacia",
  });
  return _client;
}

export const PRICES = {
  monthly: () => assertEnv("STRIPE_PRICE_MONTHLY"),
  yearly: () => assertEnv("STRIPE_PRICE_YEARLY"),
};

export type Plan = "monthly" | "yearly";
