import type { Metadata } from "next";
import { Cookie } from "lucide-react";
import { Nav } from "@/components/marketing/Nav";
import { Footer } from "@/components/marketing/Footer";
import { Container } from "@/components/ui/Container";
import { PageShell } from "@/components/ui/PageShell";
import { PillBadge } from "@/components/ui/PillBadge";
import { LegalBody } from "@/components/legal/LegalBody";
import { COOKIES } from "@/lib/legal/cookies";

export const metadata: Metadata = {
  title: "Cookies Policy · Maponim",
  description:
    "Maponim only uses strictly necessary cookies. No analytics, no tracking.",
};

export default function CookiesPage() {
  return (
    <PageShell>
      <Nav />
      <main className="py-16">
        <Container className="!max-w-3xl">
          {/* Header */}
          <div className="mb-10">
            <PillBadge tone="outline" icon={<Cookie size={14} />} uppercase>
              Legal
            </PillBadge>
            <h1 className="mt-4 text-4xl sm:text-5xl font-serif">
              Cookies Policy
            </h1>
            <p className="mt-3 text-sm text-[oklch(0.50_0.02_265)]">
              Effective date: {COOKIES.effective_date}
            </p>
          </div>

          {/* Intro */}
          <LegalBody body={COOKIES.intro} className="mb-10" />

          {/* Table of contents */}
          <nav className="card mb-12" aria-label="Contents">
            <h2 className="font-medium mb-3">Contents</h2>
            <ol className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm">
              {COOKIES.sections.map((s) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className="text-[oklch(0.35_0.02_265)] hover:text-[var(--color-ember)]"
                  >
                    {s.number}. {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          {/* Sections */}
          <div className="space-y-14">
            {COOKIES.sections.map((s) => (
              <section key={s.id} id={s.id} className="scroll-mt-20">
                <h2 className="font-serif text-2xl sm:text-3xl mb-4">
                  <span className="text-[var(--color-ember)] mr-2">
                    {s.number}.
                  </span>
                  {s.title}
                </h2>
                <LegalBody body={s.body} />
              </section>
            ))}
          </div>

          {/* Bottom note */}
          <div className="mt-16 pt-8 border-t border-[var(--color-line)] text-sm text-[oklch(0.50_0.02_265)]">
            Questions about cookies? Contact us at{" "}
            <a
              href={`mailto:${COOKIES.contact_email}`}
              className="text-[var(--color-ember)] underline"
            >
              {COOKIES.contact_email}
            </a>
            .
          </div>
        </Container>
      </main>
      <Footer />
    </PageShell>
  );
}
