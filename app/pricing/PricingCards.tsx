"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { PillBadge } from "@/components/ui/PillBadge";
import type { Tier } from "@/lib/billing";

type Plan = "monthly" | "yearly";
type PaidTier = "pro" | "agency";

interface PaidTierDef {
  id: PaidTier;
  name: string;
  pitch: string;
  monthly: number;
  yearly: number;
  features: string[];
  recommended?: boolean;
}

const TIERS: PaidTierDef[] = [
  {
    id: "pro",
    name: "Pro",
    pitch: "For owners shipping a single site they're proud of.",
    monthly: 19,
    yearly: 190,
    features: [
      "Up to 10 sites",
      "No Maponim watermark",
      "1 custom domain included",
      "Export your site as static HTML (coming soon)",
      "Priority support",
    ],
    recommended: true,
  },
  {
    id: "agency",
    name: "Agency",
    pitch: "For freelancers and resellers shipping many sites.",
    monthly: 79,
    yearly: 790,
    features: [
      "Up to 50 sites",
      "Everything in Pro",
      "5 custom domains included",
      "Higher build limits",
      "Priority support",
    ],
  },
];

const FREE_FEATURES = [
  "1 site",
  "One-click generation from Google reviews",
  "Hero, gallery, atmosphere, FAQ sections",
  "Photos and ratings auto-imported from Google",
  "Publish to maponim.com/s/your-slug",
];

export function PricingCards({
  signedIn,
  currentTier,
}: {
  signedIn: boolean;
  currentTier: Tier;
}) {
  const router = useRouter();
  const [plan, setPlan] = useState<Plan>("yearly");
  const [loading, setLoading] = useState<PaidTier | "manage" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function upgrade(tier: PaidTier) {
    if (!signedIn) {
      router.push("/login");
      return;
    }
    setLoading(tier);
    setError(null);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, tier }),
      });
      if (!res.ok) throw new Error(await res.text());
      const { url } = (await res.json()) as { url: string };
      window.location.href = url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upgrade failed");
      setLoading(null);
    }
  }

  async function manage() {
    setLoading("manage");
    setError(null);
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      if (!res.ok) throw new Error(await res.text());
      const { url } = (await res.json()) as { url: string };
      window.location.href = url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open portal");
      setLoading(null);
    }
  }

  return (
    <div className="max-w-5xl mx-auto">
      {/* Shared monthly/yearly toggle */}
      <div className="flex justify-center mb-8">
        <div className="inline-flex gap-0.5 rounded-full border border-[var(--color-line)] p-0.5 text-sm bg-white">
          <button
            onClick={() => setPlan("monthly")}
            className={
              plan === "monthly"
                ? "rounded-full bg-[var(--color-ink)] text-[var(--color-cream)] px-4 py-1.5"
                : "rounded-full px-4 py-1.5 text-[oklch(0.50_0.02_265)]"
            }
          >
            Monthly
          </button>
          <button
            onClick={() => setPlan("yearly")}
            className={
              plan === "yearly"
                ? "rounded-full bg-[var(--color-ink)] text-[var(--color-cream)] px-4 py-1.5"
                : "rounded-full px-4 py-1.5 text-[oklch(0.50_0.02_265)]"
            }
          >
            Yearly
            <span className="ml-1.5 text-[10px] uppercase tracking-wider text-[var(--color-ember)]">
              Save 2 mo
            </span>
          </button>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Free */}
        <FreeCard isCurrent={currentTier === "free"} />

        {TIERS.map((t) => (
          <PaidCard
            key={t.id}
            def={t}
            plan={plan}
            currentTier={currentTier}
            signedIn={signedIn}
            loading={loading === t.id}
            disabled={loading !== null}
            onUpgrade={() => upgrade(t.id)}
            onManage={manage}
            managing={loading === "manage"}
          />
        ))}
      </div>

      {error && (
        <p className="mt-6 text-sm text-red-700 text-center">{error}</p>
      )}
    </div>
  );
}

function FreeCard({ isCurrent }: { isCurrent: boolean }) {
  return (
    <div className="card flex flex-col">
      <h2 className="text-2xl font-serif mb-1">Free</h2>
      <p className="text-sm text-[oklch(0.50_0.02_265)] mb-4">
        Try it out, no card needed.
      </p>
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
        {isCurrent ? "Your current plan" : "Free plan"}
      </button>
    </div>
  );
}

function PaidCard({
  def,
  plan,
  currentTier,
  signedIn,
  loading,
  disabled,
  onUpgrade,
  onManage,
  managing,
}: {
  def: PaidTierDef;
  plan: Plan;
  currentTier: Tier;
  signedIn: boolean;
  loading: boolean;
  disabled: boolean;
  onUpgrade: () => void;
  onManage: () => void;
  managing: boolean;
}) {
  const isYearly = plan === "yearly";
  const price = isYearly ? def.yearly : def.monthly;
  const yearlyIfMonthly = def.monthly * 12;
  const cadence = isYearly ? "/ year" : "/ month";
  const subtext = isYearly
    ? `Save $${yearlyIfMonthly - def.yearly} — two months free`
    : "Billed monthly";

  const isCurrent = currentTier === def.id;
  const cardClass = "card flex flex-col relative";

  return (
    <div
      className={cardClass}
      style={
        def.recommended
          ? {
              background: "white",
              boxShadow:
                "0 1px 2px oklch(0.20 0.04 265 / 0.04), 0 16px 48px oklch(0.55 0.20 290 / 0.18)",
            }
          : undefined
      }
    >
      {def.recommended && (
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
      )}
      <div className="relative flex flex-col flex-1">
        {def.recommended && (
          <div className="absolute -top-3.5 right-0">
            <PillBadge tone="violet" uppercase>
              Recommended
            </PillBadge>
          </div>
        )}
        <h2 className="text-2xl font-serif">{def.name}</h2>
        <p className="text-sm text-[oklch(0.50_0.02_265)] mb-4">{def.pitch}</p>
        <p className="font-serif flex items-baseline gap-2">
          {isYearly && (
            <span className="text-2xl text-[oklch(0.55_0.02_265)] line-through decoration-2">
              ${yearlyIfMonthly}
            </span>
          )}
          <span className="text-4xl">${price}</span>
          <span className="text-base text-[oklch(0.50_0.02_265)] font-sans">
            {cadence}
          </span>
        </p>
        <p className="text-sm text-[oklch(0.50_0.02_265)] mb-6">{subtext}</p>
        <ul className="space-y-3 mb-6 flex-1">
          {def.features.map((f) => (
            <li key={f} className="flex gap-2.5 text-sm">
              <CheckDot tone={def.recommended ? "teal" : "mint"} />
              <span>{f}</span>
            </li>
          ))}
        </ul>
        {isCurrent ? (
          <button
            onClick={onManage}
            disabled={disabled}
            className="btn btn-gradient w-full"
          >
            {managing ? "Loading…" : "Manage subscription"}
          </button>
        ) : (
          <button
            onClick={onUpgrade}
            disabled={disabled}
            className={
              def.recommended ? "btn btn-gradient w-full" : "btn btn-outline w-full"
            }
          >
            {loading
              ? "Redirecting…"
              : signedIn
                ? `Upgrade to ${def.name}`
                : `Sign in to upgrade`}
          </button>
        )}
      </div>
    </div>
  );
}

function CheckDot({ tone = "mint" }: { tone?: "mint" | "teal" }) {
  const bg = tone === "teal" ? "var(--tint-teal)" : "var(--tint-mint)";
  const fg = tone === "teal" ? "var(--color-ember)" : "oklch(0.40 0.10 165)";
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
