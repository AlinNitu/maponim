import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";

export type Tier = "free" | "pro";

function normalize(value: unknown): Tier {
  return value === "pro" ? "pro" : "free";
}

// Look up the tier of the business owner. Uses the admin client because the
// /s/<slug> renderer is unauthenticated and businesses/profiles are gated by
// owner-only RLS. Reading just the `tier` field is benign.
export async function getOwnerTierByBusinessId(
  businessId: string,
): Promise<Tier> {
  const admin = createAdminClient();
  const { data: biz } = await admin
    .from("businesses")
    .select("user_id")
    .eq("id", businessId)
    .maybeSingle();
  if (!biz?.user_id) return "free";

  const { data: profile } = await admin
    .from("profiles")
    .select("tier")
    .eq("id", biz.user_id)
    .maybeSingle();
  return normalize(profile?.tier);
}

// For an authenticated user reading their own profile — no admin client needed,
// RLS allows it.
export async function getCurrentUserTier(
  supabase: SupabaseClient,
  userId: string,
): Promise<Tier> {
  const { data: profile } = await supabase
    .from("profiles")
    .select("tier")
    .eq("id", userId)
    .maybeSingle();
  return normalize(profile?.tier);
}
