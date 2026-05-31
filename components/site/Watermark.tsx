// Bottom-right floating badge shown on free-tier published sites.
// Removed when the owner upgrades to Pro.

import { getStrings, type Language } from "@/lib/i18n";

export function Watermark({ language }: { language?: Language }) {
  const t = getStrings(language);
  return (
    <a
      href="/"
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-4 right-4 z-50 inline-flex items-center gap-1.5 rounded-full bg-white/90 backdrop-blur border border-[var(--color-line)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink)] shadow-sm hover:shadow-md hover:bg-white transition"
    >
      <span
        aria-hidden
        className="inline-block h-3 w-3 rounded-full"
        style={{
          background:
            "conic-gradient(from 180deg, var(--color-ember), var(--color-sage), var(--color-ink))",
        }}
      />
      {t.watermark.builtWith}
    </a>
  );
}
