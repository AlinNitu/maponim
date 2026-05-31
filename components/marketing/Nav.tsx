import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Logo } from "@/components/ui/Logo";
import { createClient } from "@/lib/supabase/server";
import { UserMenu } from "@/components/auth/UserMenu";
import { MobileNavMenu } from "./MobileNavMenu";

export async function Nav() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const signedIn = Boolean(user);
  const email = user?.email ?? "";

  return (
    <header className="bg-[var(--color-cream)]/80 backdrop-blur sticky top-0 z-30">
      <Container className="flex h-16 items-center justify-between">
        <Logo />

        {/* Desktop nav (md and up) */}
        <nav className="hidden md:flex items-center gap-1 text-sm">
          {signedIn ? (
            <>
              <NavLink href="/dashboard">Dashboard</NavLink>
              <NavLink href="/pricing">Pricing</NavLink>
              <NavLink href="/#faq">FAQ</NavLink>
              <UserMenu email={email} />
            </>
          ) : (
            <>
              <NavLink href="/pricing">Pricing</NavLink>
              <NavLink href="/#faq">FAQ</NavLink>
              <NavLink href="/login">Sign in</NavLink>
              <Link href="/create" className="btn btn-gradient ml-2">
                Create your site
              </Link>
            </>
          )}
        </nav>

        {/* Mobile menu (below md) */}
        <MobileNavMenu signedIn={signedIn} email={email} />
      </Container>
    </header>
  );
}

function NavLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="px-4 py-2 rounded-full text-[oklch(0.30_0.03_265)] hover:text-[var(--color-ink)] transition-colors"
    >
      {children}
    </Link>
  );
}
