"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X, Loader2, AlertTriangle } from "lucide-react";
import { PillBadge } from "@/components/ui/PillBadge";
import {
  PAID_PLANS_DISCONTINUED,
  DISCONTINUED_NOTICE,
  type Tier,
} from "@/lib/billing";

type Plan = "monthly" | "yearly";
type PaidTier = "pro" | "agency";

interface PaidTierDef {
  id: PaidTier;
  name: string;
  pitch: string;
  /** Current (discounted) monthly price. */
  monthly: number;
  /** Current (discounted) yearly price. */
  yearly: number;
  /** Original ("full") monthly price, shown struck through. */
  originalMonthly: number;
  /** Original ("full") yearly price, shown struck through. */
  originalYearly: number;
  features: string[];
  recommended?: boolean;
}

// Launch pricing — 50% off everything. Original prices kept on each tier
// so we can render the strikethrough credibly and roll discount off later
// by setting originalMonthly = monthly and originalYearly = yearly (or
// removing the discount surface entirely).
const TIERS: PaidTierDef[] = [
  {
    id: "pro",
    name: "Pro",
    pitch: "For owners shipping a single site they're proud of.",
    monthly: 9,
    yearly: 90,
    originalMonthly: 19,
    originalYearly: 190,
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
    monthly: 39,
    yearly: 390,
    originalMonthly: 79,
    originalYearly: 790,
    features: [
      "Up to 50 sites",
      "Everything in Pro",
      "5 custom domains included",
      "Higher build limits",
      "Priority support",
    ],
  },
];

/** True if a tier is currently showing a launch-period discount. */
function isDiscounted(t: PaidTierDef): boolean {
  return t.originalMonthly > t.monthly || t.originalYearly > t.yearly;
}

const FREE_FEATURES = [
  "1 site",
  "One-click generation from Google reviews",
  "Hero, gallery, atmosphere, FAQ sections",
  "Photos and ratings auto-imported from Google",
  "Publish to maponim.com/s/your-slug",
];

interface PreviewData {
  amount_due_cents: number;
  currency: string;
  next_billing_at: string | null;
  new_tier: PaidTier;
  new_plan: Plan;
}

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
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const [confirming, setConfirming] = useState(false);

  async function startUpgrade(tier: PaidTier) {
    if (!signedIn) {
      router.push("/login");
      return;
    }
    setLoading(tier);
    setError(null);

    try {
      // Ask the server for a proration preview first. If the user has no
      // active sub (or no Stripe customer), skip straight to checkout.
      const res = await fetch("/api/stripe/preview-upgrade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, tier }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = (await res.json()) as
        | { kind: "new_customer" }
        | { kind: "same_plan" }
        | ({ kind: "upgrade" } & PreviewData);

      if (data.kind === "new_customer") {
        await checkout(tier);
        return;
      }
      if (data.kind === "same_plan") {
        setError("You're already on this plan.");
        setLoading(null);
        return;
      }
      // Show the modal — user has to confirm the prorated charge.
      setPreview(data);
      setLoading(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not preview upgrade");
      setLoading(null);
    }
  }

  async function checkout(tier: PaidTier) {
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

  async function confirmUpgrade() {
    if (!preview) return;
    setConfirming(true);
    setError(null);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: preview.new_plan, tier: preview.new_tier }),
      });
      if (!res.ok) throw new Error(await res.text());
      const { url } = (await res.json()) as { url: string };
      window.location.href = url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upgrade failed");
      setConfirming(false);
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

  // Any paid tier in launch-discount mode → show the banner (never while
  // paid plans are discontinued — we don't advertise what can't be bought).
  const showLaunchBanner = !PAID_PLANS_DISCONTINUED && TIERS.some(isDiscounted);

  return (
    <div className="max-w-5xl mx-auto">
      {PAID_PLANS_DISCONTINUED && (
        <div
          role="status"
          className="mb-8 flex items-start gap-3 rounded-2xl border border-[oklch(0.80_0.10_60)] bg-[oklch(0.97_0.03_80)] px-5 py-4 text-sm text-[oklch(0.35_0.08_60)]"
        >
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <p>
            <strong className="font-medium">Project discontinued.</strong>{" "}
            {DISCONTINUED_NOTICE} The Pro and Agency plans are shown below for
            reference only and can no longer be activated.
          </p>
        </div>
      )}
      {showLaunchBanner && (
        <div className="flex justify-center mb-6">
          <div
            className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm text-white shadow-[0_6px_16px_oklch(0.55_0.20_290/0.25)]"
            style={{ background: "var(--gradient-brand)" }}
          >
            <span aria-hidden>🎉</span>
            <span className="font-medium">
              Launch pricing — 50% off everything for early customers
            </span>
          </div>
        </div>
      )}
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
            onUpgrade={() => startUpgrade(t.id)}
            onManage={manage}
            managing={loading === "manage"}
          />
        ))}
      </div>

      {error && (
        <p className="mt-6 text-sm text-red-700 text-center">{error}</p>
      )}

      {preview && (
        <UpgradeConfirmModal
          preview={preview}
          confirming={confirming}
          onCancel={() => setPreview(null)}
          onConfirm={confirmUpgrade}
        />
      )}
    </div>
  );
}

function formatCurrency(cents: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(cents / 100);
}

function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(iso));
}

function tierDef(tier: PaidTier): PaidTierDef {
  const t = TIERS.find((x) => x.id === tier);
  if (!t) throw new Error("unknown tier");
  return t;
}

function UpgradeConfirmModal({
  preview,
  confirming,
  onCancel,
  onConfirm,
}: {
  preview: PreviewData;
  confirming: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const tier = tierDef(preview.new_tier);
  const newRate = preview.new_plan === "monthly" ? tier.monthly : tier.yearly;
  const cadence = preview.new_plan === "monthly" ? "month" : "year";
  const nextBilling = formatDate(preview.next_billing_at);
  const amountToday = formatCurrency(preview.amount_due_cents, preview.currency);
  const goingFree = preview.amount_due_cents <= 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close"
        onClick={onCancel}
        disabled={confirming}
        className="absolute inset-0 bg-[oklch(0.20_0.04_265/0.45)] backdrop-blur-sm cursor-default disabled:cursor-wait"
      />

      {/* Card */}
      <div className="relative card max-w-md w-full !p-7">
        <button
          type="button"
          onClick={onCancel}
          disabled={confirming}
          aria-label="Close dialog"
          className="absolute top-4 right-4 inline-flex h-8 w-8 items-center justify-center rounded-full text-[oklch(0.50_0.02_265)] hover:bg-[oklch(0.96_0.012_280)] disabled:opacity-50"
        >
          <X size={16} />
        </button>

        <h2 id="upgrade-title" className="font-serif text-2xl mb-2">
          Upgrade to {tier.name}
        </h2>
        <p className="text-sm text-[oklch(0.50_0.02_265)] mb-6">
          {goingFree
            ? "Your subscription will be updated immediately. No charge today."
            : "Your subscription will switch immediately and your card on file will be charged the prorated difference."}
        </p>

        {/* Today's charge */}
        <div className="rounded-2xl border border-[var(--color-line)] p-5 mb-4 bg-[oklch(0.98_0.012_280)]">
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-[oklch(0.45_0.02_265)]">
              Due today
            </span>
            <span className="font-serif text-3xl">{amountToday}</span>
          </div>
          <p className="mt-1 text-xs text-[oklch(0.50_0.02_265)]">
            Prorated for the time left in your current billing period.
          </p>
        </div>

        {/* Then... */}
        <div className="rounded-2xl border border-[var(--color-line)] p-5 mb-6">
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-[oklch(0.45_0.02_265)]">
              Then
            </span>
            <span className="font-medium">
              ${newRate} / {cadence}
            </span>
          </div>
          {nextBilling && (
            <p className="mt-1 text-xs text-[oklch(0.50_0.02_265)]">
              Starting {nextBilling}. Cancel anytime.
            </p>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={confirming}
            className="btn btn-ghost flex-1"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={confirming}
            className="btn btn-gradient flex-1"
          >
            {confirming ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Charging…
              </>
            ) : goingFree ? (
              `Confirm upgrade`
            ) : (
              `Confirm and pay ${amountToday}`
            )}
          </button>
        </div>
      </div>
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
  const originalPrice = isYearly ? def.originalYearly : def.originalMonthly;
  const discounted = originalPrice > price;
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
        {PAID_PLANS_DISCONTINUED ? (
          <div className="absolute -top-7 left-0">
            <PillBadge tone="ink" uppercase>
              No longer available
            </PillBadge>
          </div>
        ) : (
          <>
            {discounted && (
              <div className="absolute -top-7 left-0">
                <PillBadge tone="rose" uppercase>
                  50% off
                </PillBadge>
              </div>
            )}
            {def.recommended && (
              <div className="absolute -top-7 right-0">
                <PillBadge tone="violet" uppercase>
                  Recommended
                </PillBadge>
              </div>
            )}
          </>
        )}
        <h2 className="text-2xl font-serif">{def.name}</h2>
        <p className="text-sm text-[oklch(0.50_0.02_265)] mb-4">{def.pitch}</p>
        <p className="font-serif flex items-baseline gap-2">
          {discounted && (
            <span className="text-2xl text-[oklch(0.55_0.02_265)] line-through decoration-2">
              ${originalPrice}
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
        {PAID_PLANS_DISCONTINUED ? (
          <>
            <button
              disabled
              aria-disabled="true"
              className="btn btn-outline w-full opacity-60 cursor-not-allowed"
            >
              Not available
            </button>
            <p className="mt-3 text-xs text-[oklch(0.45_0.02_265)]">
              {DISCONTINUED_NOTICE}
            </p>
          </>
        ) : isCurrent ? (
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
