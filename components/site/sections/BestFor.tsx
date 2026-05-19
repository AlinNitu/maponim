import { Section } from "../Section";
import type { SiteContent } from "@/lib/ai/schemas";

export function BestFor({ items }: { items: SiteContent["best_for"] }) {
  return (
    <Section
      eyebrow="When to visit"
      title="Best for"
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
