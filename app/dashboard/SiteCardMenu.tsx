"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MoreVertical, Trash2 } from "lucide-react";

type Mode = "closed" | "open" | "confirming" | "deleting";

export function SiteCardMenu({
  businessId,
  businessName,
}: {
  businessId: string;
  businessName: string;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("closed");
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click — unless we're in the middle of confirming, in
  // which case we want the user to commit or explicitly cancel.
  useEffect(() => {
    if (mode === "closed" || mode === "deleting" || mode === "confirming") return;
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setMode("closed");
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [mode]);

  async function doDelete() {
    setMode("deleting");
    setError(null);
    try {
      const res = await fetch(`/api/businesses/${businessId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setError(await res.text());
        setMode("confirming");
        return;
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
      setMode("confirming");
    }
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setMode(mode === "closed" ? "open" : "closed")}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[oklch(0.50_0.02_265)] hover:bg-[oklch(0.96_0.012_280)]"
        aria-haspopup="menu"
        aria-expanded={mode !== "closed"}
        aria-label={`Menu for ${businessName}`}
      >
        <MoreVertical size={18} />
      </button>

      {mode === "open" && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-1 w-48 card !p-1.5 z-30"
        >
          <button
            type="button"
            onClick={() => setMode("confirming")}
            className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-red-700 hover:bg-[oklch(0.96_0.012_280)]"
          >
            <Trash2 size={16} />
            Delete site
          </button>
        </div>
      )}

      {(mode === "confirming" || mode === "deleting") && (
        <div
          role="dialog"
          className="absolute right-0 top-full mt-1 w-64 card !p-3 z-30"
        >
          <p className="text-sm font-medium mb-1">Delete this site?</p>
          <p className="text-xs text-[oklch(0.50_0.02_265)] mb-3">
            This permanently removes <strong>{businessName}</strong>, its
            content, reviews and photos. Can't be undone.
          </p>
          {error && (
            <p className="text-xs text-red-700 mb-2">{error}</p>
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={doDelete}
              disabled={mode === "deleting"}
              className="btn !py-1.5 !px-3 text-xs bg-red-600 text-white hover:bg-red-700 disabled:opacity-60"
            >
              {mode === "deleting" ? "Deleting…" : "Delete"}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("closed");
                setError(null);
              }}
              disabled={mode === "deleting"}
              className="btn btn-ghost !py-1.5 !px-3 text-xs"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
