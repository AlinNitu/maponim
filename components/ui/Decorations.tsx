// Decorative background bits used across the marketing/app surfaces.
// Pure SVG so they tree-shake cleanly and look crisp at any size.

import { cn } from "@/lib/utils";

/** Soft, blurry blob — anchored absolutely; place inside a relative parent. */
export function Blob({
  color = "violet",
  className,
  size = 480,
}: {
  color?: "violet" | "teal" | "rose" | "mint";
  className?: string;
  size?: number;
}) {
  const fill =
    color === "violet"
      ? "oklch(0.85 0.10 290 / 0.55)"
      : color === "teal"
        ? "oklch(0.85 0.10 200 / 0.55)"
        : color === "rose"
          ? "oklch(0.88 0.08 25 / 0.55)"
          : "oklch(0.88 0.08 165 / 0.55)";
  return (
    <svg
      aria-hidden
      viewBox="0 0 200 200"
      className={cn("absolute pointer-events-none", className)}
      style={{ width: size, height: size, filter: "blur(40px)" }}
    >
      <path
        fill={fill}
        d="M44.6,-65.4C56.7,-58.1,64.6,-43.6,68.9,-28.7C73.2,-13.8,73.8,1.5,68.7,14.1C63.5,26.7,52.7,36.7,40.4,46.4C28.1,56,14.1,65.4,-1.4,67.4C-16.9,69.4,-33.8,64.1,-46.1,53.6C-58.4,43.1,-66,27.4,-69.4,10.5C-72.7,-6.4,-71.8,-24.5,-63.2,-37.4C-54.5,-50.4,-38.2,-58.3,-22.6,-64.4C-7,-70.5,7.9,-74.8,22.5,-73.2C37.1,-71.5,32.4,-72.7,44.6,-65.4Z"
        transform="translate(100 100)"
      />
    </svg>
  );
}

/** Dotted grid — small decorative texture. */
export function DotGrid({
  className,
  rows = 6,
  cols = 6,
}: {
  className?: string;
  rows?: number;
  cols?: number;
}) {
  const dots = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      dots.push(
        <circle
          key={`${r}-${c}`}
          cx={c * 14 + 4}
          cy={r * 14 + 4}
          r={1.5}
          fill="currentColor"
        />,
      );
    }
  }
  return (
    <svg
      aria-hidden
      width={cols * 14}
      height={rows * 14}
      className={cn("text-[var(--color-violet)]/40", className)}
    >
      {dots}
    </svg>
  );
}

/** A "floating pill" decorative chip — icon centered, soft shadow, tint bg. */
export function FloatingChip({
  icon,
  tone = "mint",
  className,
  size = 56,
}: {
  icon: React.ReactNode;
  tone?: "mint" | "violet" | "teal" | "peach";
  className?: string;
  size?: number;
}) {
  const bg =
    tone === "mint"
      ? "var(--tint-mint)"
      : tone === "violet"
        ? "var(--tint-violet)"
        : tone === "teal"
          ? "var(--tint-teal)"
          : "var(--tint-peach)";
  const fg =
    tone === "mint"
      ? "oklch(0.50 0.12 165)"
      : tone === "violet"
        ? "var(--color-violet)"
        : tone === "teal"
          ? "var(--color-ember)"
          : "oklch(0.55 0.13 60)";
  return (
    <div
      aria-hidden
      className={cn(
        "absolute rounded-2xl flex items-center justify-center shadow-[0_8px_24px_oklch(0.20_0.04_265/0.12)]",
        className,
      )}
      style={{
        width: size,
        height: size,
        background: bg,
        color: fg,
      }}
    >
      {icon}
    </div>
  );
}
