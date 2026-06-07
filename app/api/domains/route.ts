// Lists the current user's domains across all their sites.
// (Purchase POST lands here in Phase C — for now this is read-only.)

import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { serverError } from "@/lib/http";

export const runtime = "nodejs";

export async function GET() {
  const { supabase, user } = await requireUser();

  // RLS scopes this to the user's own sites' domains.
  const { data, error } = await supabase
    .from("domains")
    .select(
      "id, site_id, host, status, expires_at, created_at, sites!inner(slug, business_id, businesses!inner(user_id))",
    )
    .eq("sites.businesses.user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return serverError("domains:list", error, "Could not load domains.");
  }

  return NextResponse.json({ domains: data ?? [] });
}
