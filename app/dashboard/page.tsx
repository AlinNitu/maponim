import Link from "next/link";
import {
  MapPin,
  Plus,
  Sparkles,
  Rocket,
  Store,
  Eye,
  Pencil,
  ExternalLink,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Nav } from "@/components/marketing/Nav";
import { Footer } from "@/components/marketing/Footer";
import { PageShell } from "@/components/ui/PageShell";
import { PillBadge } from "@/components/ui/PillBadge";
import { IconBadge } from "@/components/ui/IconBadge";
import { requireUser } from "@/lib/auth";
import {
  getCurrentUserTier,
  getTierConfig,
  isPaidTier,
  PAID_PLANS_DISCONTINUED,
} from "@/lib/billing";
import { reconcileByUserId } from "@/lib/billing-sync";
import { ManageSubscriptionButton } from "./ManageSubscriptionButton";
import { RefreshSubscriptionButton } from "./RefreshSubscriptionButton";
import { SiteCardMenu } from "./SiteCardMenu";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ upgraded?: string }>;
}) {
  const { supabase, user } = await requireUser();
  const { upgraded } = await searchParams;

  // Defense in depth: when the user lands here from a Stripe success URL
  // (?upgraded=pro/agency), reconcile their tier against Stripe BEFORE
  // reading it from the DB. Handles the inherent race between Stripe's
  // redirect and the webhook delivering events, AND failure modes where
  // the webhook isn't running at all (deployment lag, signing-secret
  // mismatch, etc). On every other dashboard load we skip this to avoid
  // adding a Stripe API call to a hot path.
  if (upgraded) {
    await reconcileByUserId(user.id);
  }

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
    <PageShell decorated>
      <Nav />
      <main className="py-10 min-h-[60vh]">
        <Container>
          {upgraded && (
            <div className="card mb-6 !border-[var(--color-sage)]/40 bg-[var(--tint-mint)]">
              <h2 className="text-lg font-medium">
                Welcome to {getTierConfig(tier).label}
              </h2>
              <p className="text-sm text-[oklch(0.40_0.10_165)]">
                Your subscription is active. The watermark is gone on all your
                published sites. Refresh if you don't see it update right away.
              </p>
            </div>
          )}

          {(() => {
            const used = businesses?.length ?? 0;
            const cap = getTierConfig(tier).sites;
            const atCap = used >= cap;
            const nearCap = !atCap && used / cap >= 0.8;
            return (
              <div className="flex flex-wrap items-start justify-between gap-3 mb-8">
                <div className="flex items-start gap-4">
                  <IconBadge icon={<MapPin size={20} />} tint="teal" size="lg" />
                  <div>
                    <h1 className="text-3xl sm:text-4xl font-serif">
                      Your places
                    </h1>
                    <p className="mt-1 text-sm text-[oklch(0.45_0.02_265)] flex items-center gap-2 flex-wrap">
                      <span>Signed in as {user.email}</span>
                      <PillBadge tone={isPaidTier(tier) ? "mint" : "ink"}>
                        {getTierConfig(tier).label} plan
                      </PillBadge>
                      <span
                        className={
                          atCap
                            ? "text-[oklch(0.50_0.13_25)] font-medium"
                            : nearCap
                              ? "text-[oklch(0.50_0.10_60)] font-medium"
                              : undefined
                        }
                      >
                        · {used} of {cap} site{cap === 1 ? "" : "s"} used
                      </span>
                      <RefreshSubscriptionButton />
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {isPaidTier(tier) ? (
                    <ManageSubscriptionButton />
                  ) : PAID_PLANS_DISCONTINUED ? null : (
                    <Link href="/pricing" className="btn btn-outline">
                      Upgrade
                    </Link>
                  )}
                  {atCap && PAID_PLANS_DISCONTINUED ? (
                    <span
                      className="btn btn-outline opacity-60 cursor-not-allowed"
                      title="Delete an existing site to create a new one. Paid plans are no longer available."
                    >
                      Site limit reached
                    </span>
                  ) : atCap ? (
                    <Link href="/pricing" className="btn btn-gradient">
                      Upgrade to add more
                    </Link>
                  ) : (
                    <Link href="/create" className="btn btn-gradient">
                      <Plus size={16} />
                      Create new site
                    </Link>
                  )}
                </div>
              </div>
            );
          })()}

          {(!businesses || businesses.length === 0) && (
            <div className="card text-center py-16">
              <IconBadge
                icon={<Sparkles size={22} />}
                tint="violet"
                size="lg"
                className="mx-auto mb-4"
              />
              <h2 className="text-2xl font-serif mb-2">No sites yet.</h2>
              <p className="text-[oklch(0.45_0.02_265)] mb-6">
                Build your first one in about 5 minutes.
              </p>
              <Link href="/create" className="btn btn-gradient">
                <Plus size={16} />
                Get started
              </Link>
            </div>
          )}

          {businesses && businesses.length > 0 && (
            <ul className="grid sm:grid-cols-2 gap-5">
              {businesses.map((b) => {
                const site = Array.isArray(b.sites) ? b.sites[0] : b.sites;
                const status = site ? site.status : "setup";
                return (
                  <li key={b.id} className="card">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <IconBadge
                          icon={<Store size={20} />}
                          tint="mint"
                          size="lg"
                        />
                        <div className="min-w-0">
                          <h3 className="text-lg font-medium truncate">
                            {b.name}
                          </h3>
                          <p className="text-sm text-[oklch(0.50_0.02_265)] truncate">
                            {[b.city, b.country].filter(Boolean).join(", ") ||
                              "—"}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <StatusPill status={status} />
                        <SiteCardMenu businessId={b.id} businessName={b.name} />
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-[var(--color-line)] flex flex-wrap items-center gap-2">
                      {site ? (
                        <>
                          <Link
                            href={`/site/${b.slug}/preview`}
                            className="btn btn-outline"
                          >
                            <Eye size={16} />
                            Preview
                          </Link>
                          <Link
                            href={`/site/${b.slug}/edit`}
                            className="btn"
                            style={{
                              background: "var(--tint-teal)",
                              color: "var(--color-ember)",
                            }}
                          >
                            <Pencil size={16} />
                            Edit
                          </Link>
                          {site.status === "published" && (
                            <Link
                              href={`/s/${b.slug}`}
                              className="btn btn-ghost"
                              target="_blank"
                            >
                              <ExternalLink size={16} />
                              Open live
                            </Link>
                          )}
                        </>
                      ) : (
                        <Link
                          href={`/create/building?business=${b.id}`}
                          className="btn btn-gradient"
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

          {/* Explainer */}
          <div className="mt-12 card !p-8 grid sm:grid-cols-3 gap-6 divide-y sm:divide-y-0 sm:divide-x divide-[var(--color-line)]">
            {EXPLAINER.map((e) => (
              <div key={e.title} className="pt-6 sm:pt-0 sm:px-6 first:sm:pl-0">
                <div className="flex items-start gap-3">
                  <IconBadge icon={e.icon} tint={e.tint} size="md" />
                  <div>
                    <div className="font-medium">{e.title}</div>
                    <p className="mt-1 text-sm text-[oklch(0.45_0.02_265)]">
                      {e.body}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </main>
      <Footer />
    </PageShell>
  );
}

const EXPLAINER = [
  {
    title: "Collect reviews",
    body: "We pull your Google reviews automatically and securely.",
    icon: <MapPin size={18} />,
    tint: "teal" as const,
  },
  {
    title: "AI understands",
    body: "Our AI finds what guests love most and what makes your place special.",
    icon: <Sparkles size={18} />,
    tint: "violet" as const,
  },
  {
    title: "Publish & grow",
    body: "Get a beautiful one-page site that builds trust and brings more customers.",
    icon: <Rocket size={18} />,
    tint: "mint" as const,
  },
];

function StatusPill({ status }: { status: string }) {
  if (status === "published") {
    return (
      <PillBadge tone="mint" uppercase>
        Live
      </PillBadge>
    );
  }
  if (status === "draft") {
    return (
      <PillBadge tone="peach" uppercase>
        Draft
      </PillBadge>
    );
  }
  return (
    <PillBadge tone="ink" uppercase>
      Setup
    </PillBadge>
  );
}
