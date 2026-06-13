// Cron endpoint: scan for `provisioning` domain rows and advance them.
//
// This is the safety net for the "user navigates away during provisioning"
// case. Without it, a row that the webhook's 20-second sync poll didn't
// finish stays in `provisioning` until someone hits GET /api/domains for
// that user — which might be never if they closed the tab and never
// returned. With this, Vercel Cron hits us every 5 minutes and converges
// any stragglers automatically.
//
// Reuses the same `advanceProvisioningOrder` function as the webhook sync
// loop and the GET /api/domains opportunistic poll, so all three paths
// share one source of truth for state transitions (active / error /
// remains provisioning) and refund behaviour.
//
// Authentication: Vercel Cron sends `Authorization: Bearer <CRON_SECRET>`
// when the CRON_SECRET env var is set. We reject anything that doesn't
// match, so a random visitor can't drain our Vercel API quota.

import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { advanceProvisioningOrder } from "@/lib/domains-flow";

export const runtime = "nodejs";
export const maxDuration = 60;

// Hard cap so a flood of stuck rows can't make a single cron run exceed
// the function timeout. Healthy state should be 0-1 provisioning rows
// across the whole user base at any moment.
const BATCH_LIMIT = 100;

export async function GET(request: Request) {
  // Verify the cron secret. Vercel sends it as a Bearer token automatically
  // when CRON_SECRET is set on the project.
  const expected = process.env.CRON_SECRET;
  if (!expected) {
    console.warn(
      "[cron/poll-domains] CRON_SECRET is not configured — refusing to run",
    );
    return new NextResponse("Cron not configured", { status: 503 });
  }
  const auth = request.headers.get("authorization");
  if (auth !== `Bearer ${expected}`) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const admin = createAdminClient();

  // Fetch all provisioning rows globally that have a Vercel order ID we
  // can poll. Rows without an order ID can't be advanced from here.
  const { data: rows, error } = await admin
    .from("domains")
    .select("id, host, status, vercel_order_id, stripe_subscription_id")
    .eq("status", "provisioning")
    .not("vercel_order_id", "is", null)
    .limit(BATCH_LIMIT);

  if (error) {
    console.error("[cron/poll-domains] DB query failed:", error.message);
    return new NextResponse(`Query failed: ${error.message}`, { status: 500 });
  }

  if (!rows || rows.length === 0) {
    return NextResponse.json({ total: 0, completed: 0, failed: 0, still_pending: 0 });
  }

  // Run all advances in parallel. Each call is bounded by a single Vercel
  // API roundtrip; with BATCH_LIMIT=100 we're well under any rate limit.
  const results = await Promise.allSettled(
    rows.map((row) => advanceProvisioningOrder(admin, row)),
  );

  let completed = 0;
  let failed = 0;
  let still_pending = 0;
  let rejected = 0;
  for (const r of results) {
    if (r.status === "rejected") {
      rejected++;
      continue;
    }
    if (r.value.status === "active") completed++;
    else if (r.value.status === "error") failed++;
    else still_pending++;
  }

  console.log(
    `[cron/poll-domains] processed=${rows.length} completed=${completed} failed=${failed} still_pending=${still_pending} rejected=${rejected}`,
  );

  return NextResponse.json({
    total: rows.length,
    completed,
    failed,
    still_pending,
    rejected,
  });
}
