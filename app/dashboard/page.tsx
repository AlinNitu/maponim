import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Nav } from "@/components/marketing/Nav";
import { Footer } from "@/components/marketing/Footer";
import { requireUser } from "@/lib/auth";
import { getCurrentUserTier } from "@/lib/billing";
import { ManageSubscriptionButton } from "./ManageSubscriptionButton";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ upgraded?: string }>;
}) {
  const { supabase, user } = await requireUser();
  const { upgraded } = await searchParams;

  const [businessesResult, tier] = await Promise.all([
    supabase
      .from("businesses")
      .select(
        "id, name, slug, city, country, updated_at, sites(id, status, updated_at)",
      )
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false }),
    getCurrentUserTier(supabase, user.id),
  ]);
  const businesses = businessesResult.data;

  return (
    <>
      <Nav />
      <main className="py-10 min-h-[60vh]">
        <Container>
          {upgraded && (
            <div className="card mb-6 border-[var(--color-sage)]/40 bg-[var(--color-sage)]/10">
              <h2 className="text-lg font-medium">Welcome to Pro 🎉</h2>
              <p className="text-sm text-[oklch(0.35_0.05_165)]">
                Your subscription is active. The watermark is gone on all your
                published sites. Refresh if you don't see it update right away.
              </p>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
            <div>
              <h1 className="text-3xl font-serif">Your places</h1>
              <p className="text-sm text-[oklch(0.45_0.01_250)]">
                Signed in as {user.email}
                {" · "}
                {tier === "pro" ? (
                  <span className="text-[oklch(0.35_0.05_165)] font-medium">
                    Pro plan
                  </span>
                ) : (
                  <span>Free plan</span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {tier === "free" ? (
                <Link href="/pricing" className="btn btn-ghost">
                  Upgrade to Pro
                </Link>
              ) : (
                <ManageSubscriptionButton />
              )}
              <Link href="/create" className="btn btn-primary">
                + Create new site
              </Link>
            </div>
          </div>

          {(!businesses || businesses.length === 0) && (
            <div className="card text-center py-12">
              <h2 className="text-2xl font-serif mb-2">
                No sites yet.
              </h2>
              <p className="text-[oklch(0.45_0.01_250)] mb-5">
                Build your first one in about 5 minutes.
              </p>
              <Link href="/create" className="btn btn-primary">
                Get started
              </Link>
            </div>
          )}

          {businesses && businesses.length > 0 && (
            <ul className="grid sm:grid-cols-2 gap-4">
              {businesses.map((b) => {
                const site = Array.isArray(b.sites) ? b.sites[0] : b.sites;
                return (
                  <li key={b.id} className="card">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-medium">{b.name}</h3>
                        <p className="text-sm text-[oklch(0.5_0.01_250)]">
                          {[b.city, b.country].filter(Boolean).join(", ")}
                        </p>
                      </div>
                      {site ? (
                        <StatusPill status={site.status} />
                      ) : (
                        <StatusPill status="setup" />
                      )}
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {site ? (
                        <>
                          <Link
                            href={`/site/${b.slug}/preview`}
                            className="btn btn-ghost"
                          >
                            Preview
                          </Link>
                          <Link
                            href={`/site/${b.slug}/edit`}
                            className="btn btn-ghost"
                          >
                            Edit
                          </Link>
                          {site.status === "published" && (
                            <Link
                              href={`/s/${b.slug}`}
                              className="btn btn-ghost"
                              target="_blank"
                            >
                              Open live ↗
                            </Link>
                          )}
                        </>
                      ) : (
                        <Link
                          href={`/create/building?business=${b.id}`}
                          className="btn btn-primary"
                        >
                          Build site →
                        </Link>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Container>
      </main>
      <Footer />
    </>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    published: "bg-[var(--color-sage)]/20 text-[oklch(0.35_0.05_150)]",
    draft: "bg-[oklch(0.93_0.04_80)] text-[oklch(0.4_0.06_60)]",
    setup: "bg-[oklch(0.92_0.01_250)] text-[oklch(0.4_0.01_250)]",
  };
  const label =
    status === "published"
      ? "Live"
      : status === "draft"
      ? "Draft"
      : "Setup in progress";
  return (
    <span
      className={`text-xs uppercase tracking-wide rounded-full px-2 py-0.5 ${map[status] ?? map.setup}`}
    >
      {label}
    </span>
  );
}
