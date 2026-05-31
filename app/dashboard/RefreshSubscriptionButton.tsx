"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

export function RefreshSubscriptionButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onClick() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/billing/sync", { method: "POST" });
      if (!res.ok) throw new Error(await res.text());
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="inline-flex items-center gap-1 text-xs text-[oklch(0.50_0.02_265)] underline hover:text-[var(--color-ink)] disabled:opacity-60"
      title="Re-read your subscription from Stripe"
    >
      <RefreshCw size={12} className={busy ? "animate-spin" : undefined} />
      {busy ? "Syncing…" : "Refresh subscription"}
      {error && <span className="text-red-700 ml-2">{error}</span>}
    </button>
  );
}
