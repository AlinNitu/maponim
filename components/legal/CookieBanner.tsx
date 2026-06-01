"use client";

// Bottom-of-viewport cookie notice. Shown until the user clicks "OK", which
// records the acknowledgement in localStorage so it stays dismissed across
// future visits. Footer link "Cookie preferences" clears the same key to
// re-show the notice.
//
// We intentionally show only "OK" and "Learn more" — no "Accept" / "Reject"
// split — because Maponim uses only strictly necessary cookies. There is
// nothing to reject. If we add non-essential cookies in the future, upgrade
// this component to a real consent flow and BUMP the storage key version so
// previous acknowledgements are invalidated.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Cookie, X } from "lucide-react";

const ACK_KEY = "maponim:cookies-ack";
const ACK_VALUE = "1"; // bump when cookie scope changes

export function CookieBanner() {
  const pathname = usePathname() ?? "/";
  const [visible, setVisible] = useState(false);

  // Don't show the banner on customer-facing /s/<slug> pages — those are the
  // end-customer's website and our chrome doesn't belong there.
  const isCustomerSite = pathname.startsWith("/s/");

  useEffect(() => {
    if (isCustomerSite) return;
    try {
      const ack = window.localStorage.getItem(ACK_KEY);
      if (ack !== ACK_VALUE) setVisible(true);
    } catch {
      // If localStorage is blocked (private mode, etc.) show the banner for
      // the session — it's harmless and dismissible.
      setVisible(true);
    }

    // Listen for the "open cookie preferences" event fired by the footer
    // link. This re-shows the banner without a page reload.
    function onReopen() {
      try {
        window.localStorage.removeItem(ACK_KEY);
      } catch {
        // ignore
      }
      setVisible(true);
    }
    window.addEventListener("maponim:reopen-cookies", onReopen);
    return () =>
      window.removeEventListener("maponim:reopen-cookies", onReopen);
  }, [isCustomerSite]);

  if (isCustomerSite || !visible) return null;

  function dismiss() {
    try {
      window.localStorage.setItem(ACK_KEY, ACK_VALUE);
    } catch {
      // ignore — we'll just show again next session
    }
    setVisible(false);
  }

  return (
    <div
      role="region"
      aria-label="Cookie notice"
      className="fixed inset-x-0 bottom-0 z-50 pointer-events-none p-3 sm:p-4"
    >
      <div className="pointer-events-auto mx-auto max-w-4xl rounded-2xl border border-[var(--color-line)] bg-white shadow-[var(--shadow-card-lg)] p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <span
              aria-hidden
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[var(--tint-peach)] text-[oklch(0.50_0.10_60)]"
            >
              <Cookie size={18} />
            </span>
            <p className="text-sm text-[oklch(0.30_0.02_265)] leading-snug">
              We use only the essential cookies needed to keep you signed in
              and process payments. We don't use any analytics, advertising,
              or tracking cookies.{" "}
              <Link
                href="/cookies"
                className="text-[var(--color-ember)] underline whitespace-nowrap"
              >
                Learn more
              </Link>
              .
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 sm:ml-auto">
            <button
              type="button"
              onClick={dismiss}
              className="btn btn-gradient !py-2 !px-4 text-sm"
            >
              OK
            </button>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Dismiss cookie notice"
              className="sm:hidden inline-flex h-9 w-9 items-center justify-center rounded-full text-[oklch(0.50_0.02_265)] hover:bg-[oklch(0.95_0.012_280)]"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
