import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Nav } from "@/components/marketing/Nav";
import { getCurrentUserTier } from "@/lib/billing";
import { DomainView, type ExistingDomain } from "./DomainView";

export default async function DomainPageRoute({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ domain_purchased?: string }>;
}) {
  const { slug } = await params;
  const { domain_purchased } = await searchParams;
  const { supabase, user } = await requireUser();

  const { data: site } = await supabase
    .from("sites")
    .select("id, slug, business_id")
    .eq("slug", slug)
    .single();
  if (!site) notFound();

  const { data: biz } = await supabase
    .from("businesses")
    .select("user_id, name")
    .eq("id", site.business_id)
    .single();
  if (!biz || biz.user_id !== user.id) notFound();

  const [tier, domainsResult, accountCountResult] = await Promise.all([
    getCurrentUserTier(supabase, user.id),
    supabase
      .from("domains")
      .select("id, host, status, expires_at, created_at")
      .eq("site_id", site.id)
      .order("created_at", { ascending: false })
      .limit(1),
    // Count the user's active/provisioning domains across ALL their sites for
    // the quota check (not just this site).
    supabase
      .from("domains")
      .select("id, sites!inner(businesses!inner(user_id))", {
        count: "exact",
        head: true,
      })
      .eq("sites.businesses.user_id", user.id)
      .in("status", ["active", "provisioning"]),
  ]);
  const existingDomain = (domainsResult.data?.[0] ?? null) as
    | ExistingDomain
    | null;
  const accountDomainsUsed = accountCountResult.count ?? 0;

  return (
    <div className="min-h-screen bg-[var(--color-cream)]">
      <Nav />
      <DomainView
        siteId={site.id}
        slug={site.slug}
        brandName={biz.name}
        tier={tier}
        domain={existingDomain}
        purchasedHost={domain_purchased}
        accountDomainsUsed={accountDomainsUsed}
      />
    </div>
  );
}
