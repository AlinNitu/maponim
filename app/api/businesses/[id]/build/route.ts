// One-shot endpoint: review analysis + site generation + photo fetch.
// Replaces the separate /analyze and /generate routes the wizard used to call.

import { NextResponse, after } from "next/server";
import { requireUser } from "@/lib/auth";
import { analyzeReviews } from "@/lib/ai/analyze";
import { generateSiteContent } from "@/lib/ai/generate";
import type { SiteContent } from "@/lib/ai/schemas";
import { places } from "@/lib/places";
import { fetchAndStorePhotos, type StoredPhotoSet } from "@/lib/places/photos";
import { generateAndAttachCinemagraph } from "@/lib/media/cinemagraph";
import { cinemagraphEnabled } from "@/lib/media/flags";
import {
  resolveArchetype,
  getArchetype,
  ARCHETYPE_IDS,
  type Archetype,
} from "@/lib/business/taxonomy";
import { resolveCta, type AvailableLinks } from "@/lib/business/cta";
import { ANTHROPIC_MODEL } from "@/lib/anthropic";
import { getCurrentUserTier, getTierConfig } from "@/lib/billing";
import { checkBuildLimit, rateLimitMessage } from "@/lib/ratelimit";
import { getStrings, type Language } from "@/lib/i18n";
import type { Theme } from "@/lib/themes";

export const runtime = "nodejs";
// Headroom for the after() cinemagraph step (image-to-video can take a couple
// of minutes); the response itself is returned well before this.
export const maxDuration = 300;

function buildDirectionsHref({
  placeId,
  name,
  address,
}: {
  placeId?: string | null;
  name: string;
  address?: string | null;
}): string | undefined {
  const url = new URL("https://www.google.com/maps/dir/");
  url.searchParams.set("api", "1");
  if (placeId) {
    url.searchParams.set("destination", name);
    url.searchParams.set("destination_place_id", placeId);
    return url.toString();
  }
  if (address) {
    url.searchParams.set("destination", address);
    return url.toString();
  }
  return undefined;
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { supabase, user } = await requireUser();

  // Rate limit before doing any expensive work.
  const tier = await getCurrentUserTier(supabase, user.id);
  const rl = await checkBuildLimit(user.id, tier);
  if (!rl.success) {
    return new NextResponse(rateLimitMessage("build", rl, tier), {
      status: 429,
      headers: { "Retry-After": String(rl.retryAfterSeconds) },
    });
  }

  const { data: biz } = await supabase
    .from("businesses")
    .select(
      "id, user_id, name, slug, google_place_id, category, city, country, phone, address, website, social, language, theme",
    )
    .eq("id", id)
    .single();
  if (!biz || biz.user_id !== user.id) {
    return new NextResponse("Not found", { status: 404 });
  }

  const language = ((biz.language as string | null) ?? "en") as Language;
  const theme = ((biz.theme as string | null) ?? "teal") as Theme;
  const t = getStrings(language);

  const { data: reviews } = await supabase
    .from("reviews")
    .select("text, rating, author")
    .eq("business_id", id)
    .limit(80);
  if (!reviews || reviews.length === 0) {
    return new NextResponse(
      "No reviews available for this business. We need reviews from Google to build a site.",
      { status: 400 },
    );
  }

  const social = (biz.social ?? {}) as Record<string, string>;

  // Business archetype: prefer the value chosen/detected at create time (stored
  // in social), else resolve from the free-text category for legacy businesses.
  // Drives the AI vocabulary, section labels/visibility, and CTA verbs.
  const storedArchetype = social.archetype;
  const archetype: Archetype =
    storedArchetype &&
    (ARCHETYPE_IDS as readonly string[]).includes(storedArchetype)
      ? (storedArchetype as Archetype)
      : resolveArchetype({ category: biz.category });

  try {
    // 1) Review analysis (depends only on reviews + profile).
    const analysis = await analyzeReviews({
      business: {
        name: biz.name,
        category: biz.category ?? undefined,
        city: biz.city ?? undefined,
        country: biz.country ?? undefined,
      },
      reviews: reviews.map((r) => ({
        text: r.text,
        rating: r.rating ?? undefined,
        author: r.author ?? undefined,
      })),
      archetype,
      language,
    });

    const { error: analysisInsertError } = await supabase
      .from("analyses")
      .insert({
        business_id: id,
        model: ANTHROPIC_MODEL,
        version: 1,
        payload: analysis,
      });
    if (analysisInsertError) {
      return new NextResponse(analysisInsertError.message, { status: 500 });
    }

    // 2) Site content + photos in parallel.
    const excerpts = reviews
      .map((r) => r.text)
      .filter((t) => t.length > 0 && t.length <= 600);

    const contentPromise = generateSiteContent({
      business: {
        name: biz.name,
        category: biz.category ?? undefined,
        city: biz.city ?? undefined,
        country: biz.country ?? undefined,
        phone: biz.phone ?? undefined,
        address: biz.address ?? undefined,
        website: biz.website ?? undefined,
        google_maps_uri: social.google_maps,
        reservation_link: social.reservation,
        order_link: social.order,
        rating: social.rating ? Number(social.rating) : undefined,
        user_rating_count: social.user_rating_count
          ? Number(social.user_rating_count)
          : undefined,
      },
      analysis,
      review_excerpts: excerpts,
      archetype,
      language,
    });

    const photosPromise: Promise<StoredPhotoSet> = biz.google_place_id
      ? (async () => {
          try {
            const details = await places.details(biz.google_place_id!);
            return await fetchAndStorePhotos({
              businessId: biz.id,
              brandName: biz.name,
              photos: details.photos ?? [],
            });
          } catch (err) {
            console.error(
              "Photo fetch skipped:",
              err instanceof Error ? err.message : err,
            );
            return { gallery: [] };
          }
        })()
      : Promise.resolve({ gallery: [] });

    const [content, photos] = await Promise.all([
      contentPromise,
      photosPromise,
    ]);

    // 3) Server-attached blocks (rating, CTAs).
    const ratingValue = social.rating ? Number(social.rating) : undefined;
    const ratingCount = social.user_rating_count
      ? Number(social.user_rating_count)
      : undefined;
    const rating =
      ratingValue && ratingCount
        ? { value: ratingValue, count: ratingCount, source: "Google" }
        : undefined;

    const directionsHref = buildDirectionsHref({
      placeId: biz.google_place_id,
      name: biz.name,
      address: biz.address,
    });

    // Archetype-driven hero CTAs, resolved against the links this business has.
    // The archetype decides the verb/label (e.g. "Get a free quote"); we pick
    // the best matching href from the available links.
    const links: AvailableLinks = {
      reservation: social.reservation || undefined,
      order: social.order || undefined,
      website: biz.website ?? undefined,
      googleMaps: social.google_maps || undefined,
      phone: biz.phone ?? undefined,
      directions: directionsHref,
    };
    const archetypeDef = getArchetype(archetype);
    const primaryCta = resolveCta(archetypeDef.primaryCta, links, language);
    const secondaryCandidate = resolveCta(
      archetypeDef.secondaryCta,
      links,
      language,
    );
    const secondaryCta =
      secondaryCandidate && secondaryCandidate.href !== primaryCta?.href
        ? secondaryCandidate
        : undefined;

    // Optional order/shop button when a dedicated order link exists and it isn't
    // already the primary action (preserves the food "reserve + order" pair).
    const orderCta =
      social.order && social.order !== primaryCta?.href
        ? {
            label: t.ctas.orderOnline,
            href: social.order,
            kind: "order" as const,
          }
        : undefined;

    // Owner-supplied social URLs (from businesses.social JSONB). Only include
    // the field if a URL was provided so the renderer can hide empty rows.
    const socials =
      social.facebook || social.instagram || social.tiktok
        ? {
            facebook: social.facebook || undefined,
            instagram: social.instagram || undefined,
            tiktok: social.tiktok || undefined,
          }
        : undefined;

    const finalContent: SiteContent = {
      ...content,
      language,
      theme,
      archetype,
      hero: {
        ...content.hero,
        image: photos.hero,
        rating,
        primary_cta: primaryCta,
        order_cta: orderCta,
        secondary_cta: secondaryCta,
      },
      practical: {
        ...content.practical,
        place_id: biz.google_place_id ?? undefined,
      },
      gallery: photos.gallery,
      socials,
      attribution_photos: photos.attribution_summary,
    };

    // 4) Upsert the site row (one site per business).
    const { data: existing } = await supabase
      .from("sites")
      .select("id")
      .eq("business_id", id)
      .maybeSingle();

    let siteRow: { id: string; slug: string };
    if (existing) {
      const { data, error } = await supabase
        .from("sites")
        .update({ content: finalContent, updated_at: new Date().toISOString() })
        .eq("id", existing.id)
        .select("id, slug")
        .single();
      if (error) return new NextResponse(error.message, { status: 500 });
      siteRow = data!;
    } else {
      const { data, error } = await supabase
        .from("sites")
        .insert({
          business_id: id,
          slug: biz.slug,
          content: finalContent,
          status: "draft",
        })
        .select("id, slug")
        .single();
      if (error) return new NextResponse(error.message, { status: 500 });
      siteRow = data!;
    }

    // Tier 2: auto-generate an AI cinemagraph hero for paid tiers. Best-effort
    // and non-blocking — the draft is returned now; hero.video is patched in by
    // the background step once the image-to-video job finishes.
    const heroUrl = finalContent.hero.image?.url;
    if (cinemagraphEnabled() && getTierConfig(tier).cinemagraph && heroUrl) {
      after(() =>
        generateAndAttachCinemagraph({
          siteId: siteRow.id,
          businessId: id,
          heroImageUrl: heroUrl,
        }),
      );
    }

    return NextResponse.json(siteRow);
  } catch (err) {
    return new NextResponse(
      err instanceof Error ? err.message : "Build failed",
      { status: 500 },
    );
  }
}
