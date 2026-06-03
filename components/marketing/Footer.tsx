import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { CookiePreferencesButton } from "@/components/legal/CookiePreferencesButton";

export function Footer() {
  return (
    <footer className="mt-24 py-10 text-sm text-[oklch(0.50_0.02_265)] relative z-10">
      <Container className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} Maponim</span>
          <span>Place data powered by Google.</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--color-line)] pt-4 text-xs">
          <Link
            href="/terms"
            className="hover:text-[var(--color-ink)] transition-colors"
          >
            Terms & Conditions
          </Link>
          <Link
            href="/privacy"
            className="hover:text-[var(--color-ink)] transition-colors"
          >
            Privacy Policy
          </Link>
          <Link
            href="/cookies"
            className="hover:text-[var(--color-ink)] transition-colors"
          >
            Cookies
          </Link>
          <CookiePreferencesButton className="hover:text-[var(--color-ink)] transition-colors">
            Cookie preferences
          </CookiePreferencesButton>
          <a
            href="mailto:contact@maponim.com"
            className="hover:text-[var(--color-ink)] transition-colors ml-auto"
          >
            contact@maponim.com
          </a>
        </div>
      </Container>
    </footer>
  );
}
