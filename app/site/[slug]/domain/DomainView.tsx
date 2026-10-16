"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Eye,
  Globe,
  Lock,
  Sparkles,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { IconBadge } from "@/components/ui/IconBadge";
import { PillBadge } from "@/components/ui/PillBadge";
import { Container } from "@/components/ui/Container";
import { PageShell } from "@/components/ui/PageShell";
import type { DomainPriceQuote } from "@/lib/domains";
import {
  getTierConfig,
  PAID_PLANS_DISCONTINUED,
  DISCONTINUED_NOTICE,
  type Tier,
} from "@/lib/billing";
import { SearchStep } from "./SearchStep";
import { ContactStep, type ContactInfo } from "./ContactStep";

export interface ExistingDomain {
  id: string;
  host: string;
  status: "provisioning" | "active" | "error";
  expires_at: string | null;
}

interface DomainViewProps {
  siteId: string;
  slug: string;
  brandName: string;
  tier: Tier;
  domain: ExistingDomain | null;
  purchasedHost?: string;
  /** Count of the user's active+provisioning domains across all their sites. */
  accountDomainsUsed: number;
}

type Phase =
  | { kind: "search" }
  | { kind: "contact"; choice: DomainPriceQuote };

export function DomainView(props: DomainViewProps) {
  const {
    tier,
    domain,
    purchasedHost,
    siteId,
    slug,
    brandName,
    accountDomainsUsed,
  } = props;
  const [phase, setPhase] = useState<Phase>({ kind: "search" });
  const cfg = getTierConfig(tier);
  const atCap = accountDomainsUsed >= cfg.domains;

  return (
    <>
      <TopBar slug={slug} brandName={brandName} />
      <PageShell decorated className="bg-transparent">
        <main className="py-10">
          <Container className="!max-w-3xl">
            <div className="mb-8">
              <PillBadge tone="outline" icon={<Globe size={14} />} uppercase>
                Domain
              </PillBadge>
              <h1 className="mt-4 text-3xl sm:text-4xl font-serif">
                Connect a domain to {brandName}
              </h1>
              <p className="mt-2 text-[oklch(0.45_0.02_265)]">
                {PAID_PLANS_DISCONTINUED
                  ? "Custom domain registration has been discontinued."
                  : "Pick a custom domain and we'll set up DNS and HTTPS for you. Renews automatically every year — cancel anytime."}
              </p>
              {!PAID_PLANS_DISCONTINUED && cfg.domains > 0 && (
                <p className="mt-2 text-sm text-[oklch(0.50_0.02_265)]">
                  Using <strong>{accountDomainsUsed} of {cfg.domains}</strong>{" "}
                  custom domain{cfg.domains === 1 ? "" : "s"} on your{" "}
                  {cfg.label} plan.
                </p>
              )}
            </div>

            {domain && domain.status === "active" ? (
              <ManagementView domain={domain} />
            ) : purchasedHost && (!domain || domain.status === "provisioning") ? (
              <ProvisioningView host={purchasedHost} />
            ) : PAID_PLANS_DISCONTINUED ? (
              <DiscontinuedView slug={slug} />
            ) : cfg.domains === 0 ? (
              <LockedView />
            ) : domain && domain.status === "error" ? (
              <ErrorView domain={domain} onRetry={() => setPhase({ kind: "search" })} />
            ) : atCap ? (
              <AtCapView tier={tier} used={accountDomainsUsed} cap={cfg.domains} />
            ) : phase.kind === "search" ? (
              <SearchStep
                onPick={(choice) => setPhase({ kind: "contact", choice })}
              />
            ) : (
              <ContactStep
                siteId={siteId}
                choice={phase.choice}
                onBack={() => setPhase({ kind: "search" })}
              />
            )}
          </Container>
        </main>
      </PageShell>
    </>
  );
}

function TopBar({ slug, brandName }: { slug: string; brandName: string }) {
  return (
    <div className="border-b border-[var(--color-line)] bg-white/60 backdrop-blur sticky top-16 z-20">
      <div className="mx-auto max-w-5xl px-5 sm:px-8 h-14 flex items-center gap-4">
        <Link
          href={`/site/${slug}/preview`}
          className="inline-flex items-center gap-1.5 text-sm text-[oklch(0.45_0.02_265)] hover:text-[var(--color-ink)]"
        >
          <ArrowLeft size={16} />
          Back to preview
        </Link>
        <div className="hidden sm:flex flex-1 justify-center items-center gap-2 text-sm">
          <span className="text-[oklch(0.50_0.02_265)]">Domain for</span>
          <span className="font-medium truncate max-w-xs">{brandName}</span>
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <Link href={`/site/${slug}/preview`} className="btn btn-outline">
            <Eye size={16} />
            <span className="hidden sm:inline">Preview site</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

// ---------- At cap (paid user, already using all their domain slots) ----------

function AtCapView({
  tier,
  used,
  cap,
}: {
  tier: Tier;
  used: number;
  cap: number;
}) {
  const upgradeTier = tier === "pro" ? "agency" : null;
  const upgradeCfg = upgradeTier ? getTierConfig(upgradeTier) : null;
  return (
    <div className="card">
      <div className="flex items-start gap-3 mb-3">
        <IconBadge icon={<Lock size={18} />} tint="peach" size="md" />
        <div>
          <h2 className="text-lg font-medium">
            You've reached your domain limit
          </h2>
          <p className="text-sm text-[oklch(0.50_0.02_265)] mt-1">
            Your {getTierConfig(tier).label} plan includes {cap} custom domain
            {cap === 1 ? "" : "s"} and you're already using {used}. Disconnect
            an existing one from another site
            {upgradeCfg
              ? `, or upgrade to ${upgradeCfg.label} for ${upgradeCfg.domains} domains.`
              : "."}
          </p>
        </div>
      </div>
      {upgradeCfg && (
        <Link href="/pricing" className="btn btn-gradient">
          Upgrade to {upgradeCfg.label}
        </Link>
      )}
    </div>
  );
}

// ---------- Discontinued (project wind-down: nobody can buy domains) ----------

function DiscontinuedView({ slug }: { slug: string }) {
  return (
    <div className="card">
      <div className="flex items-start gap-3 mb-4">
        <IconBadge icon={<Lock size={18} />} tint="ink" size="md" />
        <div>
          <h2 className="text-lg font-medium">Custom domains are no longer available</h2>
          <p className="text-sm text-[oklch(0.50_0.02_265)] mt-1">
            {DISCONTINUED_NOTICE} Your site stays reachable at its free
            maponim.com address.
          </p>
        </div>
      </div>
      <Link href={`/site/${slug}/preview`} className="btn btn-outline">
        <ArrowLeft size={16} />
        Back to preview
      </Link>
    </div>
  );
}

// ---------- Locked (free) ----------

function LockedView() {
  return (
    <div className="card">
      <div className="flex items-start gap-3 mb-3">
        <IconBadge icon={<Lock size={18} />} tint="ink" size="md" />
        <div>
          <h2 className="text-lg font-medium">Pro feature</h2>
          <p className="text-sm text-[oklch(0.50_0.02_265)] mt-1">
            Custom domains are part of the Pro plan. Upgrade to register a
            domain and have us set up DNS and HTTPS automatically.
          </p>
        </div>
      </div>
      <Link href="/pricing" className="btn btn-gradient">
        Upgrade to Pro
      </Link>
    </div>
  );
}

// ---------- Provisioning ----------

function ProvisioningView({ host }: { host: string }) {
  const router = useRouter();
  const [longWait, setLongWait] = useState(false);
  const [givenUp, setGivenUp] = useState(false);
  const seenRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const startedAt = Date.now();
    const interval = setInterval(async () => {
      if (cancelled) return;
      const elapsed = Date.now() - startedAt;
      if (elapsed > 60_000) setLongWait(true);
      if (elapsed > 180_000) {
        setGivenUp(true);
        clearInterval(interval);
        return;
      }
      try {
        const res = await fetch("/api/domains");
        if (!res.ok) return;
        const data = (await res.json()) as {
          domains: Array<{ host: string; status: string }>;
        };
        const found = data.domains.find((d) => d.host === host);
        if (found && found.status === "active" && !seenRef.current) {
          seenRef.current = true;
          router.refresh();
        }
      } catch {
        // keep polling
      }
    }, 2000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [host, router]);

  if (givenUp) {
    return (
      <div className="card">
        <div className="flex items-start gap-3 mb-3">
          <IconBadge icon={<AlertCircle size={18} />} tint="rose" size="md" />
          <div>
            <h2 className="text-lg font-medium">
              We couldn't confirm {host} is live.
            </h2>
            <p className="text-sm text-[oklch(0.50_0.02_265)] mt-1">
              The purchase may have failed, or this link is stale. Refresh — if
              the domain doesn't appear, search for one below.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            router.replace(window.location.pathname);
            router.refresh();
          }}
          className="btn btn-outline"
        >
          Refresh
        </button>
      </div>
    );
  }

  return (
    <div className="card flex items-start gap-3">
      <Loader2
        size={22}
        className="text-[var(--color-ember)] animate-spin mt-0.5 shrink-0"
      />
      <div>
        <h2 className="text-lg font-medium">Provisioning {host}…</h2>
        <p className="text-sm text-[oklch(0.50_0.02_265)] mt-1">
          Setting up DNS and issuing your HTTPS certificate. Usually about 30
          seconds.
          {longWait && " Still going — sometimes registrars are slow."}
        </p>
      </div>
    </div>
  );
}

// ---------- Management ----------

function ManagementView({ domain }: { domain: ExistingDomain }) {
  const router = useRouter();
  const [disconnecting, setDisconnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const renewsOn = domain.expires_at
    ? new Date(domain.expires_at).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;

  async function disconnect() {
    setDisconnecting(true);
    setError(null);
    try {
      const res = await fetch(`/api/domains/${domain.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(await res.text());
      router.replace(window.location.pathname);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not disconnect");
      setDisconnecting(false);
    }
  }

  return (
    <div className="card">
      <div className="flex items-start gap-3 mb-4">
        <IconBadge icon={<Sparkles size={18} />} tint="mint" size="md" />
        <div>
          <PillBadge tone="mint" uppercase>
            Live
          </PillBadge>
          <a
            href={`https://${domain.host}`}
            target="_blank"
            rel="noopener noreferrer"
            className="block mt-2 font-serif text-2xl underline decoration-[var(--color-line)] underline-offset-4 hover:decoration-[var(--color-ember)] break-all"
          >
            {domain.host}
          </a>
          {renewsOn && (
            <p className="text-sm text-[oklch(0.50_0.02_265)] mt-2">
              Renews automatically on {renewsOn}
            </p>
          )}
        </div>
      </div>

      <div className="pt-4 border-t border-[var(--color-line)]">
        {confirming ? (
          <div className="space-y-3">
            <p className="text-sm text-[oklch(0.40_0.02_265)]">
              Disconnect this domain? Visitors won't be able to reach your site
              at {domain.host} anymore.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={disconnect}
                disabled={disconnecting}
                className="btn btn-outline"
              >
                {disconnecting ? "Disconnecting…" : "Confirm disconnect"}
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                disabled={disconnecting}
                className="btn btn-ghost"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="text-sm text-[oklch(0.50_0.02_265)] underline hover:text-[var(--color-ink)]"
          >
            Disconnect domain
          </button>
        )}
        {error && <p className="text-sm text-red-700 mt-2">{error}</p>}
      </div>
    </div>
  );
}

// ---------- Error ----------

function ErrorView({
  domain,
  onRetry,
}: {
  domain: ExistingDomain;
  onRetry: () => void;
}) {
  return (
    <div className="card">
      <div className="flex items-start gap-3 mb-3">
        <IconBadge icon={<AlertCircle size={18} />} tint="rose" size="md" />
        <div>
          <h2 className="text-lg font-medium text-red-800">
            Provisioning {domain.host} failed
          </h2>
          <p className="text-sm text-[oklch(0.50_0.02_265)] mt-1">
            We refunded your payment automatically. Search for another domain
            when you're ready.
          </p>
        </div>
      </div>
      <button type="button" onClick={onRetry} className="btn btn-outline">
        Try a different domain
      </button>
    </div>
  );
}

// Re-export type for ergonomics in callers
export type { ContactInfo };
