import { NextResponse } from "next/server";
import { places } from "@/lib/places";
import { requireUser } from "@/lib/auth";
import { serverError } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(request: Request) {
  await requireUser();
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
