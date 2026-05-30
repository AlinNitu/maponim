"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, LayoutDashboard, Upload, Check } from "lucide-react";
import { PillBadge } from "@/components/ui/PillBadge";

export function PreviewTopBar({
  siteId,
  slug,
  brandName,
  status,
}: {
  siteId: string;
  slug: string;
  brandName: string;
  status: "draft" | "published";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/sites/${siteId}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: status === "published" ? "draft" : "published",
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="border-b border-[var(--color-line)] bg-white/60 backdrop-blur sticky top-16 z-20">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 h-14 flex items-center gap-4">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-[oklch(0.45_0.02_265)] hover:text-[var(--color-ink)]"
        >
          <ArrowLeft size={16} />
          Back to dashboard
        </Link>
        <div className="hidden sm:flex flex-1 justify-center items-center gap-2 text-sm">
          <span className="text-[oklch(0.50_0.02_265)]">Previewing</span>
          <span className="font-medium text-[var(--color-ink)] truncate max-w-xs">
            {brandName}
          </span>
          <PillBadge tone={status === "published" ? "mint" : "peach"} uppercase>
            {status === "published" ? "Live" : "Draft"}
          </PillBadge>
        </div>
        <div className="flex items-center gap-2 ml-auto">
          {error && (
            <span className="text-xs text-red-700 hidden md:inline">
              {error}
            </span>
          )}
          <Link href={`/site/${slug}/edit`} className="btn btn-outline">
            <Eye size={16} />
            <span className="hidden sm:inline">Edit</span>
          </Link>
          <Link href="/dashboard" className="btn btn-outline">
            <LayoutDashboard size={16} />
            <span className="hidden sm:inline">Dashboard</span>
          </Link>
          <button
            type="button"
            onClick={toggle}
            disabled={busy}
            className="btn btn-gradient"
          >
            {status === "published" ? (
              <>
                <Check size={16} />
                {busy ? "…" : "Unpublish"}
              </>
            ) : (
              <>
                <Upload size={16} />
                {busy ? "…" : "Publish"}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
