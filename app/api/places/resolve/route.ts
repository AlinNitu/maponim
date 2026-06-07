import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { serverError } from "@/lib/http";
import { places } from "@/lib/places";
import { resolveGoogleMapsUrl } from "@/lib/places/resolveUrl";
import { getCurrentUserTier } from "@/lib/billing";
import { checkResolveLimit, rateLimitMessage } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 15;

export async function POST(request: Request) {
  const { supabase, user } = await requireUser();

  // Rate limit before hitting Google Places.
  const tier = await getCurrentUserTier(supabase, user.id);
  const rl = await checkResolveLimit(user.id, tier);
  if (!rl.success) {
    return new NextResponse(rateLimitMessage("resolve", rl, tier), {
      status: 429,
      headers: { "Retry-After": String(rl.retryAfterSeconds) },
    });
  }

  const { url } = (await request.json()) as { url?: string };
  if (!url || typeof url !== "string" || url.length > 2000) {
    return new NextResponse("Invalid url", { status: 400 });
  }

  let resolved;
  try {
    resolved = await resolveGoogleMapsUrl(url);
  } catch (err) {
    // Known parse/validation failure — message is user-facing.
    return new NextResponse(
      err instanceof Error ? err.message : "Couldn't read that link.",
      { status: 400 },
    );
  }

  // Pass coords via locationBias (a dedicated API field) — stuffing them into
  // textQuery doesn't work, the API treats them as plain text.
  const bias =
    resolved.lat !== undefined && resolved.lng !== undefined
      ? { lat: resolved.lat, lng: resolved.lng, radiusMeters: 500 }
      : undefined;

  try {
    const results = await places.search(resolved.name, bias);
    if (results.length === 0) {
      return new NextResponse(
        "We found the link but couldn't match it to a business on Google. Try filling the details manually.",
        { status: 404 },
      );
    }
    const details = await places.details(results[0].id);
    return NextResponse.json(details);
  } catch (err) {
    return serverError("places:resolve", err, "Lookup failed. Please try again.");
  }
}
