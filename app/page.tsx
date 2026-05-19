import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Nav } from "@/components/marketing/Nav";
import { Footer } from "@/components/marketing/Footer";

export default function LandingPage() {
  return (
    <>
      <Nav />
      <main>
        <section className="pt-16 pb-20 sm:pt-24 sm:pb-28">
          <Container>
            <div className="max-w-3xl">
              <p className="text-sm uppercase tracking-[0.2em] text-[var(--color-ember)] mb-5">
                For restaurants, bars & cafés
              </p>
              <h1 className="text-5xl sm:text-6xl leading-[1.05] font-serif">
                Turn your Google reviews into a website your customers love.
              </h1>
              <p className="mt-6 text-lg text-[oklch(0.4_0.01_250)] max-w-2xl">
                Maponim reads what guests say about you and builds a one-page
                website that shows why they keep coming back. Beautiful, mobile,
                ready in minutes.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link href="/create" className="btn btn-primary">
                  Create your site
                </Link>
                <Link href="/login" className="btn btn-ghost">
                  I already have an account
                </Link>
              </div>
              <p className="mt-4 text-sm text-[oklch(0.5_0.01_250)]">
                No credit card. Paste your Google Maps link or your reviews —
                we'll do the rest.
              </p>
            </div>
          </Container>
        </section>

        <section className="pb-20">
          <Container>
            <div className="grid sm:grid-cols-3 gap-5">
              {STEPS.map((s, i) => (
                <div key={s.title} className="card">
                  <div className="text-sm text-[var(--color-ember)] font-medium mb-2">
                    Step {i + 1}
                  </div>
                  <h3 className="text-xl mb-2">{s.title}</h3>
                  <p className="text-[oklch(0.4_0.01_250)]">{s.body}</p>
                </div>
              ))}
            </div>
          </Container>
        </section>

        <section className="pb-24">
          <Container>
            <div className="card bg-[var(--color-ink)] text-[var(--color-cream)] border-transparent">
              <h2 className="text-3xl font-serif mb-2">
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
    </>
  );
}

const STEPS = [
  {
    title: "Find your place",
    body: "Paste your Google Maps link or search for your business. We grab the public info — name, hours, phone.",
  },
  {
    title: "We read the reviews",
    body: "AI extracts what guests love: vibe, signature dishes, best occasions, and what to be careful of.",
  },
  {
    title: "Publish a site",
    body: "Get a clean, mobile-first one-pager. Edit any line. Publish to a sharable link in one click.",
  },
];
