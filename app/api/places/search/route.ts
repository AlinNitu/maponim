import { NextResponse } from "next/server";
import { places } from "@/lib/places";
import { requireUser } from "@/lib/auth";
import { serverError } from "@/lib/http";
import { getCurrentUserTier } from "@/lib/billing";
import { checkPlacesLimit, rateLimitMessage } from "@/lib/ratelimit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const { supabase, user } = await requireUser();

  // Rate limit before hitting Google Places (per-tier, hourly).
  const tier = await getCurrentUserTier(supabase, user.id);
  const rl = await checkPlacesLimit(user.id, tier);
  if (!rl.success) {
    return new NextResponse(rateLimitMessage("places", rl, tier), {
      status: 429,
      headers: { "Retry-After": String(rl.retryAfterSeconds) },
    });
  }

  const { query } = (await request.json()) as { query?: string };
  if (!query || typeof query !== "string" || query.length > 200) {
    return new NextResponse("Invalid query", { status: 400 });
  }
  try {
    const results = await places.search(query);
    return NextResponse.json({ results: results.slice(0, 8) });
  } catch (err) {
    return serverError("places:search", err, "Search failed. Please try again.");
  }
}
