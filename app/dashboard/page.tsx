import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Nav } from "@/components/marketing/Nav";
import { Footer } from "@/components/marketing/Footer";
import { requireUser } from "@/lib/auth";
import { SignOutButton } from "./SignOutButton";

export default async function DashboardPage() {
  const { supabase, user } = await requireUser();

  const { data: businesses } = await supabase
    .from("businesses")
    .select(
      "id, name, slug, city, country, updated_at, sites(id, status, updated_at)",
    )
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  return (
    <>
      <Nav />
      <main className="py-10 min-h-[60vh]">
        <Container>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
            <div>
              <h1 className="text-3xl font-serif">Your places</h1>
              <p className="text-sm text-[oklch(0.45_0.02_60)]">
                Signed in as {user.email}
              </p>
            </div>
            <div className="flex gap-2">
              <Link href="/create" className="btn btn-primary">
                + Create new site
              </Link>
              <SignOutButton />
            </div>
          </div>

          {(!businesses || businesses.length === 0) && (
            <div className="card text-center py-12">
              <h2 className="text-2xl font-serif mb-2">
                No sites yet.
              </h2>
              <p className="text-[oklch(0.45_0.02_60)] mb-5">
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
                        <p className="text-sm text-[oklch(0.5_0.02_60)]">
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
    setup: "bg-[oklch(0.92_0.02_60)] text-[oklch(0.4_0.02_60)]",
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
