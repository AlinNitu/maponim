import { Section } from "../Section";
import type { SiteContent } from "@/lib/ai/schemas";

export function Atmosphere({
  section,
}: {
  section: SiteContent["atmosphere"];
}) {
  return (
    <Section eyebrow="The room" title="Atmosphere">
      <div className="flex flex-wrap gap-2 mb-5">
        {section.labels.map((l) => (
          <span
            key={l}
            className="text-sm rounded-full border border-[var(--color-line)] bg-white px-3 py-1"
          >
            {l}
          </span>
        ))}
      </div>
      <p className="text-lg max-w-3xl">{section.copy}</p>
    </Section>
  );
}
