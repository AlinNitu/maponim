import { Section } from "../Section";
import type { SiteContent } from "@/lib/ai/schemas";
import { getStrings, type Language } from "@/lib/i18n";

export function BestFor({
  items,
  language,
}: {
  items: SiteContent["best_for"];
  language?: Language;
}) {
  const t = getStrings(language).sections.bestFor;
  return (
    <Section
      eyebrow={t.eyebrow}
      title={t.title}
      className="bg-[oklch(0.96_0.005_240)]"
    >
      <ul className="grid sm:grid-cols-2 gap-4">
        {items.map((item, i) => (
          <li
            key={i}
            className="rounded-2xl border border-[var(--color-line)] bg-white p-6"
          >
            <h3 className="text-lg mb-1 font-medium">{item.occasion}</h3>
            <p className="text-[oklch(0.4_0.01_250)] text-sm">{item.why}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
