import { Section } from "../Section";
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
          <div
            key={i}
            className="relative aspect-square overflow-hidden rounded-xl bg-[var(--color-line)]"
          >
            <img
              src={img.url}
              alt={img.alt ?? ""}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 hover:scale-105"
            />
          </div>
        ))}
      </div>
    </Section>
  );
}
