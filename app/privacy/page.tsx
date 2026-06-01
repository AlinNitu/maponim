import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { Nav } from "@/components/marketing/Nav";
import { Footer } from "@/components/marketing/Footer";
import { Container } from "@/components/ui/Container";
import { PageShell } from "@/components/ui/PageShell";
import { PillBadge } from "@/components/ui/PillBadge";
import { LegalBody } from "@/components/legal/LegalBody";
import { PRIVACY } from "@/lib/legal/privacy";

export const metadata: Metadata = {
  title: "Privacy Policy · Maponim",
  description:
    "How Maponim collects, uses, shares, and protects your personal data.",
};

export default function PrivacyPage() {
  return (
    <PageShell>
      <Nav />
      <main className="py-16">
        <Container className="!max-w-3xl">
          {/* Header */}
          <div className="mb-10">
            <PillBadge tone="outline" icon={<ShieldCheck size={14} />} uppercase>
              Legal
            </PillBadge>
            <h1 className="mt-4 text-4xl sm:text-5xl font-serif">
              Privacy Policy
            </h1>
            <p className="mt-3 text-sm text-[oklch(0.50_0.02_265)]">
              Effective date: {PRIVACY.effective_date}
            </p>
          </div>

          {/* Intro */}
          <LegalBody body={PRIVACY.intro} className="mb-10" />

          {/* Table of contents */}
          <nav className="card mb-12" aria-label="Contents">
            <h2 className="font-medium mb-3">Contents</h2>
            <ol className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm">
              {PRIVACY.sections.map((s) => (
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
            {PRIVACY.sections.map((s) => (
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
            Privacy questions, requests, or complaints? Contact us at{" "}
            <a
              href={`mailto:${PRIVACY.contact_email}`}
              className="text-[var(--color-ember)] underline"
            >
              {PRIVACY.contact_email}
            </a>
            .
          </div>
        </Container>
      </main>
      <Footer />
    </PageShell>
  );
}
