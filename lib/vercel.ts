// Vercel Domains + Projects API client.
// Docs: https://vercel.com/docs/rest-api/endpoints
//
// All requests require a personal access token. Team-scoped accounts must also
// pass `teamId` as a query parameter on every call. We handle both transparently.

import { assertEnv } from "@/lib/utils";

const BASE = "https://api.vercel.com";

function token(): string {
  return assertEnv("VERCEL_API_TOKEN");
}

function projectId(): string {
  return assertEnv("VERCEL_PROJECT_ID");
}

function teamId(): string | undefined {
  // Optional — only set when the project lives under a Vercel team.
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
    const err = new VercelApiError(
      `Vercel API ${res.status} on ${path}`,
      res.status,
      parsed,
    );
    throw err;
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
  // Helpful for matching common error cases without parsing strings.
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
    return undefined;
  }
}

// ---------- Domain availability + pricing ----------

interface AvailabilityResponse {
  available: boolean;
  premium?: boolean;
}

export async function getAvailability(host: string): Promise<{
  available: boolean;
  premium: boolean;
}> {
  const data = await vercelFetch<AvailabilityResponse>(
    `/v4/domains/status?name=${encodeURIComponent(host)}`,
  );
  return { available: data.available, premium: Boolean(data.premium) };
}

interface PriceResponse {
  price: number; // USD dollars per period
  period: number; // years
}

// Returns wholesale price in cents (per year). Vercel returns USD dollars; we
// normalize to integer cents to avoid float math anywhere downstream.
export async function getPriceCents(host: string): Promise<{
  cents: number;
  years: number;
}> {
  const data = await vercelFetch<PriceResponse>(
    `/v4/domains/price?name=${encodeURIComponent(host)}&type=new`,
  );
  return { cents: Math.round(data.price * 100), years: data.period };
}

// ---------- Purchase ----------

interface BuyResponse {
  domain: {
    uid: string;
    name: string;
    expiresAt?: number; // unix ms
  };
}

// Buys a domain on our Vercel account. Pass expectedPrice (USD dollars) to
// guard against pricing drift between quote and purchase.
export async function buyDomain(params: {
  name: string;
  expectedPriceUsd: number;
  renew?: boolean;
}): Promise<{
  vercelDomainId: string;
  expiresAt: Date | null;
}> {
  const data = await vercelFetch<BuyResponse>("/v5/domains/buy", {
    method: "POST",
    body: JSON.stringify({
      name: params.name,
      expectedPrice: params.expectedPriceUsd,
      renew: params.renew ?? false, // we manage renewals ourselves via Stripe
    }),
  });
  return {
    vercelDomainId: data.domain.uid,
    expiresAt: data.domain.expiresAt ? new Date(data.domain.expiresAt) : null,
  };
}

// ---------- Project domain attachment ----------

interface ProjectDomain {
  name: string;
  verified: boolean;
}

// Attach a domain we own to our Vercel project so requests hitting that host
// reach our deployment. Call this after buyDomain succeeds.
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
