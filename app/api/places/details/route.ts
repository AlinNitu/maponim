import { NextResponse } from "next/server";
import { places } from "@/lib/places";
import { requireUser } from "@/lib/auth";
import { serverError } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(request: Request) {
  await requireUser();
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
