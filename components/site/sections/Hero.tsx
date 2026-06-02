import type { SiteContent } from "@/lib/ai/schemas";
import { Cta } from "../Section";
import { Reveal } from "../Reveal";
import { CountUp } from "../CountUp";
import { HeroVideo } from "../HeroVideo";
import { cinemagraphEnabled } from "@/lib/media/flags";
import { getStrings, type Language } from "@/lib/i18n";

function RatingBlock({ rating }: { rating: NonNullable<SiteContent["hero"]["rating"]> }) {
  const value = Math.max(0, Math.min(5, rating.value));
  const percent = (value / 5) * 100;
  const count = new Intl.NumberFormat().format(rating.count);
  const source = rating.source ?? "Google";

  return (
    <Reveal
      className="mt-7 inline-flex items-center gap-5 rounded-2xl border border-[var(--color-line)] bg-white/70 px-5 py-3.5 backdrop-blur-sm"
      style={{ "--star-fill": `${percent}%` } as React.CSSProperties}
    >
      <div className="flex items-baseline gap-1">
        <CountUp value={value} className="font-serif text-4xl leading-none" />
        <span className="text-xs text-[oklch(0.5_0.01_250)]">/ 5</span>
      </div>
      <div>
        <div
          className="relative inline-block text-base leading-none tracking-[0.1em]"
          aria-label={`Rated ${value.toFixed(1)} out of 5`}
          role="img"
        >
          <span className="text-[var(--color-line)]">★★★★★</span>
          <span className="star-fill absolute inset-y-0 left-0 overflow-hidden text-[oklch(0.78_0.16_80)]">
            ★★★★★
          </span>
        </div>
        <p className="mt-1.5 text-xs text-[oklch(0.5_0.01_250)]">
          {count} reviews on {source}
        </p>
      </div>
    </Reveal>
  );
}

export function Hero({
  brand,
  hero,
  hasGallery,
  language,
}: {
  brand: SiteContent["brand"];
  hero: SiteContent["hero"];
  hasGallery: boolean;
  language?: Language;
}) {
  const hasImage = Boolean(hero.image?.url);
  const t = getStrings(language);

  const text = (
    <div>
      <Reveal>
        <div className="text-sm font-medium tracking-wide text-[oklch(0.4_0.01_250)] mb-6">
          {brand.name}
          {brand.tagline ? (
            <span className="opacity-60"> · {brand.tagline}</span>
          ) : null}
        </div>
      </Reveal>
      {hero.eyebrow && (
        <Reveal delay={60}>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--color-ember)] mb-4">
            {hero.eyebrow}
          </p>
        </Reveal>
      )}
      <Reveal delay={120}>
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif leading-[1.05] max-w-2xl">
          {hero.headline}
        </h1>
      </Reveal>
      <Reveal delay={200}>
        <p className="mt-5 text-lg text-[oklch(0.35_0.01_250)] max-w-2xl">
          {hero.subheadline}
        </p>
      </Reveal>
      {(hero.primary_cta || hero.order_cta || hero.secondary_cta) && (
        <Reveal delay={280}>
          <div className="mt-8 flex flex-wrap gap-3">
            {hero.primary_cta && <Cta cta={hero.primary_cta} />}
            {hero.order_cta && <Cta cta={hero.order_cta} variant="ghost" />}
            {hero.secondary_cta && (
              <Cta cta={hero.secondary_cta} variant="ghost" />
            )}
          </div>
        </Reveal>
      )}
      {hero.rating && <RatingBlock rating={hero.rating} />}
    </div>
  );

  if (!hasImage) {
    return (
      <header className="site-mesh relative overflow-hidden border-b border-[var(--color-line)]/40">
        <div className="grain-overlay" />
        <div className="relative mx-auto max-w-6xl px-5 sm:px-8 py-16 sm:py-24">
          {text}
        </div>
      </header>
    );
  }

  return (
    <header className="site-mesh relative overflow-hidden border-b border-[var(--color-line)]/40">
      <div className="grain-overlay" />
      <div className="relative mx-auto max-w-6xl px-5 sm:px-8 py-12 sm:py-16">
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 lg:items-center">
          {/* Image first in DOM so it appears above the text on mobile.
              On desktop, lg:order-2 pushes it to the right column. */}
          <div className="lg:order-2">
            <Reveal>
              <div className="relative w-full aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[460px] rounded-3xl overflow-hidden bg-[var(--color-line)] shadow-[0_24px_60px_-20px_oklch(0.22_0.04_265/0.35)] ring-1 ring-black/5">
                {cinemagraphEnabled() && hero.video?.url ? (
                  <HeroVideo
                    src={hero.video.url}
                    poster={hero.video.poster_url ?? hero.image!.url}
                    alt={hero.image!.alt ?? brand.name}
                  />
                ) : (
                  <img
                    src={hero.image!.url}
                    alt={hero.image!.alt ?? brand.name}
                    className="kenburns absolute inset-0 h-full w-full object-cover"
                  />
                )}
                <div className="hero-scrim" />
              </div>
            </Reveal>
            {hasGallery && (
              <div className="mt-4 text-center lg:text-left">
                <a
                  href="#gallery"
                  className="text-sm underline decoration-[var(--color-line)] underline-offset-4 hover:decoration-[var(--color-ink)] text-[oklch(0.45_0.01_250)]"
                >
                  ↓ {t.hero.seeMorePhotos}
                </a>
              </div>
            )}
          </div>
          <div className="lg:order-1">{text}</div>
        </div>
      </div>
    </header>
  );
}
