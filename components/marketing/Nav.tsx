import Link from "next/link";
import { Container } from "@/components/ui/Container";

export function Nav() {
  return (
    <header className="border-b border-[var(--color-line)]/60 bg-[var(--color-cream)]/80 backdrop-blur sticky top-0 z-30">
      <Container className="flex h-16 items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span
            aria-hidden
            className="inline-block h-6 w-6 rounded-full"
            style={{
              background:
                "conic-gradient(from 180deg, var(--color-ember), var(--color-sage), var(--color-ink))",
            }}
          />
          <span className="font-serif text-xl tracking-tight">Maponim</span>
        </Link>
        <nav className="flex items-center gap-2 text-sm">
          <Link href="/login" className="btn btn-ghost">
            Sign in
          </Link>
          <Link href="/create" className="btn btn-primary">
            Create your site
          </Link>
        </nav>
      </Container>
    </header>
  );
}
