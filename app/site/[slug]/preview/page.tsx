import { notFound } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { SiteContentSchema } from "@/lib/ai/schemas";
import { Site } from "@/components/site/Site";
import { PublishBar } from "./PublishBar";
import { DomainSection, type ExistingDomain } from "./DomainSection";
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
        <p className="text-[oklch(0.45_0.01_250)]">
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
    | ExistingDomain
    | null;

  return (
    <div className="min-h-screen">
      <PublishBar
        siteId={site.id}
        slug={site.slug}
        status={site.status as "draft" | "published"}
      />
      <DomainSection
        siteId={site.id}
        tier={tier}
        domain={existingDomain}
        purchasedHost={domain_purchased}
      />
      <Site content={parsed.data} tier={tier} />
      <div className="border-t border-[var(--color-line)] bg-[oklch(0.96_0.005_240)] py-10 text-center">
        <Link href={`/site/${slug}/edit`} className="btn btn-ghost">
          Edit content
        </Link>
      </div>
    </div>
  );
}
