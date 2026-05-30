"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, LayoutDashboard, LogOut, CreditCard } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function UserMenu({ email }: { email: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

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
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  const initial = (email || "U").charAt(0).toUpperCase();

  return (
    <div className="relative ml-2" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 rounded-full pl-1 pr-2.5 py-1 hover:bg-[oklch(0.95_0.012_280)] transition-colors"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span
          aria-hidden
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white font-medium text-sm"
          style={{ background: "var(--gradient-brand)" }}
        >
          {initial}
        </span>
        <ChevronDown
          size={16}
          className="text-[oklch(0.45_0.02_265)] transition-transform"
          style={{ transform: open ? "rotate(180deg)" : undefined }}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-60 card !p-2 z-40"
        >
          <div className="px-3 py-2 border-b border-[var(--color-line)] mb-1">
            <div className="text-xs text-[oklch(0.5_0.02_265)]">Signed in as</div>
            <div className="text-sm truncate">{email}</div>
          </div>
          <MenuItem
            href="/dashboard"
            icon={<LayoutDashboard size={16} />}
            onClick={() => setOpen(false)}
          >
            Dashboard
          </MenuItem>
          <MenuItem
            href="/pricing"
            icon={<CreditCard size={16} />}
            onClick={() => setOpen(false)}
          >
            Billing
          </MenuItem>
          <button
            type="button"
            onClick={signOut}
            className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-[oklch(0.96_0.012_280)] text-[var(--color-ink)]"
          >
            <LogOut size={16} className="text-[oklch(0.5_0.02_265)]" />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}

function MenuItem({
  href,
  icon,
  children,
  onClick,
}: {
  href: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-[oklch(0.96_0.012_280)] text-[var(--color-ink)]"
    >
      <span className="text-[oklch(0.5_0.02_265)]">{icon}</span>
      {children}
    </Link>
  );
}
