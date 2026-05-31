import type { SiteContent } from "@/lib/ai/schemas";
import { Cta } from "../Section";
import { getStrings, type Language } from "@/lib/i18n";

function RatingBlock({ rating }: { rating: NonNullable<SiteContent["hero"]["rating"]> }) {
  const value = Math.max(0, Math.min(5, rating.value));
  const percent = (value / 5) * 100;
  const count = new Intl.NumberFormat().format(rating.count);
  const source = rating.source ?? "Google";

  return (
    <div className="mt-7 inline-flex items-center gap-5 rounded-2xl border border-[var(--color-line)] bg-white/60 px-5 py-3.5">
      <div className="flex items-baseline gap-1">
        <span className="font-serif text-4xl leading-none">
          {value.toFixed(1)}
        </span>
        <span className="text-xs text-[oklch(0.5_0.01_250)]">/ 5</span>
      </div>
      <div>
        <div
          className="relative inline-block text-base leading-none tracking-[0.1em]"
          aria-label={`Rated ${value.toFixed(1)} out of 5`}
          role="img"
        >
          <span className="text-[var(--color-line)]">★★★★★</span>
          <span
            className="absolute inset-y-0 left-0 overflow-hidden text-[oklch(0.78_0.16_80)]"
            style={{ width: `${percent}%` }}
          >
            ★★★★★
          </span>
        </div>
        <p className="mt-1.5 text-xs text-[oklch(0.5_0.01_250)]">
          {count} reviews on {source}
        </p>
      </div>
    </div>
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
      <div className="text-sm font-medium tracking-wide text-[oklch(0.4_0.01_250)] mb-6">
        {brand.name}
        {brand.tagline ? (
          <span className="opacity-60"> · {brand.tagline}</span>
        ) : null}
      </div>
      {hero.eyebrow && (
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--color-ember)] mb-4">
          {hero.eyebrow}
        </p>
      )}
      <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif leading-[1.05] max-w-2xl">
        {hero.headline}
      </h1>
      <p className="mt-5 text-lg text-[oklch(0.35_0.01_250)] max-w-2xl">
        {hero.subheadline}
      </p>
      {(hero.primary_cta || hero.order_cta || hero.secondary_cta) && (
        <div className="mt-8 flex flex-wrap gap-3">
          {hero.primary_cta && <Cta cta={hero.primary_cta} />}
          {hero.order_cta && <Cta cta={hero.order_cta} variant="ghost" />}
          {hero.secondary_cta && (
            <Cta cta={hero.secondary_cta} variant="ghost" />
          )}
        </div>
      )}
      {hero.rating && <RatingBlock rating={hero.rating} />}
    </div>
  );

  if (!hasImage) {
    return (
      <header className="border-b border-[var(--color-line)]/40">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-16 sm:py-24">
          {text}
        </div>
      </header>
    );
  }

  return (
    <header className="border-b border-[var(--color-line)]/40">
      <div className="mx-auto max-w-6xl px-5 sm:px-8 py-12 sm:py-16">
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 lg:items-center">
          {/* Image first in DOM so it appears above the text on mobile.
              On desktop, lg:order-2 pushes it to the right column. */}
          <div className="lg:order-2">
            <div className="relative w-full aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[460px] rounded-2xl overflow-hidden bg-[var(--color-line)]">
              <img
                src={hero.image!.url}
                alt={hero.image!.alt ?? brand.name}
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>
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
