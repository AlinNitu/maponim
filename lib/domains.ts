// Domain configuration for the buy-through-Maponim flow.
// Curated TLD list for US launch + utilities for retail pricing and host
// normalization.

// TLDs we offer in the search results. Each entry is the dot-prefixed suffix.
// Vercel may not sell every TLD; if a search returns an "unsupported" error
// from Vercel for a given TLD we'll just skip showing it in results.
export const SUPPORTED_TLDS = [
  "com",
  "net",
  "org",
  "co",
  "io",
  "app",
  "menu",
  "restaurant",
  "cafe",
  "bar",
  "pizza",
  "kitchen",
  "us",
] as const;

export type SupportedTld = (typeof SUPPORTED_TLDS)[number];

// Flat markup applied to every wholesale price Vercel quotes (in USD cents,
// stored everywhere as cents to avoid float drift). Set to $6 so we absorb
// Vercel's hidden first-year fees (ICANN ~$0.18 + ~$2.20 first-year setup
// surcharge that their pricing API doesn't expose) and still earn ~$3 net
// on year one, then ~$6 on every renewal.
export const MARKUP_CENTS = 600;

export interface DomainPriceQuote {
  host: string;            // e.g. "myrestaurant.com"
  tld: string;             // e.g. "com"
  available: boolean;
  premium: boolean;        // true if Vercel marks the name as premium (we'll hide these)
  wholesaleCents?: number; // Vercel's per-year price (undefined if unavailable)
  retailCents?: number;    // wholesale + markup
  unsupported?: boolean;   // Vercel can't sell this TLD
}

export function toRetail(wholesaleCents: number): number {
  return wholesaleCents + MARKUP_CENTS;
}

// Normalize a user-provided keyword: strip protocol, path, query, leading
// "www.", lowercase, collapse whitespace. Returns the bare label (no TLD).
export function normalizeKeyword(input: string): string {
  let s = input.trim().toLowerCase();
  s = s.replace(/^https?:\/\//, "");
  s = s.replace(/^www\./, "");
  s = s.split("/")[0]; // strip path
  s = s.split("?")[0]; // strip query
  // If the user typed "myrestaurant.com", drop the TLD portion — we'll add ours
  s = s.split(".")[0];
  // Strip any character that's not a-z, 0-9, or hyphen. Replace others with empty.
  s = s.replace(/[^a-z0-9-]/g, "");
  // Trim hyphens at edges
  s = s.replace(/^-+|-+$/g, "");
  return s;
}

export function isValidKeyword(keyword: string): boolean {
  // Domain labels: 1-63 chars, alphanumeric or hyphen, can't start/end with hyphen.
  return (
    keyword.length >= 1 &&
    keyword.length <= 63 &&
    /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(keyword)
  );
}

// Format cents as a user-facing string: 1500 -> "$15.00"
export function formatUsd(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
