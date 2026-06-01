import type { Metadata } from "next";
import { Scale } from "lucide-react";
import { Nav } from "@/components/marketing/Nav";
import { Footer } from "@/components/marketing/Footer";
import { Container } from "@/components/ui/Container";
import { PageShell } from "@/components/ui/PageShell";
import { PillBadge } from "@/components/ui/PillBadge";
import { LegalBody } from "@/components/legal/LegalBody";
import { TERMS } from "@/lib/legal/terms";

export const metadata: Metadata = {
  title: "Terms & Conditions · Maponim",
  description: "The legal terms governing your use of Maponim.",
};

export default function TermsPage() {
  return (
    <PageShell>
      <Nav />
      <main className="py-16">
        <Container className="!max-w-3xl">
          {/* Header */}
          <div className="mb-10">
            <PillBadge tone="outline" icon={<Scale size={14} />} uppercase>
              Legal
            </PillBadge>
            <h1 className="mt-4 text-4xl sm:text-5xl font-serif">
              Terms & Conditions
            </h1>
            <p className="mt-3 text-sm text-[oklch(0.50_0.02_265)]">
              Effective date: {TERMS.effective_date}
            </p>
          </div>

          {/* Intro */}
          <LegalBody body={TERMS.intro} className="mb-10" />

          {/* Table of contents */}
          <nav className="card mb-12" aria-label="Contents">
            <h2 className="font-medium mb-3">Contents</h2>
            <ol className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm">
              {TERMS.sections.map((s) => (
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
            {TERMS.sections.map((s) => (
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
            Questions about these Terms? Contact us at{" "}
            <a
              href={`mailto:${TERMS.contact_email}`}
              className="text-[var(--color-ember)] underline"
            >
              {TERMS.contact_email}
            </a>
            .
          </div>
        </Container>
      </main>
      <Footer />
    </PageShell>
  );
}
