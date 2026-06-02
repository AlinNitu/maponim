import { Section } from "../Section";
import { Reveal } from "../Reveal";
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
      <Reveal className="flex flex-wrap gap-2 mb-5">
        {section.labels.map((l) => (
          <span
            key={l}
            className="text-sm rounded-full border border-[var(--color-line)] bg-white px-3 py-1"
          >
            {l}
          </span>
        ))}
      </Reveal>
      <Reveal delay={120}>
        <p className="text-lg max-w-3xl">{section.copy}</p>
      </Reveal>
    </Section>
  );
}
