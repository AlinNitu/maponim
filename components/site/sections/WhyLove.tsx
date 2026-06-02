import { Section } from "../Section";
import { Reveal } from "../Reveal";
import type { SiteContent } from "@/lib/ai/schemas";
import { getStrings, type Language } from "@/lib/i18n";

export function WhyLove({
  items,
  language,
}: {
  items: SiteContent["why_love"];
  language?: Language;
}) {
  const t = getStrings(language).sections.whyLove;
  return (
    <Section eyebrow={t.eyebrow} title={t.title}>
      <ul className="grid sm:grid-cols-2 gap-5">
        {items.map((item, i) => (
          <Reveal
            as="li"
            key={i}
            delay={i * 70}
            className="rounded-2xl border border-[var(--color-line)] bg-white p-6 transition-shadow duration-300 hover:shadow-[var(--shadow-card-lg)]"
          >
            <h3 className="text-xl mb-2 font-serif">{item.title}</h3>
            <p className="text-[oklch(0.35_0.01_250)]">{item.body}</p>
            {item.source_excerpt && (
              <p className="mt-4 text-sm border-l-2 border-[var(--color-ember)] pl-3 italic text-[oklch(0.4_0.01_250)]">
                "{item.source_excerpt}"
              </p>
            )}
          </Reveal>
        ))}
      </ul>
    </Section>
  );
}
