import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { SiteContentSchema } from "@/lib/ai/schemas";
import { Site } from "@/components/site/Site";
import { getOwnerTierByBusinessId } from "@/lib/billing";

export const dynamic = "force-dynamic";

async function loadPublishedSite(slug: string) {
  const supabase = await createClient();
  const { data: site } = await supabase
    .from("sites")
    .select("slug, content, status, business_id")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (!site) return null;

  const parsed = SiteContentSchema.safeParse(site.content);
  if (!parsed.success) return null;
  return { content: parsed.data, businessId: site.business_id as string };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await loadPublishedSite(slug);
  if (!data) return { title: "Not found" };
  return {
    title: `${data.content.brand.name} — ${data.content.hero.headline}`,
    description: data.content.hero.subheadline,
  };
}

export default async function PublicSitePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await loadPublishedSite(slug);
  if (!data) notFound();
  const tier = await getOwnerTierByBusinessId(data.businessId);
  return <Site content={data.content} tier={tier} />;
}
