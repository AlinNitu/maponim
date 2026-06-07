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

  const { placeId } = (await request.json()) as { placeId?: string };
  if (!placeId || typeof placeId !== "string") {
    return new NextResponse("Invalid placeId", { status: 400 });
  }
  try {
    const details = await places.details(placeId);
    return NextResponse.json(details);
  } catch (err) {
    return serverError("places:details", err, "Lookup failed. Please try again.");
  }
}
