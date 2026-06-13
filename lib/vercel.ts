// Vercel Domains Registrar API + Project Domains API client.
// Docs: https://vercel.com/docs/rest-api/reference/endpoints/domains-registrar
//
// The pre-Nov 2025 /v4/domains endpoints were sunsetted; everything domain
// related now lives under /v1/registrar/... and the response shapes changed.
// Project-domain attachment (still under /v9 + /v10 /projects/.../domains)
// is unchanged.
//
// All requests require a personal access token. Team-scoped accounts must also
// pass `teamId` as a query parameter on every call.

import { assertEnv } from "@/lib/utils";

const BASE = "https://api.vercel.com";

function token(): string {
  return assertEnv("VERCEL_API_TOKEN");
}

function projectId(): string {
  return assertEnv("VERCEL_PROJECT_ID");
}

function teamId(): string | undefined {
  return process.env.VERCEL_TEAM_ID || undefined;
}

function withTeam(url: string): string {
  const t = teamId();
  if (!t) return url;
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}teamId=${encodeURIComponent(t)}`;
}

async function vercelFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const url = withTeam(`${BASE}${path}`);
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  const body = await res.text();
  let parsed: unknown = null;
  try {
    parsed = body ? JSON.parse(body) : null;
  } catch {
    parsed = body;
  }
  if (!res.ok) {
    throw new VercelApiError(
      `Vercel API ${res.status} on ${path}`,
      res.status,
      parsed,
    );
  }
  return parsed as T;
}

export class VercelApiError extends Error {
  status: number;
  payload: unknown;
  constructor(message: string, status: number, payload: unknown) {
    super(message);
    this.status = status;
    this.payload = payload;
  }
  get code(): string | undefined {
    if (
      typeof this.payload === "object" &&
      this.payload !== null &&
      "error" in this.payload &&
      typeof (this.payload as { error: unknown }).error === "object" &&
      (this.payload as { error: { code?: string } }).error?.code
    ) {
      return (this.payload as { error: { code: string } }).error.code;
    }
    if (
      typeof this.payload === "object" &&
      this.payload !== null &&
      "code" in this.payload &&
      typeof (this.payload as { code?: string }).code === "string"
    ) {
      return (this.payload as { code: string }).code;
    }
    return undefined;
  }
}

// ---------- Domain availability ----------

interface BulkAvailabilityResponse {
  results: Array<{
    domain: string;
    available: boolean;
  }>;
}

// Batch availability — one round-trip for up to 50 hosts.
export async function getBulkAvailability(
  hosts: string[],
): Promise<Map<string, boolean>> {
  if (hosts.length === 0) return new Map();
  const data = await vercelFetch<BulkAvailabilityResponse>(
    `/v1/registrar/domains/availability`,
    {
      method: "POST",
      body: JSON.stringify({ domains: hosts }),
    },
  );
  const map = new Map<string, boolean>();
  for (const r of data.results) {
    map.set(r.domain.toLowerCase(), r.available);
  }
  return map;
}

interface SingleAvailabilityResponse {
  available: boolean;
}

export async function getAvailability(
  host: string,
): Promise<{ available: boolean }> {
  const data = await vercelFetch<SingleAvailabilityResponse>(
    `/v1/registrar/domains/${encodeURIComponent(host)}/availability`,
  );
  return { available: data.available };
}

// ---------- Domain pricing ----------

interface PriceResponse {
  years: number;
  // Vercel returns purchasePrice as either a number (standard) or a string
  // (premium / non-standard formatting). We treat string-typed prices as
  // "premium" — caller can hide them.
  purchasePrice: number | string;
  renewalPrice: number | string;
  transferPrice: number | string;
}

export interface DomainPrice {
  cents: number;
  years: number;
  premium: boolean; // true if Vercel returned a string-formatted (non-standard) price
}

// Returns price in integer cents per year. If Vercel returns a non-numeric
// (string) price we flag it as premium so the caller can hide the result.
export async function getPriceCents(
  host: string,
  years = 1,
): Promise<DomainPrice> {
  const data = await vercelFetch<PriceResponse>(
    `/v1/registrar/domains/${encodeURIComponent(host)}/price?years=${years}`,
  );
  if (typeof data.purchasePrice !== "number") {
    // Premium or otherwise non-standard pricing — hide from search results.
    return { cents: 0, years: data.years, premium: true };
  }
  return {
    cents: Math.round(data.purchasePrice * 100),
    years: data.years,
    premium: false,
  };
}

// ---------- Purchase ----------

// TODO(live mode): The new buy endpoint requires WHOIS contact information
// (firstName, lastName, email, phone, address1, city, state, zip, country).
// Collect this from the user before calling — we currently bypass real
// purchases in test mode (see app/api/stripe/webhook for the mock path).
export interface DomainContact {
  firstName: string;
  lastName: string;
  email: string;
  phone: string; // E.164 (e.g. "+15551234567")
  address1: string;
  address2?: string;
  city: string;
  state: string;
  zip: string;
  country: string; // ISO 3166-1 alpha-2 (e.g. "US")
  companyName?: string;
}

interface BuyOrderResponse {
  orderId: string;
  _links: Record<string, { href: string; method: string }>;
}

export async function buyDomain(params: {
  name: string;
  expectedPriceUsd: number;
  autoRenew?: boolean;
  years?: number;
  contact: DomainContact;
}): Promise<{ orderId: string }> {
  const data = await vercelFetch<BuyOrderResponse>(
    `/v1/registrar/domains/${encodeURIComponent(params.name)}/buy`,
    {
      method: "POST",
      body: JSON.stringify({
        autoRenew: params.autoRenew ?? false,
        years: params.years ?? 1,
        expectedPrice: params.expectedPriceUsd,
        contactInformation: params.contact,
      }),
    },
  );
  return { orderId: data.orderId };
}

// Order status poll — the buy endpoint is async, the domain isn't usable
// until the order completes. Caller polls until status is terminal.
interface OrderStatusResponse {
  orderId: string;
  status: "pending" | "completed" | "failed" | string;
  domain?: {
    name: string;
    expiresAt?: number; // unix ms
  };
  error?: { code: string; message: string };
}

export async function getOrderStatus(
  orderId: string,
): Promise<OrderStatusResponse> {
  return vercelFetch<OrderStatusResponse>(
    `/v1/registrar/orders/${encodeURIComponent(orderId)}`,
  );
}

// ---------- Project domain attachment ----------

interface ProjectDomain {
  name: string;
  verified: boolean;
}

export async function addDomainToProject(host: string): Promise<ProjectDomain> {
  return vercelFetch<ProjectDomain>(
    `/v10/projects/${encodeURIComponent(projectId())}/domains`,
    {
      method: "POST",
      body: JSON.stringify({ name: host }),
    },
  );
}

export async function removeDomainFromProject(host: string): Promise<void> {
  await vercelFetch<unknown>(
    `/v9/projects/${encodeURIComponent(projectId())}/domains/${encodeURIComponent(host)}`,
    { method: "DELETE" },
  );
}

interface ProjectDomainConfig {
  configuredBy: "A" | "CNAME" | "http" | null;
  misconfigured: boolean;
}

export async function getProjectDomainConfig(
  host: string,
): Promise<ProjectDomainConfig> {
  return vercelFetch<ProjectDomainConfig>(
    `/v6/domains/${encodeURIComponent(host)}/config`,
  );
}

// ---------- DNS records ----------

export interface DnsRecordInput {
  /** Subdomain — empty string or "@" for apex, e.g. "www". */
  name: string;
  type: "A" | "AAAA" | "CNAME" | "MX" | "TXT" | "SRV" | "CAA" | "NS";
  value: string;
  /** Seconds. Vercel default is 60. */
  ttl?: number;
}

/**
 * Add a DNS record on a Vercel-managed domain. Returns silently if Vercel
 * reports the record already exists (idempotent — safe to retry).
 *
 * Apex records use name="" or name="@". Vercel accepts either; we send "@"
 * explicitly to match what their UI displays.
 */
export async function addDnsRecord(
  domain: string,
  record: DnsRecordInput,
): Promise<void> {
  try {
    await vercelFetch(`/v2/domains/${encodeURIComponent(domain)}/records`, {
      method: "POST",
      body: JSON.stringify({
        name: record.name || "@",
        type: record.type,
        value: record.value,
        ttl: record.ttl ?? 60,
      }),
    });
  } catch (err) {
    // Vercel returns 409 (conflict) when a matching record already exists.
    // Some accounts return 400 with an "already exists" error code instead.
    // Treat both as success — DNS is in the desired state.
    if (err instanceof VercelApiError) {
      const code = err.code;
      const msg =
        err.payload &&
        typeof err.payload === "object" &&
        "error" in err.payload &&
        typeof (err.payload as { error: { message?: string } }).error
          ?.message === "string"
          ? (err.payload as { error: { message: string } }).error.message
          : "";
      if (
        err.status === 409 ||
        code === "conflict" ||
        code === "record_already_exists" ||
        /already exists/i.test(msg)
      ) {
        return;
      }
    }
    throw err;
  }
}

/**
 * Configure the default Vercel routing for a freshly attached domain:
 * apex A record → 76.76.21.21, and a `www` CNAME → cname.vercel-dns.com.
 * Either call independently no-ops if the record already exists, so this
 * is safe to retry from any caller that's not sure of current state.
 */
export async function setupVercelRoutingDns(domain: string): Promise<void> {
  // Apex A record — points the bare domain to Vercel's anycast IP.
  await addDnsRecord(domain, {
    name: "@",
    type: "A",
    value: "76.76.21.21",
    ttl: 60,
  });
  // www CNAME — covers visitors who type www.example.com.
  await addDnsRecord(domain, {
    name: "www",
    type: "CNAME",
    value: "cname.vercel-dns.com",
    ttl: 60,
  });
}
