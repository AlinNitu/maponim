import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { places } from "@/lib/places";
import { resolveGoogleMapsUrl } from "@/lib/places/resolveUrl";

export const runtime = "nodejs";
export const maxDuration = 15;

export async function POST(request: Request) {
  await requireUser();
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
    return new NextResponse(
      err instanceof Error ? err.message : "Lookup failed",
      { status: 500 },
    );
  }
}
