"use client";

// Dispatches the "maponim:reopen-cookies" event that CookieBanner listens
// for. Clears the localStorage ack and re-shows the banner. Used from the
// footer so users can revisit the notice after dismissing it.

export function CookiePreferencesButton({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  function onClick() {
    if (typeof window === "undefined") return;
    window.dispatchEvent(new CustomEvent("maponim:reopen-cookies"));
  }
  return (
    <button type="button" onClick={onClick} className={className}>
      {children}
    </button>
  );
}
