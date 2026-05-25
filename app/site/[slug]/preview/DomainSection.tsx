"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatUsd, type DomainPriceQuote } from "@/lib/domains";
import type { Tier } from "@/lib/billing";

export interface ExistingDomain {
  id: string;
  host: string;
  status: "provisioning" | "active" | "error";
  expires_at: string | null;
}

interface DomainSectionProps {
  siteId: string;
  tier: Tier;
  domain: ExistingDomain | null;
  purchasedHost?: string; // present when redirected back from Stripe Checkout
}

export function DomainSection({
  siteId,
  tier,
  domain,
  purchasedHost,
}: DomainSectionProps) {
  // Free users get the locked variant regardless of state.
  if (tier !== "pro") {
    return (
      <Wrapper>
        <LockedView />
      </Wrapper>
    );
  }

  // Active domain → management. (purchasedHost is implicitly handled because
  // domain will be present once the webhook has provisioned it.)
  if (domain && domain.status === "active") {
    return (
      <Wrapper>
        <ManagementView domain={domain} />
      </Wrapper>
    );
  }

  // Just came back from Stripe success but webhook hasn't fired yet → polling.
  if (purchasedHost && (!domain || domain.status === "provisioning")) {
    return (
      <Wrapper>
        <ProvisioningView host={purchasedHost} />
      </Wrapper>
    );
  }

  // Errored row from a failed purchase.
  if (domain && domain.status === "error") {
    return (
      <Wrapper>
        <ErrorView domain={domain} />
      </Wrapper>
    );
  }

  // Default: Pro user with no domain → search.
  return (
    <Wrapper>
      <SearchView siteId={siteId} />
    </Wrapper>
  );
}

// ---------- Layout shell ----------

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <section className="bg-[var(--color-cream)] border-y border-[var(--color-line)]">
      <div className="mx-auto max-w-6xl px-5 sm:px-8 py-10">
        <div className="flex items-baseline justify-between mb-5">
          <h2 className="text-2xl font-serif">Choose your domain</h2>
        </div>
        {children}
      </div>
    </section>
  );
}

// ---------- Free-tier locked variant ----------

function LockedView() {
  return (
    <div className="card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div className="max-w-xl">
        <p className="font-medium mb-1">
          Buy a domain and go live at your own .com
        </p>
        <p className="text-sm text-[oklch(0.5_0.01_250)]">
          On Pro, search and buy a domain in seconds — we'll set up DNS and
          HTTPS for you. Starting at $15/year.
        </p>
      </div>
      <Link href="/pricing" className="btn btn-primary whitespace-nowrap">
        Upgrade to Pro →
      </Link>
    </div>
  );
}

// ---------- Pro: search variant ----------

function SearchView({ siteId }: { siteId: string }) {
  const [keyword, setKeyword] = useState("");
  const [results, setResults] = useState<DomainPriceQuote[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounced search whenever the user types.
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!keyword.trim()) {
      setResults(null);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const res = await fetch("/api/domains/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ keyword }),
        });
        if (!res.ok) throw new Error(await res.text());
        const data = (await res.json()) as { results: DomainPriceQuote[] };
        setResults(data.results);
      } catch (err) {
        setSearchError(err instanceof Error ? err.message : "Search failed");
        setResults(null);
      } finally {
        setSearching(false);
      }
    }, 400);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [keyword]);

  const available = useMemo(
    () =>
      (results ?? []).filter((r) => r.available && !r.unsupported && !r.premium),
    [results],
  );
  const allPremiumOrTaken =
    results !== null && available.length === 0 && results.length > 0;

  return (
    <div className="card space-y-5">
      <div>
        <label className="label">Search for a domain</label>
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="myrestaurant"
          className="field"
          autoComplete="off"
          spellCheck={false}
          inputMode="text"
        />
        <p className="text-xs text-[oklch(0.5_0.01_250)] mt-2">
          We charge what the registrar charges plus a small handling fee.
          Renews automatically each year — you can cancel anytime.
        </p>
      </div>

      {searchError && (
        <p className="text-sm text-red-700">{searchError}</p>
      )}

      {searching && !results && (
        <p className="text-sm text-[oklch(0.5_0.01_250)]">Checking…</p>
      )}

      {results !== null && available.length > 0 && (
        <ul className="divide-y divide-[var(--color-line)] rounded-xl border border-[var(--color-line)] overflow-hidden bg-white">
          {available.map((r) => (
            <DomainResultRow key={r.host} siteId={siteId} result={r} />
          ))}
        </ul>
      )}

      {allPremiumOrTaken && (
        <p className="text-sm text-[oklch(0.5_0.01_250)]">
          All matches for that keyword are taken or premium-priced. Try a
          different one.
        </p>
      )}
    </div>
  );
}

function DomainResultRow({
  siteId,
  result,
}: {
  siteId: string;
  result: DomainPriceQuote;
}) {
  const [buying, setBuying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onBuy() {
    if (!result.retailCents) return;
    setBuying(true);
    setError(null);
    try {
      const res = await fetch("/api/domains/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          site_id: siteId,
          host: result.host,
          expected_price_cents: result.retailCents,
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const { url } = (await res.json()) as { url: string };
      window.location.href = url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Purchase failed");
      setBuying(false);
    }
  }

  return (
    <li className="flex items-center justify-between gap-3 p-3 hover:bg-[oklch(0.97_0.005_240)]">
      <div className="min-w-0 flex-1">
        <div className="font-medium truncate">{result.host}</div>
        {error && <div className="text-xs text-red-700 mt-0.5">{error}</div>}
      </div>
      <div className="text-sm text-[oklch(0.5_0.01_250)] whitespace-nowrap">
        {result.retailCents ? `${formatUsd(result.retailCents)}/yr` : "—"}
      </div>
      <button
        type="button"
        onClick={onBuy}
        disabled={buying || !result.retailCents}
        className="btn btn-primary whitespace-nowrap"
      >
        {buying ? "Redirecting…" : "Buy"}
      </button>
    </li>
  );
}

// ---------- Pro: provisioning (post-checkout polling) ----------

function ProvisioningView({ host }: { host: string }) {
  const router = useRouter();
  const [longWait, setLongWait] = useState(false);
  const [givenUp, setGivenUp] = useState(false);
  const seenRef = useRef(false);

  // Poll the list endpoint until we see the domain marked active.
  // Stop polling after 3 minutes — at that point the purchase likely failed
  // OR the URL is stale (e.g. user bookmarked /preview?domain_purchased=…).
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
        // ignore — keep polling
      }
    }, 2000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [host, router]);

  if (givenUp) {
    return (
      <div className="card space-y-3">
        <p className="font-medium">We couldn't confirm {host} is live.</p>
        <p className="text-sm text-[oklch(0.5_0.01_250)]">
          The purchase may have failed, or this page link is stale. Try
          refreshing — if the domain doesn't appear, search for one below.
        </p>
        <button
          type="button"
          onClick={() => {
            router.replace(window.location.pathname);
            router.refresh();
          }}
          className="btn btn-ghost"
        >
          Refresh
        </button>
      </div>
    );
  }

  return (
    <div className="card flex items-start gap-4">
      <Spinner />
      <div>
        <p className="font-medium">Provisioning {host}…</p>
        <p className="text-sm text-[oklch(0.5_0.01_250)] mt-1">
          Setting up DNS and issuing your HTTPS certificate. This usually
          takes about 30 seconds.
          {longWait && (
            <>
              {" "}Still going — sometimes registrars are slow. We'll keep
              checking.
            </>
          )}
        </p>
      </div>
    </div>
  );
}

function Spinner() {
  return (
    <div
      className="mt-0.5 h-5 w-5 rounded-full border-2 border-[var(--color-line)] border-t-[var(--color-ink)] animate-spin shrink-0"
      role="status"
      aria-label="Loading"
    />
  );
}

// ---------- Pro: management ----------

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
      const res = await fetch(`/api/domains/${domain.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error(await res.text());
      // Replace the URL with a clean preview path so any leftover
      // ?domain_purchased= from the original purchase redirect doesn't
      // trigger ProvisioningView for a domain that no longer exists.
      router.replace(window.location.pathname);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not disconnect");
      setDisconnecting(false);
    }
  }

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-2">
        <span
          aria-hidden
          className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--color-sage)]"
        />
        <span className="font-medium">Live</span>
      </div>
      <a
        href={`https://${domain.host}`}
        target="_blank"
        rel="noopener noreferrer"
        className="text-xl font-serif underline decoration-[var(--color-line)] underline-offset-4 hover:decoration-[var(--color-ink)]"
      >
        https://{domain.host}
      </a>
      {renewsOn && (
        <p className="text-sm text-[oklch(0.5_0.01_250)] mt-3">
          Renews automatically on {renewsOn}
        </p>
      )}

      <div className="mt-5">
        {confirming ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-[oklch(0.4_0.01_250)]">
              Disconnect this domain from your site? Visitors won't be able to
              reach it.
            </span>
            <button
              type="button"
              onClick={disconnect}
              disabled={disconnecting}
              className="btn btn-primary"
            >
              {disconnecting ? "Disconnecting…" : "Confirm"}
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
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="text-sm text-[oklch(0.5_0.01_250)] underline hover:text-[var(--color-ink)]"
          >
            Disconnect domain
          </button>
        )}
        {error && <p className="text-sm text-red-700 mt-2">{error}</p>}
      </div>
    </div>
  );
}

// ---------- Pro: error variant ----------

function ErrorView({ domain }: { domain: ExistingDomain }) {
  return (
    <div className="card">
      <p className="font-medium mb-1 text-red-800">
        Something went wrong while provisioning {domain.host}
      </p>
      <p className="text-sm text-[oklch(0.4_0.01_250)]">
        We refunded your payment automatically. If you'd like to try again,
        search for another domain below.
      </p>
    </div>
  );
}
