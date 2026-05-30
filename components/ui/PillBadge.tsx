import { cn } from "@/lib/utils";

type Tone =
  | "teal"
  | "violet"
  | "mint"
  | "peach"
  | "rose"
  | "ink"
  | "outline";

const TONE: Record<Tone, string> = {
  teal: "bg-[var(--tint-teal)] text-[var(--color-ember)]",
  violet: "bg-[var(--tint-violet)] text-[var(--color-violet)]",
  mint: "bg-[var(--tint-mint)] text-[oklch(0.40_0.10_165)]",
  peach: "bg-[var(--tint-peach)] text-[oklch(0.45_0.10_60)]",
  rose: "bg-[var(--tint-rose)] text-[oklch(0.45_0.13_25)]",
  ink: "bg-[oklch(0.94_0.015_270)] text-[var(--color-ink)]",
  outline:
    "border border-[var(--color-ember)]/40 text-[var(--color-ember)] bg-white",
};

export function PillBadge({
  children,
  tone = "teal",
  icon,
  className,
  uppercase = false,
}: {
  children: React.ReactNode;
  tone?: Tone;
  icon?: React.ReactNode;
  className?: string;
  uppercase?: boolean;
}) {
  return (
    <span
      className={cn(
        "pill",
        TONE[tone],
        uppercase && "uppercase tracking-wider text-[0.7rem]",
        className,
      )}
    >
      {icon && (
        <span className="inline-flex items-center" aria-hidden>
          {icon}
        </span>
      )}
      <span>{children}</span>
    </span>
  );
}
