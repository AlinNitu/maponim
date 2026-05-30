// Static "device frame" mockup shown on the landing page hero.
// Pure markup, not a real Site render — easier to keep visually pristine
// regardless of what schema changes we make to SiteContent.

import Image from "next/image";
import { Star, TrendingUp, MapPin } from "lucide-react";
import coffeePhoto from "@/app/assets/landing-coffee.png";

export function LandingMockup() {
  return (
    <div className="relative">
      <div
        className="rounded-3xl bg-white shadow-[var(--shadow-card-lg)] border border-[oklch(0.95_0.015_270)] overflow-hidden"
        style={{
          transform: "perspective(1500px) rotateY(-14deg) rotateX(8deg)",
          transformOrigin: "center",
        }}
      >
        {/* Browser chrome */}
        <div className="flex items-center gap-1.5 px-4 py-3 border-b border-[var(--color-line)] bg-[oklch(0.98_0.01_270)]">
          <span className="h-2.5 w-2.5 rounded-full bg-[oklch(0.85_0.02_25)]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[oklch(0.85_0.05_80)]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[oklch(0.85_0.05_150)]" />
        </div>

        {/* Mock site body */}
        <div className="p-5 sm:p-6">
          {/* Top: text left, image right */}
          <div className="grid grid-cols-[1.1fr_1fr] gap-4 items-start">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="font-serif text-lg">Bella Café</div>
              </div>
              <p className="text-xs text-[oklch(0.55_0.02_265)]">
                Café · Brunch · Specialty Coffee
              </p>
              <p className="mt-1 font-serif text-[15px] leading-snug text-[var(--color-ink)]">
                A cozy place with great coffee, good vibes and even better
                people.
              </p>

              <div className="mt-3 flex items-center gap-2">
                <span className="font-medium text-sm">4.8</span>
                <Stars value={4.8} />
                <span className="text-xs text-[oklch(0.50_0.02_265)]">
                  (128 reviews)
                </span>
              </div>

              <div className="mt-3 flex items-center gap-1.5 flex-wrap">
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-white text-[11px] font-medium"
                  style={{ background: "var(--color-ink)" }}
                >
                  <MapPin size={11} />
                  View on Google Maps
                </span>
                <span className="inline-flex items-center px-2.5 py-1.5 rounded-full text-[11px] border border-[var(--color-line)]">
                  See our reviews
                </span>
              </div>
            </div>

            <div className="relative aspect-square rounded-2xl overflow-hidden">
              <Image
                src={coffeePhoto}
                alt=""
                fill
                sizes="(min-width: 1024px) 280px, 40vw"
                className="object-cover"
                priority
              />
            </div>
          </div>

          {/* Mini nav strip just under the hero block */}
          <div className="mt-4 hidden sm:flex items-center justify-end gap-3 text-[10px] text-[oklch(0.50_0.02_265)] border-t border-[var(--color-line)] pt-3">
            <span className="text-[var(--color-ember)] font-medium">Home</span>
            <span>Menu</span>
            <span>Gallery</span>
            <span>Contact</span>
          </div>

          {/* Reviews row */}
          <div className="mt-4">
            <div className="text-sm font-medium mb-2.5">What people love</div>
            <div className="grid grid-cols-3 gap-2">
              {REVIEWS.map((r) => (
                <div
                  key={r.author}
                  className="rounded-xl border border-[var(--color-line)] p-2.5 text-[10px] leading-snug bg-white"
                >
                  <div className="text-[var(--color-ember)] font-serif text-base leading-none mb-1">
                    "
                  </div>
                  <p className="text-[oklch(0.30_0.02_265)]">{r.text}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-[oklch(0.50_0.02_265)]">
                      {r.author}
                    </span>
                    <GoogleG />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Floating stats card — sits outside the tilted card so it stays level */}
      <div className="absolute -bottom-4 -right-2 sm:-right-6 rounded-2xl bg-white shadow-[var(--shadow-card-lg)] border border-[oklch(0.95_0.015_270)] p-4 w-44 z-10">
        <div className="text-xs text-[oklch(0.50_0.02_265)]">New reviews</div>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="font-serif text-2xl">128</span>
          <span className="text-xs text-[oklch(0.45_0.10_165)] font-medium inline-flex items-center gap-0.5">
            <TrendingUp size={12} />
            +24%
          </span>
        </div>
        <Sparkline />
      </div>
    </div>
  );
}

const REVIEWS = [
  { author: "Sarah J.", text: "Amazing coffee and the staff is so friendly!" },
  { author: "Michael T.", text: "The best brunch in town, hands down." },
  { author: "Jessica L.", text: "Cozy atmosphere and delicious every time." },
];

function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {[0, 1, 2, 3, 4].map((i) => {
        const filled = i + 1 <= Math.round(value);
        return (
          <Star
            key={i}
            size={11}
            className={
              filled
                ? "fill-[oklch(0.80_0.16_80)] text-[oklch(0.80_0.16_80)]"
                : "text-[oklch(0.85_0.02_270)]"
            }
          />
        );
      })}
    </span>
  );
}

function GoogleG() {
  return (
    <svg
      width="11"
      height="11"
      viewBox="0 0 18 18"
      aria-hidden
      className="shrink-0"
    >
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.91c1.7-1.57 2.69-3.87 2.69-6.62z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.47-.81 5.96-2.18l-2.91-2.26c-.81.54-1.84.86-3.05.86-2.34 0-4.33-1.58-5.04-3.71H.96v2.33A9 9 0 0 0 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.96 10.71a5.4 5.4 0 0 1 0-3.42V4.96H.96a9 9 0 0 0 0 8.08l3-2.33z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.32 0 2.51.46 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.96l3 2.33A5.36 5.36 0 0 1 9 3.58z"
      />
    </svg>
  );
}

function Sparkline() {
  return (
    <svg
      viewBox="0 0 120 32"
      className="mt-2 w-full"
      aria-hidden
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="spark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="oklch(0.55 0.13 200)" stopOpacity="0.3" />
          <stop offset="100%" stopColor="oklch(0.55 0.13 200)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M0 26 L15 22 L30 24 L45 18 L60 20 L75 12 L90 14 L105 8 L120 6 L120 32 L0 32 Z"
        fill="url(#spark)"
      />
      <path
        d="M0 26 L15 22 L30 24 L45 18 L60 20 L75 12 L90 14 L105 8 L120 6"
        fill="none"
        stroke="oklch(0.55 0.13 200)"
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
