// Per-tier rate limiting backed by Upstash Redis. The build endpoint is gated
// by both an hourly and a daily limit; the resolve endpoint by an hourly
// limit only. Limits per tier live in lib/billing.ts (single source of truth).
//
// Failure mode: if Redis is unreachable, we FAIL OPEN (allow the request) and
// log the error. Better UX than blocking everyone when Upstash is down — the
// real cost ceiling is enforced by Stripe billing and our hard tier caps.

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { getTierConfig, PAID_PLANS_DISCONTINUED, type Tier } from "./billing";

let _redis: Redis | null = null;
function redis(): Redis {
  if (_redis) return _redis;
  _redis = Redis.fromEnv();
  return _redis;
}

// Limiters are cached by their (prefix, limit, window) so we don't construct
// a new one per request. Sliding-window approximates a true rolling window
// closely enough for our purposes and is what Upstash recommends.
const cache = new Map<string, Ratelimit>();

function getLimiter(
  prefix: string,
  limit: number,
  window: "1 h" | "1 d",
): Ratelimit {
  const key = `${prefix}:${limit}:${window}`;
  let rl = cache.get(key);
  if (!rl) {
    rl = new Ratelimit({
      redis: redis(),
      limiter: Ratelimit.slidingWindow(limit, window),
      analytics: true,
      prefix,
    });
    cache.set(key, rl);
  }
  return rl;
}

export interface RateLimitResult {
  success: boolean;
  /** The tightest applicable limit. */
  limit: number;
  /** Remaining requests in the current window (the tightest one). */
  remaining: number;
  /** When the tightest exhausted window resets, in epoch ms. */
  reset: number;
  /** Seconds until retry — 0 if success. */
  retryAfterSeconds: number;
  /** Which window blocked the user (only set when success=false). */
  blockedBy?: "hour" | "day";
}

function isRedisConfigured(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN,
  );
}

function pass(limit = Infinity): RateLimitResult {
  return {
    success: true,
    limit,
    remaining: limit,
    reset: Date.now(),
    retryAfterSeconds: 0,
  };
}

/**
 * Check (and consume) a build token for this user. Enforces BOTH the hourly
 * and daily limits for the user's tier. If either is exhausted, returns
 * success=false with retry info.
 */
export async function checkBuildLimit(
  userId: string,
  tier: Tier,
): Promise<RateLimitResult> {
  if (!isRedisConfigured()) {
    console.warn("[ratelimit] Upstash not configured — allowing build");
    return pass();
  }
  const cfg = getTierConfig(tier);
  try {
    const id = `user:${userId}`;
    // Run both checks in parallel. Each call consumes a token in its window;
    // if one denies and the other allows we accept the slight over-consumption
    // (the user is denied anyway).
    const [hourly, daily] = await Promise.all([
      getLimiter("build:h", cfg.buildsPerHour, "1 h").limit(id),
      getLimiter("build:d", cfg.buildsPerDay, "1 d").limit(id),
    ]);

    if (!hourly.success || !daily.success) {
      const worst = !hourly.success ? hourly : daily;
      return {
        success: false,
        limit: worst.limit,
        remaining: worst.remaining,
        reset: worst.reset,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((worst.reset - Date.now()) / 1000),
        ),
        blockedBy: !hourly.success ? "hour" : "day",
      };
    }
    return {
      success: true,
      limit: Math.min(hourly.limit, daily.limit),
      remaining: Math.min(hourly.remaining, daily.remaining),
      reset: Math.min(hourly.reset, daily.reset),
      retryAfterSeconds: 0,
    };
  } catch (err) {
    console.error(
      "[ratelimit] build check failed, failing open:",
      err instanceof Error ? err.message : err,
    );
    return pass();
  }
}

/**
 * Generic single-window hourly limiter. Used by all the per-user hourly caps
 * that consume an external/paid API (Places lookups, domain searches, URL
 * resolves). Fails open if Redis is unreachable, like the build limiter.
 */
async function checkHourlyLimit(
  prefix: string,
  userId: string,
  limit: number,
): Promise<RateLimitResult> {
  if (!isRedisConfigured()) {
    console.warn(`[ratelimit] Upstash not configured — allowing ${prefix}`);
    return pass();
  }
  try {
    const result = await getLimiter(prefix, limit, "1 h").limit(
      `user:${userId}`,
    );
    return {
      success: result.success,
      limit: result.limit,
      remaining: result.remaining,
      reset: result.reset,
      retryAfterSeconds: result.success
        ? 0
        : Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)),
      blockedBy: result.success ? undefined : "hour",
    };
  } catch (err) {
    console.error(
      `[ratelimit] ${prefix} check failed, failing open:`,
      err instanceof Error ? err.message : err,
    );
    return pass();
  }
}

/** Check (and consume) a Google Places resolve token. Hourly only. */
export async function checkResolveLimit(
  userId: string,
  tier: Tier,
): Promise<RateLimitResult> {
  return checkHourlyLimit("resolve:h", userId, getTierConfig(tier).resolvesPerHour);
}

/** Check (and consume) a raw Google Places lookup token (search/details). Hourly. */
export async function checkPlacesLimit(
  userId: string,
  tier: Tier,
): Promise<RateLimitResult> {
  return checkHourlyLimit(
    "places:h",
    userId,
    getTierConfig(tier).placeLookupsPerHour,
  );
}

/** Check (and consume) a domain-availability search token. Hourly. */
export async function checkDomainSearchLimit(
  userId: string,
  tier: Tier,
): Promise<RateLimitResult> {
  return checkHourlyLimit(
    "domainsearch:h",
    userId,
    getTierConfig(tier).domainSearchesPerHour,
  );
}

/** Human-friendly "try again in N minutes" / "N hours" string. */
export function formatRetry(seconds: number): string {
  if (seconds < 60) return `${seconds} second${seconds === 1 ? "" : "s"}`;
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"}`;
  const hours = Math.ceil(minutes / 60);
  return `${hours} hour${hours === 1 ? "" : "s"}`;
}

/**
 * Build the user-facing 429 message including the right upgrade nudge.
 */
export function rateLimitMessage(
  action: "build" | "resolve" | "places" | "domain_search",
  result: RateLimitResult,
  tier: Tier,
): string {
  const wait = formatRetry(result.retryAfterSeconds);
  const actionLabel =
    action === "build"
      ? "build"
      : action === "domain_search"
        ? "domain search"
        : "lookup";
  const window =
    result.blockedBy === "day" ? "daily" : "hourly";
  const base = `You've reached your ${window} ${actionLabel} limit (${result.limit} on ${getTierConfig(tier).label}). Try again in ${wait}.`;
  if (PAID_PLANS_DISCONTINUED) return base;
  if (tier === "free") {
    return `${base} Upgrade to Pro for higher limits.`;
  }
  if (tier === "pro") {
    return `${base} Upgrade to Agency for higher limits.`;
  }
  return base;
}
