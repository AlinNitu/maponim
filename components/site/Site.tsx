import type { SiteContent } from "@/lib/ai/schemas";
import { getTierConfig, type Tier } from "@/lib/billing";
import { Hero } from "./sections/Hero";
import { WhyLove } from "./sections/WhyLove";
import { Signature } from "./sections/Signature";
import { Atmosphere } from "./sections/Atmosphere";
import { Gallery } from "./sections/Gallery";
import { BestFor } from "./sections/BestFor";
import { Testimonials } from "./sections/Testimonials";
import { Practical } from "./sections/Practical";
import { FAQ } from "./sections/FAQ";
import { FinalCTA } from "./sections/FinalCTA";
import { Watermark } from "./Watermark";
import { SocialIcons } from "./SocialIcons";

export function Site({
  content,
  tier = "free",
}: {
  content: SiteContent;
  tier?: Tier;
}) {
  return (
    <div className="bg-[var(--color-cream)] text-[var(--color-ink)]">
      <Hero
        brand={content.brand}
        hero={content.hero}
        hasGallery={content.gallery.length > 0}
      />
      {content.why_love.length > 0 && <WhyLove items={content.why_love} />}
      <Atmosphere section={content.atmosphere} />
      <Gallery items={content.gallery} />
      {content.signature.length > 0 && (
        <Signature items={content.signature} />
      )}
      {content.best_for.length > 0 && <BestFor items={content.best_for} />}
      {content.testimonials.length > 0 && (
        <Testimonials items={content.testimonials} />
      )}
      <Practical info={content.practical} socials={content.socials} />
      {content.faq.length > 0 && <FAQ items={content.faq} />}
      <FinalCTA section={content.final_cta} />
      <footer className="border-t border-[var(--color-line)] py-8 text-center text-sm text-[oklch(0.5_0.01_250)]">
        {content.socials && (
          <div className="mb-4 flex justify-center">
            <SocialIcons socials={content.socials} />
          </div>
        )}
        <div>{content.brand.name}</div>
        <div className="mt-1">
          {content.attribution ?? "Place data powered by Google."} · Site by{" "}
          <a href="/" className="underline">
            Maponim
          </a>
        </div>
        {content.attribution_photos && (
          <div className="mt-1 text-xs opacity-80">
            {content.attribution_photos}
          </div>
        )}
      </footer>
      {getTierConfig(tier).watermark && <Watermark />}
    </div>
  );
}
