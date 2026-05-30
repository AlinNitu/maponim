import Link from "next/link";
import {
  ArrowRight,
  Sparkles,
  Heart,
  Star,
  MapPin,
  Rocket,
  ShieldCheck,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Nav } from "@/components/marketing/Nav";
import { Footer } from "@/components/marketing/Footer";
import { PageShell } from "@/components/ui/PageShell";
import { PillBadge } from "@/components/ui/PillBadge";
import { IconBadge } from "@/components/ui/IconBadge";
import { FloatingChip } from "@/components/ui/Decorations";
import { LandingMockup } from "@/components/marketing/LandingMockup";
import { createClient } from "@/lib/supabase/server";

export default async function LandingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const signedIn = Boolean(user);
  return (
    <PageShell decorated>
      <Nav />
      <main>
        {/* Hero */}
        <section className="pt-10 pb-20 sm:pt-16 sm:pb-24">
          <Container>
            <div className="grid lg:grid-cols-[1.05fr_1fr] gap-10 lg:gap-12 items-center">
              <div>
                <PillBadge
                  tone="outline"
                  icon={<Sparkles size={14} />}
                  uppercase
                >
                  For restaurants, bars & cafés
                </PillBadge>
                <h1 className="mt-6 text-5xl sm:text-6xl leading-[1.02] font-serif">
                  Turn your Google reviews into a website your customers{" "}
                  <span
                    className="bg-clip-text text-transparent"
                    style={{ backgroundImage: "var(--gradient-brand)" }}
                  >
                    love.
                  </span>
                </h1>
                <p className="mt-6 text-lg text-[oklch(0.40_0.02_265)] max-w-xl">
                  Maponim reads what guests say about you and builds a one-page
                  website that shows why they keep coming back. Beautiful,
                  mobile, ready in minutes.
                </p>
                <div className="mt-9 flex flex-wrap items-center gap-5">
                  <Link
                    href="/create"
                    className="btn btn-gradient px-6 py-3.5 text-base"
                  >
                    Create your site
                    <ArrowRight size={18} />
                  </Link>
                  <Link
                    href={signedIn ? "/dashboard" : "/login"}
                    className="text-sm font-medium text-[var(--color-ink)] underline decoration-[var(--color-ember)] decoration-2 underline-offset-[6px] hover:decoration-[var(--color-violet)]"
                  >
                    {signedIn
                      ? "Go to dashboard"
                      : "I already have an account"}
                  </Link>
                </div>
                <p className="mt-5 inline-flex items-center gap-2 text-sm text-[oklch(0.45_0.02_265)]">
                  <ShieldCheck size={16} className="text-[var(--color-ember)]" />
                  No credit card. Paste your Google Maps link and we'll do the
                  rest.
                </p>
              </div>

              <div className="relative">
                <FloatingChip
                  icon={<Heart size={22} />}
                  tone="mint"
                  size={56}
                  className="-left-4 top-4 z-10"
                />
                <FloatingChip
                  icon={<Star size={22} />}
                  tone="violet"
                  size={56}
                  className="left-[14%] -bottom-6 z-10"
                />
                <LandingMockup />
              </div>
            </div>
          </Container>
        </section>

        {/* Steps */}
        <section className="pb-24">
          <Container>
            <div className="grid sm:grid-cols-3 gap-5 relative">
              {STEPS.map((s, i) => (
                <div key={s.title} className="relative">
                  <div className="card h-full">
                    <IconBadge icon={s.icon} tint={s.tint} size="md" />
                    <div className="mt-5 text-xs uppercase tracking-wider text-[var(--color-ember)] font-medium">
                      Step {i + 1}
                    </div>
                    <h3 className="mt-1 text-xl">{s.title}</h3>
                    <p className="mt-2 text-sm text-[oklch(0.45_0.02_265)]">
                      {s.body}
                    </p>
                  </div>
                  {i < STEPS.length - 1 && (
                    <div
                      aria-hidden
                      className="hidden sm:flex absolute top-1/2 -right-3 -translate-y-1/2 h-9 w-9 items-center justify-center rounded-full bg-white border border-[var(--color-line)] text-[oklch(0.50_0.02_265)] z-10 shadow-[var(--shadow-card)]"
                    >
                      <ArrowRight size={16} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Container>
        </section>

        {/* Reassurance */}
        <section className="pb-24">
          <Container>
            <div className="card-flat bg-[var(--color-ink)] text-[var(--color-cream)] border-transparent !p-10 sm:!p-12">
              <h2 className="text-3xl font-serif mb-3">
                Grounded in your real reviews.
              </h2>
              <p className="opacity-80 max-w-2xl">
                We don't invent claims. Every line on your site is backed by a
                customer review, your business profile, or something you wrote
                yourself. You edit anything, anytime.
              </p>
            </div>
          </Container>
        </section>
      </main>
      <Footer />
    </PageShell>
  );
}

const STEPS = [
  {
    title: "Find your place",
    body: "Paste your Google Maps link or search for your business. We grab the public info — name, hours, phone.",
    icon: <MapPin size={20} />,
    tint: "teal" as const,
  },
  {
    title: "We read the reviews",
    body: "AI extracts what guests love: vibe, signature dishes, best occasions, and what to be careful of.",
    icon: <Sparkles size={20} />,
    tint: "violet" as const,
  },
  {
    title: "Publish a site",
    body: "Get a clean, mobile-first one-pager. Edit any line. Publish to a sharable link in one click.",
    icon: <Rocket size={20} />,
    tint: "mint" as const,
  },
];
