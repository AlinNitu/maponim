// Live availability + pricing search across our supported TLDs.
//
// Uses Vercel's batch availability endpoint to check all 13 TLDs in one round
// trip, then fetches per-domain pricing only for the available ones. Premium
// (string-priced) domains are hidden per launch decision.

import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import {
  getCurrentUserTier,
  PAID_PLANS_DISCONTINUED,
  DISCONTINUED_API_MESSAGE,
} from "@/lib/billing";
import { checkDomainSearchLimit, rateLimitMessage } from "@/lib/ratelimit";
import {
  SUPPORTED_TLDS,
  isValidKeyword,
  normalizeKeyword,
  toRetail,
  type DomainPriceQuote,
} from "@/lib/domains";
import {
  getBulkAvailability,
  getPriceCents,
  VercelApiError,
} from "@/lib/vercel";

export const runtime = "nodejs";
export const maxDuration = 30;

const BodySchema = z.object({
  keyword: z.string().min(1).max(80),
});

export async function POST(request: Request) {
  if (PAID_PLANS_DISCONTINUED) {
    return new NextResponse(DISCONTINUED_API_MESSAGE, { status: 410 });
  }
  const { supabase, user } = await requireUser();

  // Rate limit before fanning out to Vercel (each search = ~13 availability +
  // pricing calls). Per-tier, hourly.
  const tier = await getCurrentUserTier(supabase, user.id);
  const rl = await checkDomainSearchLimit(user.id, tier);
  if (!rl.success) {
    return new NextResponse(rateLimitMessage("domain_search", rl, tier), {
      status: 429,
      headers: { "Retry-After": String(rl.retryAfterSeconds) },
    });
  }

  const parsed = BodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return new NextResponse(parsed.error.message, { status: 400 });
  }

  const keyword = normalizeKeyword(parsed.data.keyword);
  if (!isValidKeyword(keyword)) {
    return NextResponse.json({ keyword, results: [] satisfies DomainPriceQuote[] });
  }

  if (!process.env.VERCEL_API_TOKEN || !process.env.VERCEL_PROJECT_ID) {
    return new NextResponse(
      "Domain search isn't configured (missing VERCEL_API_TOKEN or VERCEL_PROJECT_ID).",
      { status: 500 },
    );
  }

  const hosts = SUPPORTED_TLDS.map((tld) => `${keyword}.${tld}`);

  let results: DomainPriceQuote[];
  try {
    const availabilityMap = await getBulkAvailability(hosts);
    results = await Promise.all(
      SUPPORTED_TLDS.map((tld) => quoteOne(tld, keyword, availabilityMap)),
    );
  } catch (err) {
    return surfaceVercelError(err);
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

async function quoteOne(
  tld: string,
  keyword: string,
  availabilityMap: Map<string, boolean>,
): Promise<DomainPriceQuote> {
  const host = `${keyword}.${tld}`;
  const available = availabilityMap.get(host.toLowerCase()) ?? false;
  if (!available) {
    return { host, tld, available: false, premium: false };
  }
  try {
    const price = await getPriceCents(host);
    if (price.premium) {
      return { host, tld, available: true, premium: true };
    }
    return {
      host,
      tld,
      available: true,
      premium: false,
      wholesaleCents: price.cents,
      retailCents: toRetail(price.cents),
    };
  } catch (err) {
    // Per-TLD pricing failure — hide the row, log for debugging. Don't blow up
    // the whole search just because one TLD's pricing failed.
    if (err instanceof VercelApiError) {
      console.warn(
        `Vercel pricing ${err.status} for ${host}:`,
        JSON.stringify(err.payload),
      );
      if (err.status === 400) {
        return { host, tld, available: false, premium: false, unsupported: true };
      }
    }
    throw err;
  }
}

function surfaceVercelError(err: unknown): NextResponse {
  if (err instanceof VercelApiError) {
    console.error(
      `Vercel API ${err.status} during domain search:`,
      JSON.stringify(err.payload),
    );
    const message =
      err.status === 401 || err.status === 403
        ? "Domain search authentication failed. Check VERCEL_API_TOKEN."
        : err.status === 429
          ? "Domain search hit a rate limit. Try again in a few seconds."
          : `Domain search failed (Vercel ${err.status}${err.code ? `: ${err.code}` : ""}).`;
    return new NextResponse(message, { status: 500 });
  }
  console.error(
    "Unexpected error during domain search:",
    err instanceof Error ? err.message : err,
  );
  return new NextResponse("Domain search failed.", { status: 500 });
}
