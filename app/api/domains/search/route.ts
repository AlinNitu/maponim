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

  // Surface a clear config error before hitting Vercel, otherwise it shows up
  // as the misleading "all premium/taken" UI message.
  if (!process.env.VERCEL_API_TOKEN || !process.env.VERCEL_PROJECT_ID) {
    return new NextResponse(
      "Domain search isn't configured (missing VERCEL_API_TOKEN or VERCEL_PROJECT_ID).",
      { status: 500 },
    );
  }

  let results: DomainPriceQuote[];
  try {
    // Fan out one availability + one price call per TLD, in parallel.
    results = await Promise.all(
      SUPPORTED_TLDS.map((tld) => quote(`${keyword}.${tld}`, tld)),
    );
  } catch (err) {
    if (err instanceof VercelApiError) {
      console.error(
        `Vercel API ${err.status} during domain search:`,
        JSON.stringify(err.payload),
      );
      const message =
        err.status === 401 || err.status === 403
          ? "Domain search authentication failed. The VERCEL_API_TOKEN is missing, invalid, or doesn't have permission to use Domains."
          : err.status === 429
            ? "Domain search hit a rate limit. Try again in a few seconds."
            : `Domain search failed (Vercel returned ${err.status}).`;
      return new NextResponse(message, { status: 500 });
    }
    console.error(
      "Unexpected error during domain search:",
      err instanceof Error ? err.message : err,
    );
    return new NextResponse("Domain search failed.", { status: 500 });
  }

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
    // Vercel returns 400 specifically when it doesn't sell a TLD. That's not
    // a real failure — just skip the row. Re-throw anything else so the parent
    // catches it and surfaces a clear error to the UI.
    if (err instanceof VercelApiError && err.status === 400) {
      // Log the payload so deployment logs reveal what Vercel actually said —
      // most 400s should be genuine "TLD not sold," but if every TLD comes
      // back 400 (including .com), it's a different issue (auth, endpoint).
      console.warn(
        `Vercel 400 for ${host}:`,
        JSON.stringify(err.payload),
      );
      return { host, tld, available: false, premium: false, unsupported: true };
    }
    throw err;
  }
}
