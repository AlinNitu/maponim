"use client";

import { useEffect, useState } from "react";
import { Cta } from "./Section";

/**
 * Mobile conversion bar. Slides up from the bottom once the hero (and its
 * primary CTA) has scrolled out of view, keeping the main action one tap away.
 * Hidden on desktop, where the hero CTA stays reachable.
 */
export function StickyCTA({
  cta,
  brandName,
}: {
  cta: { label: string; href: string };
  brandName: string;
}) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const onScroll = () => setShown(window.scrollY > 640);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      className={`sticky-cta fixed inset-x-0 bottom-0 z-40 sm:hidden ${
        shown ? "is-shown" : ""
      }`}
    >
      <div className="m-3 flex items-center gap-3 rounded-2xl border border-[var(--color-line)] bg-white/90 p-2 pl-4 shadow-[var(--shadow-card-lg)] backdrop-blur">
        <span className="min-w-0 flex-1 truncate text-sm font-medium">
          {brandName}
        </span>
        <Cta cta={cta} />
      </div>
    </div>
  );
}
