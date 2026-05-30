import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { SiteContentSchema } from "@/lib/ai/schemas";
import { Site } from "@/components/site/Site";
import { Nav } from "@/components/marketing/Nav";
import { PreviewTopBar } from "./PreviewTopBar";
import { DomainSummary, type DomainSummaryDomain } from "./DomainSummary";
import { StatusPanel } from "./StatusPanel";
import { getCurrentUserTier } from "@/lib/billing";

export default async function PreviewPage({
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
    .select("id, slug, content, status, business_id")
    .eq("slug", slug)
    .single();
  if (!site) notFound();

  const { data: biz } = await supabase
    .from("businesses")
    .select("user_id, name")
    .eq("id", site.business_id)
    .single();
  if (!biz || biz.user_id !== user.id) notFound();

  const parsed = SiteContentSchema.safeParse(site.content);
  if (!parsed.success) {
    return (
      <div className="p-10 max-w-xl mx-auto">
        <h1 className="text-2xl font-serif mb-2">Content needs a refresh</h1>
        <p className="text-[oklch(0.45_0.02_265)]">
          The generated content didn't match our current schema. Re-run
          generation from the wizard.
        </p>
      </div>
    );
  }

  const [tier, domainsResult] = await Promise.all([
    getCurrentUserTier(supabase, user.id),
    supabase
      .from("domains")
      .select("id, host, status, expires_at, created_at")
      .eq("site_id", site.id)
      .order("created_at", { ascending: false })
      .limit(1),
  ]);
  const existingDomain = (domainsResult.data?.[0] ?? null) as
    | DomainSummaryDomain
    | null;

  return (
    <div className="min-h-screen bg-[var(--color-cream)]">
      <Nav />
      <PreviewTopBar
        siteId={site.id}
        slug={site.slug}
        brandName={biz.name}
        status={site.status as "draft" | "published"}
      />
      <main className="py-8">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8">
          <div className="grid lg:grid-cols-[280px_1fr] gap-8">
            <aside className="space-y-4 lg:sticky lg:top-32 self-start">
              <DomainSummary
                slug={site.slug}
                tier={tier}
                domain={existingDomain}
                provisioning={domain_purchased}
              />
              <StatusPanel
                siteId={site.id}
                slug={site.slug}
                status={site.status as "draft" | "published"}
                content={parsed.data}
                hasDomain={Boolean(
                  existingDomain && existingDomain.status === "active",
                )}
                customDomain={
                  existingDomain && existingDomain.status === "active"
                    ? existingDomain.host
                    : null
                }
              />
            </aside>
            <div className="rounded-3xl overflow-hidden border border-[var(--color-line)] bg-white shadow-[var(--shadow-card)]">
              <Site content={parsed.data} tier={tier} />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
