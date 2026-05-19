import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { slugify } from "@/lib/utils";

export const runtime = "nodejs";

const BodySchema = z.object({
  name: z.string().min(1).max(120),
  category: z.string().max(60).optional().default(""),
  city: z.string().max(80).optional().default(""),
  country: z.string().max(80).optional().default(""),
  phone: z.string().max(40).optional().default(""),
  address: z.string().max(240).optional().default(""),
  website: z.string().max(240).optional().default(""),
  google_place_id: z.string().max(120).optional(),
  google_maps_uri: z.string().max(240).optional(),
  reservation_link: z.string().max(240).optional(),
  order_link: z.string().max(240).optional(),
  cta_preference: z
    .enum(["reserve", "call", "directions", "order", "menu"])
    .optional(),
  rating: z.number().optional(),
  user_rating_count: z.number().int().optional(),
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

  const baseSlug = slugify(body.name) || "site";
  let slug = baseSlug;
  for (let i = 0; i < 5; i++) {
    const { data: existing } = await supabase
      .from("businesses")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();
    if (!existing) break;
    slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
  }

  const social: Record<string, string> = {};
  if (body.reservation_link) social.reservation = body.reservation_link;
  if (body.order_link) social.order = body.order_link;
  if (body.google_maps_uri) social.google_maps = body.google_maps_uri;
  if (body.rating) social.rating = String(body.rating);
  if (body.user_rating_count)
    social.user_rating_count = String(body.user_rating_count);

  const { data: biz, error } = await supabase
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
    })
    .select("id")
    .single();

  if (error || !biz) {
    return new NextResponse(error?.message ?? "Insert failed", { status: 500 });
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
