import { Section } from "../Section";
import type { SiteContent } from "@/lib/ai/schemas";

const KIND_LABEL: Record<string, string> = {
  dish: "Dish",
  drink: "Drink",
  experience: "Experience",
  vibe: "Vibe",
};

export function Signature({ items }: { items: SiteContent["signature"] }) {
  return (
    <Section
      eyebrow="Don't miss"
      title="Signature experiences"
      className="bg-[oklch(0.96_0.005_240)]"
    >
      <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item, i) => (
          <li
            key={i}
            className="rounded-2xl border border-[var(--color-line)] bg-white p-6"
          >
            <div className="text-xs uppercase tracking-wide text-[var(--color-ember)] mb-2">
              {KIND_LABEL[item.kind] ?? item.kind}
            </div>
            <h3 className="text-xl mb-2 font-serif">{item.name}</h3>
            <p className="text-[oklch(0.35_0.01_250)] text-sm">{item.description}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
