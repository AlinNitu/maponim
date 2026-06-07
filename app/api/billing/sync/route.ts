// User-triggered "re-read my Stripe state" endpoint. Useful when the webhook
// missed an event (e.g. was deployed after the event fired) or got into a
// bad state. Authenticated; only syncs the calling user's own profile.

import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { serverError } from "@/lib/http";
import { reconcileByUserId } from "@/lib/billing-sync";

export const runtime = "nodejs";

export async function POST() {
  const { user } = await requireUser();
  const result = await reconcileByUserId(user.id);
  if (result.error) {
    return serverError("billing:sync", result.error, "Could not sync billing status. Please try again.");
  }
  return NextResponse.json({
    tier: result.tier,
    subscription_id: result.subscription_id,
    considered: result.considered,
  });
}
