import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { serverError } from "@/lib/http";
import { createAdminClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/utils";
import {
  getCurrentUserTier,
  getTierConfig,
  PAID_PLANS_DISCONTINUED,
} from "@/lib/billing";
import { ARCHETYPE_IDS } from "@/lib/business/taxonomy";

export const runtime = "nodejs";

function randomSuffix() {
  return Math.random().toString(36).slice(2, 6);
}

// Slug uniqueness is global (table-level constraint), but the authenticated
// client can only see the current user's rows via RLS. Use the service-role
// admin client so the check sees every existing slug.
async function findFreeSlug(base: string): Promise<string> {
  const admin = createAdminClient();
  const { data: baseHit } = await admin
    .from("businesses")
    .select("id")
    .eq("slug", base)
    .maybeSingle();
  if (!baseHit) return base;
  for (let i = 0; i < 8; i++) {
    const candidate = `${base}-${randomSuffix()}`;
    const { data: hit } = await admin
      .from("businesses")
      .select("id")
      .eq("slug", candidate)
      .maybeSingle();
    if (!hit) return candidate;
  }
  throw new Error("Could not find a unique slug after 8 attempts");
}

const BodySchema = z.object({
  name: z.string().min(1).max(120),
  category: z.string().max(60).optional().default(""),
  archetype: z.enum(ARCHETYPE_IDS).optional(),
  city: z.string().max(80).optional().default(""),
  country: z.string().max(80).optional().default(""),
  phone: z.string().max(40).optional().default(""),
  address: z.string().max(240).optional().default(""),
  website: z.string().max(240).optional().default(""),
  google_place_id: z.string().max(120).optional(),
  google_maps_uri: z.string().max(240).optional(),
  reservation_link: z.string().max(240).optional(),
  order_link: z.string().max(240).optional(),
  facebook: z.string().max(240).optional(),
  instagram: z.string().max(240).optional(),
  tiktok: z.string().max(240).optional(),
  cta_preference: z
    .enum(["reserve", "call", "directions", "order", "menu"])
    .optional(),
  rating: z.number().optional(),
  user_rating_count: z.number().int().optional(),
  language: z.enum(["en", "es"]).default("en"),
  theme: z
    .enum(["teal", "blue", "purple", "pink", "red", "orange", "amber"])
    .default("teal"),
  importedReviews: z.array(z.string()).default([]),
});

export async function POST(request: Request) {
  const { supabase, user } = await requireUser();
  const json = await request.json();
  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) {
    return new NextResponse(parsed.error.message, { status: 400 });
  }
  const body = parsed.data;

  // Enforce per-tier site cap. Count current businesses (one site per
  // business) and refuse if at limit, regardless of whether a site has been
  // built for them yet — the cap is on creation, so users can't accumulate
  // unbuilt drafts.
  const tier = await getCurrentUserTier(supabase, user.id);
  const cfg = getTierConfig(tier);
  const { count: currentCount, error: countError } = await supabase
    .from("businesses")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);
  if (countError) {
    return serverError("businesses:quota-check", countError, "Could not check site quota.");
  }
  if ((currentCount ?? 0) >= cfg.sites) {
    const upgradePath = PAID_PLANS_DISCONTINUED
      ? null
      : tier === "free"
        ? "Pro"
        : tier === "pro"
          ? "Agency"
          : null;
    const upgradeHint = upgradePath
      ? ` Upgrade to ${upgradePath} for more.`
      : "";
    return new NextResponse(
      `You've reached your site limit (${cfg.sites} on ${cfg.label}).${upgradeHint}`,
      { status: 403 },
    );
  }

  const baseSlug = slugify(body.name) || "site";
  let slug: string;
  try {
    slug = await findFreeSlug(baseSlug);
  } catch (err) {
    return serverError("businesses:slug-alloc", err, "Could not create the site. Please try again.");
  }

  const social: Record<string, string> = {};
  if (body.archetype) social.archetype = body.archetype;
  if (body.reservation_link) social.reservation = body.reservation_link;
  if (body.order_link) social.order = body.order_link;
  if (body.google_maps_uri) social.google_maps = body.google_maps_uri;
  if (body.facebook) social.facebook = body.facebook.trim();
  if (body.instagram) social.instagram = body.instagram.trim();
  if (body.tiktok) social.tiktok = body.tiktok.trim();
  if (body.rating) social.rating = String(body.rating);
  if (body.user_rating_count)
    social.user_rating_count = String(body.user_rating_count);

  // Retry on Postgres unique-constraint violation (code 23505) — handles the
  // race where another user grabs our slug between findFreeSlug and INSERT.
  let biz: { id: string } | null = null;
  let lastError: { code?: string; message?: string } | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, error } = await supabase
      .from("businesses")
      .insert({
        user_id: user.id,
        name: body.name,
        slug,
        google_place_id: body.google_place_id ?? null,
        category: body.category || null,
        city: body.city || null,
        country: body.country || null,
        phone: body.phone || null,
        address: body.address || null,
        website: body.website || null,
        social,
        cta_preference: body.cta_preference ?? null,
        language: body.language,
        theme: body.theme,
      })
      .select("id")
      .single();
    if (data) {
      biz = data;
      break;
    }
    lastError = error;
    if (error?.code === "23505") {
      slug = `${baseSlug}-${randomSuffix()}`;
      continue;
    }
    break;
  }

  if (!biz) {
    return serverError("businesses:insert", lastError, "Could not create the site. Please try again.");
  }

  if (body.importedReviews.length > 0) {
    const rows = body.importedReviews
      .filter((t) => t.trim().length > 0)
      .map((t) => ({
        business_id: biz.id,
        source: "google_places" as const,
        text: t.trim(),
      }));
    if (rows.length > 0) {
      await supabase.from("reviews").insert(rows);
    }
  }

  return NextResponse.json({ id: biz.id, slug });
}
