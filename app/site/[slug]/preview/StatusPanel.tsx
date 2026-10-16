"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronRight,
  ClipboardCheck,
  Copy,
  ExternalLink,
  Globe,
  Upload,
} from "lucide-react";
import { IconBadge } from "@/components/ui/IconBadge";
import type { SiteContent } from "@/lib/ai/schemas";
import { PAID_PLANS_DISCONTINUED } from "@/lib/billing";

export function StatusPanel({
  siteId,
  slug,
  status,
  content,
  hasDomain,
  customDomain,
}: {
  siteId: string;
  slug: string;
  status: "draft" | "published";
  content: SiteContent;
  hasDomain: boolean;
  customDomain: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function publish() {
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

  const hasContent = Boolean(content.brand.name && content.hero.headline);
  const hasReviews = content.testimonials.length > 0;
  const hasPhotos = content.gallery.length > 0;

  const items: Array<{ label: string; done: boolean; href?: string }> = [
    { label: "Site content", done: hasContent, href: `/site/${slug}/edit` },
    { label: "Reviews", done: hasReviews },
    { label: "Photos", done: hasPhotos },
    // Custom domains can no longer be purchased; only list the item if one
    // already exists so the checklist doesn't point at a dead end.
    ...(hasDomain || !PAID_PLANS_DISCONTINUED
      ? [{ label: "Domain", done: hasDomain, href: `/site/${slug}/domain` }]
      : []),
  ];

  return (
    <div className="space-y-4">
      <div className="card">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={{
              background:
                status === "published"
                  ? "var(--color-sage)"
                  : "oklch(0.70 0.10 280)",
            }}
          />
          <h2 className="font-medium">
            Your site is {status === "published" ? "live" : "a draft"}
          </h2>
        </div>
        <p className="mt-1 text-xs text-[oklch(0.50_0.02_265)]">
          {status === "published"
            ? "Anyone with the link can see this page."
            : "Only you can see this preview. Publish when you're ready."}
        </p>

        <ul className="mt-4 space-y-1">
          {items.map((item) => {
            const dot = (
              <span
                aria-hidden
                className={
                  item.done
                    ? "inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--tint-mint)] text-[oklch(0.40_0.10_165)] shrink-0"
                    : "inline-flex h-5 w-5 items-center justify-center rounded-full bg-[oklch(0.94_0.015_270)] text-[oklch(0.55_0.02_265)] shrink-0"
                }
              >
                {item.done ? <Check size={12} strokeWidth={3} /> : "·"}
              </span>
            );
            const label = (
              <span
                className={
                  item.done
                    ? "text-[var(--color-ink)]"
                    : "text-[oklch(0.55_0.02_265)]"
                }
              >
                {item.label}
              </span>
            );
            if (item.href && !item.done) {
              return (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="flex items-center gap-2.5 text-sm py-1 -mx-1 px-1 rounded-md hover:bg-[oklch(0.96_0.012_280)]"
                  >
                    {dot}
                    {label}
                    <ChevronRight
                      size={14}
                      className="ml-auto text-[oklch(0.50_0.02_265)]"
                    />
                  </Link>
                </li>
              );
            }
            return (
              <li
                key={item.label}
                className="flex items-center gap-2.5 text-sm py-1"
              >
                {dot}
                {label}
              </li>
            );
          })}
        </ul>
      </div>

      {status === "published" ? (
        <LiveUrlCard
          slug={slug}
          customDomain={customDomain}
          onUnpublish={publish}
          busy={busy}
          error={error}
        />
      ) : (
        <div className="card">
          <div className="flex items-start gap-3">
            <IconBadge
              icon={<ClipboardCheck size={18} />}
              tint="violet"
              size="md"
            />
            <div>
              <p className="font-medium">Looks good?</p>
              <p className="mt-0.5 text-xs text-[oklch(0.50_0.02_265)]">
                Publish your site to make it live for your customers.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={publish}
            disabled={busy}
            className="btn btn-gradient w-full mt-4"
          >
            <Upload size={16} />
            {busy ? "…" : "Publish your site"}
          </button>
          {error && <p className="mt-2 text-xs text-red-700">{error}</p>}
        </div>
      )}
    </div>
  );
}

function LiveUrlCard({
  slug,
  customDomain,
  onUnpublish,
  busy,
  error,
}: {
  slug: string;
  customDomain: string | null;
  onUnpublish: () => void;
  busy: boolean;
  error: string | null;
}) {
  // Origin is only known on the client. Render a placeholder during SSR to
  // avoid hydration mismatch, then fill in on mount.
  const [origin, setOrigin] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const href = customDomain
    ? `https://${customDomain}`
    : origin
      ? `${origin}/s/${slug}`
      : `/s/${slug}`;
  const display = customDomain
    ? customDomain
    : origin
      ? `${origin.replace(/^https?:\/\//, "")}/s/${slug}`
      : `…/s/${slug}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore — most modern browsers support this
    }
  }

  return (
    <div className="card">
      <div className="flex items-start gap-3 mb-3">
        <IconBadge icon={<Globe size={18} />} tint="mint" size="md" />
        <div className="min-w-0">
          <div className="text-xs uppercase tracking-wider text-[oklch(0.50_0.02_265)]">
            Live at
          </div>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="block mt-0.5 text-sm font-medium text-[var(--color-ink)] break-all hover:text-[var(--color-ember)]"
          >
            {display}
          </a>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={copy}
          className="btn btn-outline !py-2 text-xs"
        >
          {copied ? (
            <>
              <Check size={14} />
              Copied
            </>
          ) : (
            <>
              <Copy size={14} />
              Copy link
            </>
          )}
        </button>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-outline !py-2 text-xs"
        >
          <ExternalLink size={14} />
          Open
        </a>
      </div>

      <button
        type="button"
        onClick={onUnpublish}
        disabled={busy}
        className="mt-3 w-full text-xs text-[oklch(0.50_0.02_265)] underline hover:text-[var(--color-ink)] disabled:opacity-60"
      >
        {busy ? "Unpublishing…" : "Unpublish site"}
      </button>
      {error && <p className="mt-2 text-xs text-red-700">{error}</p>}
    </div>
  );
}
