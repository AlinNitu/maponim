import { Section } from "../Section";
import { Reveal } from "../Reveal";
import type { SiteContent } from "@/lib/ai/schemas";
import { getStrings, type Language } from "@/lib/i18n";

export function FAQ({
  items,
  language,
}: {
  items: SiteContent["faq"];
  language?: Language;
}) {
  const t = getStrings(language).sections.faq;
  return (
    <Section eyebrow={t.eyebrow} title={t.title}>
      <ul className="divide-y divide-[var(--color-line)] border-y border-[var(--color-line)]">
        {items.map((item, i) => (
          <Reveal as="li" key={i} delay={i * 50} className="py-5">
            <details className="group">
              <summary className="cursor-pointer list-none flex items-center justify-between text-lg font-medium">
                <span>{item.question}</span>
                <span className="ml-3 text-[var(--color-ember)] transition group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-2 text-[oklch(0.35_0.01_250)]">{item.answer}</p>
            </details>
          </Reveal>
        ))}
      </ul>
    </Section>
  );
}
