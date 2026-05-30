import { cn } from "@/lib/utils";

type Tint = "teal" | "violet" | "mint" | "peach" | "rose" | "ink";

const TINT: Record<Tint, { bg: string; fg: string }> = {
  teal: { bg: "bg-[var(--tint-teal)]", fg: "text-[var(--color-ember)]" },
  violet: { bg: "bg-[var(--tint-violet)]", fg: "text-[var(--color-violet)]" },
  mint: { bg: "bg-[var(--tint-mint)]", fg: "text-[oklch(0.45_0.10_165)]" },
  peach: { bg: "bg-[var(--tint-peach)]", fg: "text-[oklch(0.50_0.10_60)]" },
  rose: { bg: "bg-[var(--tint-rose)]", fg: "text-[oklch(0.50_0.13_25)]" },
  ink: { bg: "bg-[oklch(0.94_0.015_270)]", fg: "text-[var(--color-ink)]" },
};

export function IconBadge({
  icon,
  tint = "teal",
  size = "md",
  className,
}: {
  icon: React.ReactNode;
  tint?: Tint;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const dim =
    size === "sm" ? "h-8 w-8" : size === "lg" ? "h-14 w-14" : "h-11 w-11";
  const { bg, fg } = TINT[tint];
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-2xl shrink-0",
        dim,
        bg,
        fg,
        className,
      )}
      aria-hidden
    >
      {icon}
    </span>
  );
}
