import { Section } from "../Section";
import { Reveal } from "../Reveal";
import type { SiteContent } from "@/lib/ai/schemas";
import { type Language } from "@/lib/i18n";
import { getArchetype, type Archetype } from "@/lib/business/taxonomy";

export function BestFor({
  items,
  language,
  archetype = "food_drink",
}: {
  items: SiteContent["best_for"];
  language?: Language;
  archetype?: Archetype;
}) {
  const lang = language ?? "en";
  const label = getArchetype(archetype).bestFor;
  return (
    <Section
      eyebrow={label.eyebrow[lang]}
      title={label.title[lang]}
      className="bg-[oklch(0.96_0.005_240)]"
    >
      <ul className="grid sm:grid-cols-2 gap-4">
        {items.map((item, i) => (
          <Reveal
            as="li"
            key={i}
            delay={i * 70}
            className="rounded-2xl border border-[var(--color-line)] bg-white p-6 transition-shadow duration-300 hover:shadow-[var(--shadow-card-lg)]"
          >
            <h3 className="text-lg mb-1 font-medium">{item.occasion}</h3>
            <p className="text-[oklch(0.4_0.01_250)] text-sm">{item.why}</p>
          </Reveal>
        ))}
      </ul>
    </Section>
  );
}
