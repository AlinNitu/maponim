import { Section } from "../Section";
import type { SiteContent } from "@/lib/ai/schemas";

export function WhyLove({ items }: { items: SiteContent["why_love"] }) {
  return (
    <Section eyebrow="What guests say" title="Why people love us">
      <ul className="grid sm:grid-cols-2 gap-5">
        {items.map((item, i) => (
          <li
            key={i}
            className="rounded-2xl border border-[var(--color-line)] bg-white p-6"
          >
            <h3 className="text-xl mb-2 font-serif">{item.title}</h3>
            <p className="text-[oklch(0.35_0.01_250)]">{item.body}</p>
            {item.source_excerpt && (
              <p className="mt-4 text-sm border-l-2 border-[var(--color-ember)] pl-3 italic text-[oklch(0.4_0.01_250)]">
                "{item.source_excerpt}"
              </p>
            )}
          </li>
        ))}
      </ul>
    </Section>
  );
}
