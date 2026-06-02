import { Section } from "../Section";
import { Reveal } from "../Reveal";
import type { SiteContent } from "@/lib/ai/schemas";
import { getStrings, type Language } from "@/lib/i18n";

export function Gallery({
  items,
  language,
}: {
  items: SiteContent["gallery"];
  language?: Language;
}) {
  if (!items || items.length === 0) return null;
  const t = getStrings(language).sections.gallery;

  return (
    <Section id="gallery" eyebrow={t.eyebrow} title={t.title}>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
        {items.map((img, i) => (
          <Reveal
            key={i}
            delay={(i % 3) * 80}
            className="group relative aspect-square overflow-hidden rounded-xl bg-[var(--color-line)]"
          >
            <img
              src={img.url}
              alt={img.alt ?? ""}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
