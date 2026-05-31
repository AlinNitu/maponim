"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Menu,
  X,
  LayoutDashboard,
  CreditCard,
  HelpCircle,
  LogIn,
  LogOut,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function MobileNavMenu({
  signedIn,
  email,
}: {
  signedIn: boolean;
  email: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  async function signOut() {
    setOpen(false);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  const initial = (email || "U").charAt(0).toUpperCase();

  return (
    <div className="relative md:hidden" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--color-ink)] hover:bg-[oklch(0.95_0.012_280)] transition-colors"
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-64 card !p-2 z-40"
          onClick={() => setOpen(false)}
        >
          {signedIn ? (
            <>
              <div className="px-3 py-2 border-b border-[var(--color-line)] mb-1 flex items-center gap-2.5">
                <span
                  aria-hidden
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white font-medium text-sm shrink-0"
                  style={{ background: "var(--gradient-brand)" }}
                >
                  {initial}
                </span>
                <div className="min-w-0">
                  <div className="text-xs text-[oklch(0.5_0.02_265)]">
                    Signed in as
                  </div>
                  <div className="text-sm truncate">{email}</div>
                </div>
              </div>
              <Item href="/dashboard" icon={<LayoutDashboard size={16} />}>
                Dashboard
              </Item>
              <Item href="/pricing" icon={<CreditCard size={16} />}>
                Pricing
              </Item>
              <Item href="/#faq" icon={<HelpCircle size={16} />}>
                FAQ
              </Item>
              <button
                type="button"
                onClick={signOut}
                className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-[oklch(0.96_0.012_280)] text-[var(--color-ink)]"
              >
                <LogOut size={16} className="text-[oklch(0.5_0.02_265)]" />
                Sign out
              </button>
            </>
          ) : (
            <>
              <Item href="/pricing" icon={<CreditCard size={16} />}>
                Pricing
              </Item>
              <Item href="/#faq" icon={<HelpCircle size={16} />}>
                FAQ
              </Item>
              <Item href="/login" icon={<LogIn size={16} />}>
                Sign in
              </Item>
              <div className="px-2 pt-2 pb-1">
                <Link
                  href="/create"
                  className="btn btn-gradient w-full justify-center"
                >
                  <Sparkles size={14} />
                  Create your site
                </Link>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Item({
  href,
  icon,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-[oklch(0.96_0.012_280)] text-[var(--color-ink)]"
    >
      <span className="text-[oklch(0.5_0.02_265)]">{icon}</span>
      {children}
    </Link>
  );
}
