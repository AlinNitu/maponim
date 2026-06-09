// Lists the current user's domains across all their sites. Also opportunistically
// advances any `provisioning` rows by re-checking Vercel — this is how slow
// registrations (>20s, past the webhook's sync-poll budget) get caught up.

import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { serverError } from "@/lib/http";
import { createAdminClient } from "@/lib/supabase/admin";
import { advanceProvisioningOrder } from "@/lib/domains-flow";

export const runtime = "nodejs";

export async function GET() {
  const { supabase, user } = await requireUser();

  // RLS scopes this to the user's own sites' domains.
  const { data, error } = await supabase
    .from("domains")
    .select(
      "id, site_id, host, status, expires_at, created_at, vercel_order_id, stripe_subscription_id, sites!inner(slug, business_id, businesses!inner(user_id))",
    )
    .eq("sites.businesses.user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return serverError("domains:list", error, "Could not load domains.");
  }

  const rows = data ?? [];

  // Opportunistic catch-up: any provisioning row with an orderId gets one
  // Vercel poll per request. Frontend polling (every ~2s) means we'll
  // converge quickly even for slow registrations.
  const provisioning = rows.filter(
    (r) => r.status === "provisioning" && r.vercel_order_id,
  );
  if (provisioning.length > 0) {
    const admin = createAdminClient();
    await Promise.all(
      provisioning.map((r) =>
        advanceProvisioningOrder(admin, {
          id: r.id,
          host: r.host,
          status: r.status,
          vercel_order_id: r.vercel_order_id,
          stripe_subscription_id: r.stripe_subscription_id,
        }).catch((err) => {
          console.error(
            `[domains:list] advance failed for ${r.host}:`,
            err instanceof Error ? err.message : err,
          );
        }),
      ),
    );

    // Re-fetch to return up-to-date statuses now that we've potentially
    // advanced rows. Skip if no rows changed (we don't know for sure, so
    // refetch unconditionally — cheap query).
    const { data: refreshed } = await supabase
      .from("domains")
      .select(
        "id, site_id, host, status, expires_at, created_at, sites!inner(slug, business_id, businesses!inner(user_id))",
      )
      .eq("sites.businesses.user_id", user.id)
      .order("created_at", { ascending: false });
    return NextResponse.json({ domains: refreshed ?? [] });
  }

  return NextResponse.json({ domains: rows });
}
