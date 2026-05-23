// Resolves a customer-bought hostname to the slug of the site it serves.
// Used by middleware to route requests on custom domains to the right published
// site. Uses the admin client because middleware runs on requests from anonymous
// visitors who have no user context for RLS to gate by.

import { createAdminClient } from "@/lib/supabase/admin";

export async function lookupCustomDomain(host: string): Promise<string | null> {
  // Strip port + lowercase. Hosts are stored normalized in the table.
  const bare = host.split(":")[0].toLowerCase();
  if (!bare) return null;

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("domains")
    .select("status, sites!inner(slug)")
    .eq("host", bare)
    .maybeSingle();
  if (error || !data) return null;
  if (data.status !== "active") return null;

  // Supabase nested joins can come back as object or array depending on the
  // FK shape; normalize both forms.
  const sites = data.sites as
    | { slug: string }
    | { slug: string }[]
    | null
    | undefined;
  const site = Array.isArray(sites) ? sites[0] : sites;
  return site?.slug ?? null;
}
