import { Section } from "../Section";
import type { SiteContent } from "@/lib/ai/schemas";

export function Testimonials({
  items,
}: {
  items: SiteContent["testimonials"];
}) {
  return (
    <Section eyebrow="From real guests" title="What they say">
      <ul className="grid sm:grid-cols-2 gap-5">
        {items.map((t, i) => (
          <li
            key={i}
            className="rounded-2xl border border-[var(--color-line)] bg-white p-6"
          >
            <p className="text-[oklch(0.25_0.01_250)]">"{t.text}"</p>
            <p className="mt-3 text-sm text-[oklch(0.5_0.01_250)]">
              — {t.author ?? "A guest"}
              {t.rating ? ` · ${t.rating}★` : ""}
            </p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
