import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { SiteContentSchema } from "@/lib/ai/schemas";
import { Nav } from "@/components/marketing/Nav";
import { Editor } from "./Editor";

export default async function EditPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { supabase, user } = await requireUser();

  const { data: site } = await supabase
    .from("sites")
    .select("id, slug, content, business_id")
    .eq("slug", slug)
    .single();
  if (!site) notFound();

  const { data: biz } = await supabase
    .from("businesses")
    .select("user_id")
    .eq("id", site.business_id)
    .single();
  if (!biz || biz.user_id !== user.id) notFound();

  const parsed = SiteContentSchema.safeParse(site.content);
  if (!parsed.success) {
    return (
      <div className="p-10 max-w-xl mx-auto">
        <h1 className="text-2xl font-serif mb-2">Content needs a refresh</h1>
        <p className="text-[oklch(0.45_0.02_265)]">
          The stored content doesn't match the current schema. Regenerate from
          the wizard.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-cream)]">
      <Nav />
      <Editor siteId={site.id} slug={site.slug} initial={parsed.data} />
    </div>
  );
}
