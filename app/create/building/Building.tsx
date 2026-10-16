"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, AlertCircle, ArrowLeft, Sparkles, Clock } from "lucide-react";
import { IconBadge } from "@/components/ui/IconBadge";
import { PAID_PLANS_DISCONTINUED } from "@/lib/billing";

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
  const [rateLimited, setRateLimited] = useState(false);
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    if (triggered.current) return;
    triggered.current = true;

    (async () => {
      try {
        const res = await fetch(`/api/businesses/${businessId}/build`, {
          method: "POST",
        });
        if (!res.ok) {
          setRateLimited(res.status === 429);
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

  useEffect(() => {
    const interval = setInterval(() => {
      setMessageIndex((i) => Math.min(i + 1, MESSAGES.length - 1));
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  async function retry() {
    setError(null);
    setRateLimited(false);
    triggered.current = false;
    setMessageIndex(0);
    try {
      const res = await fetch(`/api/businesses/${businessId}/build`, {
        method: "POST",
      });
      if (!res.ok) {
        setRateLimited(res.status === 429);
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
          <IconBadge
            icon={rateLimited ? <Clock size={20} /> : <AlertCircle size={20} />}
            tint={rateLimited ? "peach" : "rose"}
            size="md"
            className="mb-4"
          />
          <h1 className="text-2xl font-serif mb-2">
            {rateLimited ? "Slow down a bit" : "Something went wrong"}
          </h1>
          <p className="text-sm text-[oklch(0.45_0.02_265)] mb-5">{error}</p>
          <div className="flex gap-3">
            {!rateLimited && (
              <button onClick={retry} className="btn btn-gradient">
                Try again
              </button>
            )}
            <button
              onClick={() => router.push("/dashboard")}
              className="btn btn-outline"
            >
              <ArrowLeft size={16} />
              Back to dashboard
            </button>
            {rateLimited && !PAID_PLANS_DISCONTINUED && (
              <button
                onClick={() => router.push("/pricing")}
                className="btn btn-gradient"
              >
                Upgrade
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-5">
      <div className="card max-w-lg w-full text-center !p-10">
        <span
          aria-hidden
          className="inline-flex h-16 w-16 mx-auto items-center justify-center rounded-2xl"
          style={{ background: "var(--gradient-brand)" }}
        >
          <Sparkles size={28} className="text-white" />
        </span>
        <h1 className="mt-5 text-2xl sm:text-3xl font-serif">
          Building your site for{" "}
          <span
            className="bg-clip-text text-transparent"
            style={{ backgroundImage: "var(--gradient-brand)" }}
          >
            {brandName}
          </span>
        </h1>
        <p className="mt-4 inline-flex items-center gap-2 text-sm text-[oklch(0.45_0.02_265)] min-h-[1.5em]">
          <Loader2 size={16} className="animate-spin text-[var(--color-ember)]" />
          {MESSAGES[messageIndex]}
        </p>
        <p className="mt-8 text-xs text-[oklch(0.50_0.02_265)]">
          This takes about a minute. Don't refresh the page.
        </p>
      </div>
    </div>
  );
}
