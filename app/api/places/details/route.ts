import { NextResponse } from "next/server";
import { places } from "@/lib/places";
import { requireUser } from "@/lib/auth";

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
    return new NextResponse(
      err instanceof Error ? err.message : "Details failed",
      { status: 500 },
    );
  }
}
