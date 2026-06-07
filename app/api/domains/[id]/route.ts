// Fetch + delete a single domain. Delete detaches from our Vercel project and
// soft-deletes our row; the registration itself stays on our Vercel account
// until it expires or we explicitly hand it off.

import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { serverError } from "@/lib/http";
import {
  removeDomainFromProject,
  getProjectDomainConfig,
  VercelApiError,
} from "@/lib/vercel";

export const runtime = "nodejs";

async function loadOwnedDomain(
  request: Request,
  id: string,
): Promise<{ domain: DomainRow; supabase: SupabaseAware } | NextResponse> {
  void request;
  const { supabase, user } = await requireUser();
  const { data: domain } = await supabase
    .from("domains")
    .select(
      "id, site_id, host, status, vercel_domain_id, expires_at, sites!inner(business_id, businesses!inner(user_id))",
    )
    .eq("id", id)
    .maybeSingle();
  if (!domain) return new NextResponse("Not found", { status: 404 });

  // RLS already restricts but belt-and-braces — make sure this user owns it.
  type SiteJoin = {
    business_id: string;
    businesses: { user_id: string } | { user_id: string }[];
  };
  const sites = (domain as { sites: SiteJoin | SiteJoin[] }).sites;
  const site = Array.isArray(sites) ? sites[0] : sites;
  const businesses = site?.businesses;
  const businessUserId = Array.isArray(businesses)
    ? businesses[0]?.user_id
    : businesses?.user_id;
  if (businessUserId !== user.id) {
    return new NextResponse("Not found", { status: 404 });
  }

  return { domain: domain as DomainRow, supabase };
}

type DomainRow = {
  id: string;
  site_id: string;
  host: string;
  status: "provisioning" | "active" | "error";
  vercel_domain_id: string | null;
  expires_at: string | null;
};

type SupabaseAware = Awaited<ReturnType<typeof requireUser>>["supabase"];

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const loaded = await loadOwnedDomain(request, id);
  if (loaded instanceof NextResponse) return loaded;
  const { domain } = loaded;

  // Live config check from Vercel — tells us if DNS is misconfigured.
  let misconfigured = false;
  try {
    const config = await getProjectDomainConfig(domain.host);
    misconfigured = config.misconfigured;
  } catch {
    // Non-fatal — leave misconfigured = false so UI shows the cached status.
  }

  return NextResponse.json({
    id: domain.id,
    host: domain.host,
    status: domain.status,
    expires_at: domain.expires_at,
    misconfigured,
  });
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const loaded = await loadOwnedDomain(request, id);
  if (loaded instanceof NextResponse) return loaded;
  const { domain, supabase } = loaded;

  // Detach from Vercel project (best-effort — if it fails because it's already
  // gone, we still want to clear our DB row).
  try {
    await removeDomainFromProject(domain.host);
  } catch (err) {
    if (!(err instanceof VercelApiError) || err.status !== 404) {
      console.error(
        `Vercel detach failed for ${domain.host}:`,
        err instanceof Error ? err.message : err,
      );
    }
  }

  const { error } = await supabase.from("domains").delete().eq("id", domain.id);
  if (error) return serverError("domains:delete", error, "Could not disconnect the domain.");
  return new NextResponse(null, { status: 204 });
}
