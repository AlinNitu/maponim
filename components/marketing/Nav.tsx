import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { createClient } from "@/lib/supabase/server";
import { SignOutButton } from "@/components/auth/SignOutButton";

export async function Nav() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const signedIn = Boolean(user);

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
          {signedIn ? (
            <>
              <Link href="/dashboard" className="btn btn-ghost">
                Dashboard
              </Link>
              <Link href="/pricing" className="btn btn-ghost">
                Pricing
              </Link>
              <SignOutButton />
            </>
          ) : (
            <>
              <Link href="/pricing" className="btn btn-ghost">
                Pricing
              </Link>
              <Link href="/login" className="btn btn-ghost">
                Sign in
              </Link>
              <Link href="/create" className="btn btn-primary">
                Create your site
              </Link>
            </>
          )}
        </nav>
      </Container>
    </header>
  );
}
