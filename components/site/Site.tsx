import type { SiteContent } from "@/lib/ai/schemas";
import { getTierConfig, type Tier } from "@/lib/billing";
import { getStrings, type Language } from "@/lib/i18n";
import { getTheme, type Theme } from "@/lib/themes";
import {
  getArchetype,
  shouldShowAtmosphere,
  type Archetype,
} from "@/lib/business/taxonomy";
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
import { StickyCTA } from "./StickyCTA";

export function Site({
  content,
  tier = "free",
}: {
  content: SiteContent;
  tier?: Tier;
}) {
  const language = (content.language ?? "en") as Language;
  const t = getStrings(language);
  const theme = getTheme((content.theme ?? "teal") as Theme);
  const archetype = (content.archetype ?? "food_drink") as Archetype;
  const archetypeDef = getArchetype(archetype);
  const showAtmosphere = shouldShowAtmosphere(
    archetypeDef.atmosphere,
    content.atmosphere.labels.length > 0 ||
      content.atmosphere.copy.trim().length > 0,
  );
  // Override the customer-site accent + CTA fill via CSS vars. Maponim's
  // own app shell is unaffected because these vars only apply to this
  // subtree.
  const themeStyle = {
    "--color-ember": theme.accent,
    "--site-cta-bg": theme.accent,
    "--site-cta-fg": theme.onAccent,
  } as React.CSSProperties;
  const stickyCta =
    content.hero.primary_cta ??
    content.hero.order_cta ??
    content.hero.secondary_cta;
  return (
    <div
      className="bg-[var(--color-cream)] text-[var(--color-ink)]"
      style={themeStyle}
    >
      <Hero
        brand={content.brand}
        hero={content.hero}
        hasGallery={content.gallery.length > 0}
        language={language}
      />
      {content.why_love.length > 0 && (
        <WhyLove items={content.why_love} language={language} />
      )}
      {showAtmosphere && (
        <Atmosphere section={content.atmosphere} language={language} />
      )}
      <Gallery items={content.gallery} language={language} />
      {content.signature.length > 0 && (
        <Signature
          items={content.signature}
          language={language}
          archetype={archetype}
        />
      )}
      {content.best_for.length > 0 && (
        <BestFor
          items={content.best_for}
          language={language}
          archetype={archetype}
        />
      )}
      {content.testimonials.length > 0 && (
        <Testimonials items={content.testimonials} language={language} />
      )}
      <Practical
        info={content.practical}
        socials={content.socials}
        language={language}
      />
      {content.faq.length > 0 && <FAQ items={content.faq} language={language} />}
      <FinalCTA section={content.final_cta} />
      <footer className="border-t border-[var(--color-line)] py-8 text-center text-sm text-[oklch(0.5_0.01_250)]">
        {content.socials && (
          <div className="mb-4 flex justify-center">
            <SocialIcons socials={content.socials} />
          </div>
        )}
        <div>{content.brand.name}</div>
        <div className="mt-1">
          {content.attribution ?? t.footer.placeDataPoweredBy} ·{" "}
          {t.footer.siteBy}{" "}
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
      {getTierConfig(tier).watermark && <Watermark language={language} />}
      {stickyCta && (
        <StickyCTA cta={stickyCta} brandName={content.brand.name} />
      )}
    </div>
  );
}
