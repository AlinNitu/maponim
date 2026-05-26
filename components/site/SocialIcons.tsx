// Social media icon row rendered when the owner has supplied at least one
// social URL. Uses inline brand SVGs so we don't depend on any icon library.

import type { SiteContent } from "@/lib/ai/schemas";

interface SocialIconsProps {
  socials: NonNullable<SiteContent["socials"]>;
  /** Tailwind classes applied to each icon link (controls size + colour). */
  itemClassName?: string;
  /** Tailwind classes for the wrapping flex container. */
  className?: string;
}

interface Entry {
  href: string;
  label: string;
  icon: React.ReactNode;
}

export function SocialIcons({
  socials,
  itemClassName = "h-5 w-5",
  className = "flex items-center gap-4",
}: SocialIconsProps) {
  const entries: Entry[] = [];
  if (socials.facebook) {
    entries.push({
      href: socials.facebook,
      label: "Facebook",
      icon: <FacebookIcon className={itemClassName} />,
    });
  }
  if (socials.instagram) {
    entries.push({
      href: socials.instagram,
      label: "Instagram",
      icon: <InstagramIcon className={itemClassName} />,
    });
  }
  if (socials.tiktok) {
    entries.push({
      href: socials.tiktok,
      label: "TikTok",
      icon: <TikTokIcon className={itemClassName} />,
    });
  }
  if (entries.length === 0) return null;

  return (
    <div className={className}>
      {entries.map((e) => (
        <a
          key={e.label}
          href={e.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={e.label}
          className="opacity-80 hover:opacity-100 transition-opacity"
        >
          {e.icon}
        </a>
      ))}
    </div>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="currentColor"
      aria-hidden
    >
      <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.99 3.657 9.128 8.438 9.879V14.89H7.898V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.261c-1.243 0-1.63.771-1.63 1.563V12h2.773l-.443 2.89h-2.33v6.989C18.343 21.128 22 16.99 22 12z" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="currentColor"
      aria-hidden
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.07A6.33 6.33 0 0 0 5.8 20.1a6.34 6.34 0 0 0 10.86-4.43V8.78a8.16 8.16 0 0 0 4.77 1.52V6.85a4.85 4.85 0 0 1-1.84-.16z" />
    </svg>
  );
}
