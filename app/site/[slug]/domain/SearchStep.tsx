"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Search, ArrowRight, CheckCircle2 } from "lucide-react";
import { IconBadge } from "@/components/ui/IconBadge";
import { formatUsd, type DomainPriceQuote } from "@/lib/domains";

const INITIAL_VISIBLE = 6;

export function SearchStep({
  onPick,
}: {
  onPick: (choice: DomainPriceQuote) => void;
}) {
  const [keyword, setKeyword] = useState("");
  const [results, setResults] = useState<DomainPriceQuote[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const runSearch = useCallback(async (kw: string) => {
    setSearching(true);
    setSearchError(null);
    setShowAll(false);
    try {
      const res = await fetch("/api/domains/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword: kw }),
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
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!keyword.trim()) {
      setResults(null);
      return;
    }
    debounceRef.current = setTimeout(() => runSearch(keyword), 400);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [keyword, runSearch]);

  const available = useMemo(
    () =>
      (results ?? []).filter(
        (r) => r.available && !r.unsupported && !r.premium,
      ),
    [results],
  );
  const visible = showAll ? available : available.slice(0, INITIAL_VISIBLE);
  const allPremiumOrTaken =
    results !== null && available.length === 0 && results.length > 0;

  return (
    <div className="space-y-6">
      {/* Search card */}
      <div className="card">
        <div className="flex items-start gap-3 mb-4">
          <IconBadge icon={<Search size={18} />} tint="teal" size="md" />
          <div>
            <h2 className="text-lg font-medium">Search for a domain</h2>
            <p className="text-sm text-[oklch(0.50_0.02_265)]">
              Type a name — we'll check availability across .com and a handful
              of food-friendly TLDs.
            </p>
          </div>
        </div>
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[oklch(0.50_0.02_265)] pointer-events-none"
          />
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="myrestaurant"
            className="field !pl-10 !py-3 text-base"
            autoComplete="off"
            spellCheck={false}
          />
        </div>
        <p className="text-xs text-[oklch(0.50_0.02_265)] mt-3">
          We charge what the registrar charges plus a small handling fee.
          Renews automatically each year — you can cancel anytime.
        </p>
      </div>

      {/* Results */}
      {searching && !results && (
        <p className="text-sm text-[oklch(0.50_0.02_265)] text-center">
          Checking availability…
        </p>
      )}
      {searchError && (
        <p className="text-sm text-red-700">{searchError}</p>
      )}

      {results !== null && visible.length > 0 && (
        <div className="space-y-3">
          <div className="text-sm text-[oklch(0.50_0.02_265)] px-1">
            {available.length} domain{available.length === 1 ? "" : "s"}{" "}
            available
          </div>
          <ul className="grid sm:grid-cols-2 gap-3">
            {visible.map((r) => (
              <li key={r.host}>
                <button
                  type="button"
                  onClick={() => onPick(r)}
                  disabled={!r.retailCents}
                  className="card w-full text-left group hover:border-[var(--color-ember)] hover:shadow-[var(--shadow-card-lg)] transition disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ padding: "1.1rem" }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="font-medium truncate">{r.host}</div>
                      <div className="text-xs text-[oklch(0.50_0.02_265)] mt-1">
                        {r.retailCents
                          ? `${formatUsd(r.retailCents)} / year`
                          : "Price unavailable"}
                      </div>
                    </div>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--tint-teal)] text-[var(--color-ember)] group-hover:bg-[var(--color-ember)] group-hover:text-white transition">
                      <ArrowRight size={14} />
                    </span>
                  </div>
                </button>
              </li>
            ))}
          </ul>

          {!showAll && available.length > INITIAL_VISIBLE && (
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="btn btn-outline w-full"
            >
              Show all {available.length} domains
            </button>
          )}
        </div>
      )}

      {allPremiumOrTaken && (
        <div className="card">
          <div className="flex items-start gap-3">
            <IconBadge icon={<CheckCircle2 size={18} />} tint="peach" size="md" />
            <div>
              <p className="font-medium">No matches available</p>
              <p className="text-sm text-[oklch(0.50_0.02_265)] mt-1">
                All matches for that keyword are taken or premium-priced. Try
                another name above.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
