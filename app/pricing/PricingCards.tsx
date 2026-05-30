"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { PillBadge } from "@/components/ui/PillBadge";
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
  "Custom domain",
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
  const yearlyIfMonthly = MONTHLY_USD * 12;
  const savings = yearlyIfMonthly - YEARLY_USD;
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
        <p className="font-serif text-4xl">$0</p>
        <p className="text-sm text-[oklch(0.50_0.02_265)] mb-6">Forever</p>
        <ul className="space-y-3 mb-6 flex-1">
          {FREE_FEATURES.map((f) => (
            <li key={f} className="flex gap-2.5 text-sm">
              <CheckDot />
              <span>{f}</span>
            </li>
          ))}
        </ul>
        <button
          disabled
          className="btn btn-outline w-full opacity-60 cursor-not-allowed"
        >
          {isFree ? "Your current plan" : "Free plan"}
        </button>
      </div>

      {/* Pro */}
      <div
        className="card flex flex-col relative !p-7"
        style={{
          background: "white",
          boxShadow:
            "0 1px 2px oklch(0.20 0.04 265 / 0.04), 0 16px 48px oklch(0.55 0.20 290 / 0.18)",
        }}
      >
        <div
          aria-hidden
          className="absolute inset-0 rounded-[1.25rem] pointer-events-none"
          style={{
            padding: 1.5,
            background: "var(--gradient-brand)",
            WebkitMask:
              "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
            WebkitMaskComposite: "xor",
            maskComposite: "exclude",
          }}
        />
        <div className="relative">
          <div className="absolute -top-3.5 right-0">
            <PillBadge tone="violet" uppercase>
              Recommended
            </PillBadge>
          </div>
          <div className="flex items-baseline justify-between mb-1">
            <h2 className="text-2xl font-serif">Pro</h2>
            <div className="inline-flex gap-0.5 rounded-full border border-[var(--color-line)] p-0.5 text-xs bg-white">
              <button
                onClick={() => setPlan("monthly")}
                className={
                  plan === "monthly"
                    ? "rounded-full bg-[var(--color-ink)] text-[var(--color-cream)] px-3 py-1"
                    : "rounded-full px-3 py-1 text-[oklch(0.50_0.02_265)]"
                }
              >
                Monthly
              </button>
              <button
                onClick={() => setPlan("yearly")}
                className={
                  plan === "yearly"
                    ? "rounded-full bg-[var(--color-ink)] text-[var(--color-cream)] px-3 py-1"
                    : "rounded-full px-3 py-1 text-[oklch(0.50_0.02_265)]"
                }
              >
                Yearly
              </button>
            </div>
          </div>
          <p className="font-serif flex items-baseline gap-2">
            {isYearly && (
              <span className="text-2xl text-[oklch(0.55_0.02_265)] line-through decoration-2">
                ${yearlyIfMonthly}
              </span>
            )}
            <span className="text-4xl">
              ${isYearly ? YEARLY_USD : MONTHLY_USD}
            </span>
            <span className="text-base text-[oklch(0.50_0.02_265)] font-sans">
              {cadence}
            </span>
          </p>
          <p className="text-sm text-[oklch(0.50_0.02_265)] mb-6">{subtext}</p>
          <ul className="space-y-3 mb-6">
            {PRO_FEATURES.map((f) => (
              <li key={f} className="flex gap-2.5 text-sm">
                <CheckDot tone="teal" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
          {error && <p className="text-sm text-red-700 mb-2">{error}</p>}
          {isFree ? (
            <button
              onClick={upgrade}
              disabled={loading}
              className="btn btn-gradient w-full"
            >
              {loading
                ? "Redirecting…"
                : signedIn
                  ? "Upgrade to Pro"
                  : "Sign in to upgrade"}
            </button>
          ) : (
            <button
              onClick={manage}
              disabled={loading}
              className="btn btn-gradient w-full"
            >
              {loading ? "Loading…" : "Manage subscription"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function CheckDot({ tone = "mint" }: { tone?: "mint" | "teal" }) {
  const bg = tone === "teal" ? "var(--tint-teal)" : "var(--tint-mint)";
  const fg =
    tone === "teal" ? "var(--color-ember)" : "oklch(0.40 0.10 165)";
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 mt-0.5 h-5 w-5 items-center justify-center rounded-full"
      style={{ background: bg, color: fg }}
    >
      <Check size={12} strokeWidth={3} />
    </span>
  );
}
