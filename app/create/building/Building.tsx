"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const MESSAGES = [
  "Reading customer reviews…",
  "Finding what guests love…",
  "Writing your website copy…",
  "Pulling in photos from Google…",
  "Polishing the final touches…",
];

export function Building({
  businessId,
  brandName,
}: {
  businessId: string;
  brandName: string;
}) {
  const router = useRouter();
  const triggered = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [messageIndex, setMessageIndex] = useState(0);

  // Trigger the build exactly once on mount (guarded against StrictMode double-mount).
  useEffect(() => {
    if (triggered.current) return;
    triggered.current = true;

    (async () => {
      try {
        const res = await fetch(`/api/businesses/${businessId}/build`, {
          method: "POST",
        });
        if (!res.ok) {
          setError(await res.text());
          return;
        }
        const data = (await res.json()) as { slug: string };
        router.push(`/site/${data.slug}/preview`);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Build failed");
      }
    })();
  }, [businessId, router]);

  // Rotate status messages every ~10s while the build runs.
  useEffect(() => {
    const interval = setInterval(() => {
      setMessageIndex((i) => Math.min(i + 1, MESSAGES.length - 1));
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  async function retry() {
    setError(null);
    triggered.current = false;
    setMessageIndex(0);
    try {
      const res = await fetch(`/api/businesses/${businessId}/build`, {
        method: "POST",
      });
      if (!res.ok) {
        setError(await res.text());
        return;
      }
      const data = (await res.json()) as { slug: string };
      router.push(`/site/${data.slug}/preview`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Build failed");
    }
  }

  if (error) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-5">
        <div className="card max-w-md w-full">
          <h1 className="text-2xl font-serif mb-2">Something went wrong</h1>
          <p className="text-[oklch(0.45_0.01_250)] mb-5">{error}</p>
          <div className="flex gap-3">
            <button onClick={retry} className="btn btn-primary">
              Try again
            </button>
            <button
              onClick={() => router.push("/dashboard")}
              className="btn btn-ghost"
            >
              Back to dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-5">
      <div className="text-center max-w-lg">
        <Spinner />
        <h1 className="mt-6 text-2xl sm:text-3xl font-serif">
          Building your site for{" "}
          <span className="text-[var(--color-ember)]">{brandName}</span>
        </h1>
        <p className="mt-4 text-[oklch(0.45_0.01_250)] min-h-[1.5em] transition-opacity">
          {MESSAGES[messageIndex]}
        </p>
        <p className="mt-8 text-sm text-[oklch(0.5_0.01_250)]">
          This takes about a minute. Don't refresh the page.
        </p>
      </div>
    </div>
  );
}

function Spinner() {
  return (
    <div
      className="mx-auto h-10 w-10 rounded-full border-2 border-[var(--color-line)] border-t-[var(--color-ink)] animate-spin"
      role="status"
      aria-label="Loading"
    />
  );
}
