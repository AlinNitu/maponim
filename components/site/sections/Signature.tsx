import { Section } from "../Section";
import type { SiteContent } from "@/lib/ai/schemas";
import { getStrings, type Language } from "@/lib/i18n";

export function Signature({
  items,
  language,
}: {
  items: SiteContent["signature"];
  language?: Language;
}) {
  const t = getStrings(language);
  const sectionT = t.sections.signature;
  return (
    <Section
      eyebrow={sectionT.eyebrow}
      title={sectionT.title}
      className="bg-[oklch(0.96_0.005_240)]"
    >
      <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item, i) => (
          <li
            key={i}
            className="rounded-2xl border border-[var(--color-line)] bg-white p-6"
          >
            <div className="text-xs uppercase tracking-wide text-[var(--color-ember)] mb-2">
              {t.signatureKind[item.kind] ?? item.kind}
            </div>
            <h3 className="text-xl mb-2 font-serif">{item.name}</h3>
            <p className="text-[oklch(0.35_0.01_250)] text-sm">
              {item.description}
            </p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
