"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function PublishBar({
  siteId,
  slug,
  status,
}: {
  siteId: string;
  slug: string;
  status: "draft" | "published";
}) {
  const router = useRouter();
  const [current, setCurrent] = useState(status);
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
          status: current === "published" ? "draft" : "published",
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = (await res.json()) as { status: "draft" | "published" };
      setCurrent(data.status);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  const publicHref = `/s/${slug}`;
  const liveUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${publicHref}`
      : publicHref;

  return (
    <div className="sticky top-0 z-40 bg-[var(--color-ink)] text-[var(--color-cream)] py-3">
      <div className="mx-auto max-w-6xl px-5 sm:px-8 flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-3">
          <span
            className={
              current === "published"
                ? "inline-block h-2 w-2 rounded-full bg-[var(--color-sage)]"
                : "inline-block h-2 w-2 rounded-full bg-[oklch(0.7_0.1_60)]"
            }
            aria-hidden
          />
          <span>
            {current === "published" ? (
              <>
                Live at{" "}
                <a
                  href={publicHref}
                  className="underline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {liveUrl}
                </a>
              </>
            ) : (
              <>Draft preview — only you can see this.</>
            )}
          </span>
          {error && <span className="text-red-300">{error}</span>}
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={`/site/${slug}/edit`}
            className="rounded-full bg-white/10 px-3 py-1 hover:bg-white/20"
          >
            Edit
          </Link>
          <Link
            href="/dashboard"
            className="rounded-full bg-white/10 px-3 py-1 hover:bg-white/20"
          >
            Dashboard
          </Link>
          <button
            onClick={toggle}
            disabled={busy}
            className="rounded-full bg-[var(--color-cream)] text-[var(--color-ink)] px-3 py-1 font-medium hover:opacity-90"
          >
            {busy
              ? "…"
              : current === "published"
              ? "Unpublish"
              : "Publish"}
          </button>
        </div>
      </div>
    </div>
  );
}
