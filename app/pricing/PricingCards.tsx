"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Tier } from "@/lib/billing";

const FREE_FEATURES = [
  "One-click site generation from Google reviews",
  "Hero, gallery, atmosphere, FAQ sections",
  "Photos and ratings auto-imported from Google",
  "Publish to maponim.com/s/your-slug",
];

const PRO_FEATURES = [
  "Everything in Free",
  "No Maponim watermark",
  "Custom domain (coming soon)",
  "Export your site as static HTML (coming soon)",
  "Priority support",
];

export function PricingCards({
  signedIn,
  currentTier,
}: {
  signedIn: boolean;
  currentTier: Tier;
}) {
  const router = useRouter();
  const [plan, setPlan] = useState<"monthly" | "yearly">("yearly");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upgrade() {
    if (!signedIn) {
      router.push("/login");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      if (!res.ok) throw new Error(await res.text());
      const { url } = (await res.json()) as { url: string };
      window.location.href = url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upgrade failed");
      setLoading(false);
    }
  }

  async function manage() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      if (!res.ok) throw new Error(await res.text());
      const { url } = (await res.json()) as { url: string };
      window.location.href = url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open portal");
      setLoading(false);
    }
  }

  const MONTHLY_USD = 19;
  const YEARLY_USD = 190;
  const yearlyIfMonthly = MONTHLY_USD * 12; // 228
  const savings = yearlyIfMonthly - YEARLY_USD; // 38
  const isYearly = plan === "yearly";
  const cadence = isYearly ? "/ year" : "/ month";
  const subtext = isYearly
    ? `Save $${savings} — two months free`
    : "Billed monthly";

  const isFree = currentTier === "free";

  return (
    <div className="grid sm:grid-cols-2 gap-6 max-w-4xl mx-auto">
      {/* Free */}
      <div className="card flex flex-col">
        <h2 className="text-2xl font-serif mb-1">Free</h2>
        <p className="text-4xl font-serif">$0</p>
        <p className="text-sm text-[oklch(0.5_0.01_250)] mb-6">Forever</p>
        <ul className="space-y-2 mb-6 flex-1">
          {FREE_FEATURES.map((f) => (
            <li key={f} className="flex gap-2 text-sm">
              <Check />
              <span>{f}</span>
            </li>
          ))}
        </ul>
        <button
          disabled
          className="btn btn-ghost w-full opacity-60 cursor-not-allowed"
        >
          {isFree ? "Your current plan" : "Free plan"}
        </button>
      </div>

      {/* Pro */}
      <div className="card flex flex-col border-2 border-[var(--color-ink)] relative">
        <div className="absolute -top-3 right-5 rounded-full bg-[var(--color-ember)] text-white text-xs uppercase tracking-wide px-2 py-1">
          Recommended
        </div>
        <div className="flex items-baseline justify-between mb-1">
          <h2 className="text-2xl font-serif">Pro</h2>
          <div className="inline-flex gap-1 rounded-full border border-[var(--color-line)] p-0.5 text-xs">
            <button
              onClick={() => setPlan("monthly")}
              className={
                plan === "monthly"
                  ? "rounded-full bg-[var(--color-ink)] text-[var(--color-cream)] px-3 py-1"
                  : "rounded-full px-3 py-1 text-[oklch(0.45_0.01_250)] hover:bg-[oklch(0.95_0.005_240)]"
              }
            >
              Monthly
            </button>
            <button
              onClick={() => setPlan("yearly")}
              className={
                plan === "yearly"
                  ? "rounded-full bg-[var(--color-ink)] text-[var(--color-cream)] px-3 py-1"
                  : "rounded-full px-3 py-1 text-[oklch(0.45_0.01_250)] hover:bg-[oklch(0.95_0.005_240)]"
              }
            >
              Yearly
            </button>
          </div>
        </div>
        <p className="font-serif flex items-baseline gap-2">
          {isYearly && (
            <span className="text-2xl text-[oklch(0.55_0.01_250)] line-through decoration-2">
              ${yearlyIfMonthly}
            </span>
          )}
          <span className="text-4xl">${isYearly ? YEARLY_USD : MONTHLY_USD}</span>
          <span className="text-base text-[oklch(0.5_0.01_250)]">
            {cadence}
          </span>
        </p>
        <p className="text-sm text-[oklch(0.5_0.01_250)] mb-6">{subtext}</p>
        <ul className="space-y-2 mb-6 flex-1">
          {PRO_FEATURES.map((f) => (
            <li key={f} className="flex gap-2 text-sm">
              <Check />
              <span>{f}</span>
            </li>
          ))}
        </ul>
        {error && <p className="text-sm text-red-700 mb-2">{error}</p>}
        {isFree ? (
          <button
            onClick={upgrade}
            disabled={loading}
            className="btn btn-primary w-full"
          >
            {loading
              ? "Redirecting…"
              : signedIn
              ? `Upgrade to Pro`
              : `Sign in to upgrade`}
          </button>
        ) : (
          <button
            onClick={manage}
            disabled={loading}
            className="btn btn-primary w-full"
          >
            {loading ? "Loading…" : "Manage subscription"}
          </button>
        )}
      </div>
    </div>
  );
}

function Check() {
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 mt-0.5 h-4 w-4 items-center justify-center rounded-full bg-[var(--color-sage)]/15 text-[oklch(0.35_0.05_165)]"
    >
      ✓
    </span>
  );
}
