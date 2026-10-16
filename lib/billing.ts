import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";

export type Tier = "free" | "pro" | "agency";

// Maponim is being wound down. Paid plans (Pro/Agency) and custom-domain
// purchases are discontinued; only the Free plan remains functional. This
// flag is the single switch read by the pricing page, the dashboard, the
// domain flow and the Stripe/domain API routes. Flip to `false` to restore
// the paid flows (nothing has been deleted, only gated).
export const PAID_PLANS_DISCONTINUED = true;

/** User-facing disclaimer shown wherever a paid plan or domain used to be offered. */
export const DISCONTINUED_NOTICE =
  "Maponim is being discontinued. Paid plans and custom domains are no longer available — only the Free plan can be used.";

/** Short HTTP body for API routes that used to start a paid flow. */
export const DISCONTINUED_API_MESSAGE =
  "Maponim is being discontinued. Paid plans and domain purchases are no longer available.";

// Per-tier configuration is the single source of truth for what each plan
// includes. Read from this everywhere instead of branching on `tier === "pro"`
// so adding a new tier (or tuning the numbers) is a one-file change.
export interface TierConfig {
  /** Max number of business sites the user can have at once. */
  sites: number;
  /** Max builds (`/api/businesses/[id]/build`) per rolling hour. */
  buildsPerHour: number;
  /** Max builds per rolling day. */
  buildsPerDay: number;
  /** Max Google Places resolves per rolling hour. */
  resolvesPerHour: number;
  /** Max raw Google Places lookups (search/details endpoints) per rolling hour. */
  placeLookupsPerHour: number;
  /** Max domain availability searches (each fans out to ~13 Vercel calls) per rolling hour. */
  domainSearchesPerHour: number;
  /** Max custom domains the user can have active at once. */
  domains: number;
  /** True if the Maponim watermark should be rendered on the published site. */
  watermark: boolean;
  /** True if the build should auto-generate an AI cinemagraph hero (Tier 2). */
  cinemagraph: boolean;
  /** Display name for UI surfaces. */
  label: string;
}

const CONFIG: Record<Tier, TierConfig> = {
  free: {
    sites: 1,
    buildsPerHour: 3,
    buildsPerDay: 5,
    resolvesPerHour: 20,
    placeLookupsPerHour: 40,
    domainSearchesPerHour: 40,
    domains: 0,
    watermark: true,
    cinemagraph: false,
    label: "Free",
  },
  pro: {
    sites: 10,
    buildsPerHour: 10,
    buildsPerDay: 30,
    resolvesPerHour: 60,
    placeLookupsPerHour: 120,
    domainSearchesPerHour: 150,
    domains: 1,
    watermark: false,
    cinemagraph: true,
    label: "Pro",
  },
  agency: {
    sites: 50,
    buildsPerHour: 30,
    buildsPerDay: 100,
    resolvesPerHour: 200,
    placeLookupsPerHour: 400,
    domainSearchesPerHour: 400,
    domains: 5,
    watermark: false,
    cinemagraph: true,
    label: "Agency",
  },
};

export function getTierConfig(tier: Tier): TierConfig {
  return CONFIG[tier];
}

/** True if the tier is any paid plan (pro or agency). */
export function isPaidTier(tier: Tier): boolean {
  return tier !== "free";
}

function normalize(value: unknown): Tier {
  if (value === "agency") return "agency";
  if (value === "pro") return "pro";
  return "free";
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
