import { Cta } from "../Section";
import { Reveal } from "../Reveal";
import type { SiteContent } from "@/lib/ai/schemas";

export function FinalCTA({
  section,
}: {
  section: SiteContent["final_cta"];
}) {
  return (
    <section className="site-mesh relative overflow-hidden py-20 sm:py-28">
      <div className="grain-overlay" />
      <Reveal className="relative mx-auto max-w-3xl text-center px-5 sm:px-8">
        <h2 className="text-3xl sm:text-5xl font-serif leading-tight">
          {section.headline}
        </h2>
        {section.body && (
          <p className="mt-4 text-lg text-[oklch(0.35_0.01_250)]">
            {section.body}
          </p>
        )}
        <div className="mt-7 flex justify-center">
          <Cta cta={section.cta} />
        </div>
      </Reveal>
    </section>
  );
}
