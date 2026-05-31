import { Section } from "../Section";
import type { SiteContent } from "@/lib/ai/schemas";
import { getStrings, type Language } from "@/lib/i18n";

export function Testimonials({
  items,
  language,
}: {
  items: SiteContent["testimonials"];
  language?: Language;
}) {
  const t = getStrings(language);
  const sectionT = t.sections.testimonials;
  return (
    <Section eyebrow={sectionT.eyebrow} title={sectionT.title}>
      <ul className="grid sm:grid-cols-2 gap-5">
        {items.map((item, i) => (
          <li
            key={i}
            className="rounded-2xl border border-[var(--color-line)] bg-white p-6"
          >
            <p className="text-[oklch(0.25_0.01_250)]">"{item.text}"</p>
            <p className="mt-3 text-sm text-[oklch(0.5_0.01_250)]">
              — {item.author ?? t.testimonials.anonymousAuthor}
              {item.rating ? ` · ${item.rating}★` : ""}
            </p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
