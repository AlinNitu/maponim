import { Section } from "../Section";
import type { SiteContent } from "@/lib/ai/schemas";
import { getStrings, type Language } from "@/lib/i18n";

export function Atmosphere({
  section,
  language,
}: {
  section: SiteContent["atmosphere"];
  language?: Language;
}) {
  const t = getStrings(language).sections.atmosphere;
  return (
    <Section eyebrow={t.eyebrow} title={t.title}>
      <div className="flex flex-wrap gap-2 mb-5">
        {section.labels.map((l) => (
          <span
            key={l}
            className="text-sm rounded-full border border-[var(--color-line)] bg-white px-3 py-1"
          >
            {l}
          </span>
        ))}
      </div>
      <p className="text-lg max-w-3xl">{section.copy}</p>
    </Section>
  );
}
