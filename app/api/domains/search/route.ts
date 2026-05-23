// Live availability + pricing search across our supported TLDs.
// Returns one row per TLD with availability and retail price.
//
// Premium domains are filtered out (per launch decision). TLDs Vercel can't
// sell return `unsupported: true` so the UI can hide them silently.

import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import {
  SUPPORTED_TLDS,
  isValidKeyword,
  normalizeKeyword,
  toRetail,
  type DomainPriceQuote,
} from "@/lib/domains";
import { getAvailability, getPriceCents, VercelApiError } from "@/lib/vercel";

export const runtime = "nodejs";
export const maxDuration = 30;

const BodySchema = z.object({
  keyword: z.string().min(1).max(80),
});

export async function POST(request: Request) {
  await requireUser();

  const parsed = BodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return new NextResponse(parsed.error.message, { status: 400 });
  }

  const keyword = normalizeKeyword(parsed.data.keyword);
  if (!isValidKeyword(keyword)) {
    return NextResponse.json({ keyword, results: [] satisfies DomainPriceQuote[] });
  }

  // Fan out one availability + one price call per TLD, in parallel.
  const results = await Promise.all(
    SUPPORTED_TLDS.map((tld) => quote(`${keyword}.${tld}`, tld)),
  );

  // Sort: available first (cheapest first), then unavailable.
  results.sort((a, b) => {
    if (a.available !== b.available) return a.available ? -1 : 1;
    if (a.retailCents !== undefined && b.retailCents !== undefined) {
      return a.retailCents - b.retailCents;
    }
    return 0;
  });

  return NextResponse.json({ keyword, results });
}

async function quote(host: string, tld: string): Promise<DomainPriceQuote> {
  try {
    const { available, premium } = await getAvailability(host);
    if (!available || premium) {
      return { host, tld, available: false, premium };
    }
    const price = await getPriceCents(host);
    return {
      host,
      tld,
      available: true,
      premium: false,
      wholesaleCents: price.cents,
      retailCents: toRetail(price.cents),
    };
  } catch (err) {
    if (err instanceof VercelApiError && err.status === 400) {
      // Vercel returns 400 for TLDs it doesn't sell. Mark unsupported, skip silently.
      return { host, tld, available: false, premium: false, unsupported: true };
    }
    console.error(
      `Domain quote failed for ${host}:`,
      err instanceof Error ? err.message : err,
    );
    return { host, tld, available: false, premium: false, unsupported: true };
  }
}
