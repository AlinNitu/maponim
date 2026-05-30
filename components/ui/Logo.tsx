import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({
  className,
  href = "/",
  size = "md",
}: {
  className?: string;
  href?: string | null;
  size?: "sm" | "md" | "lg";
}) {
  const dim = size === "sm" ? "h-7 w-7" : size === "lg" ? "h-10 w-10" : "h-9 w-9";
  const text =
    size === "sm" ? "text-lg" : size === "lg" ? "text-2xl" : "text-xl";

  const inner = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        aria-hidden
        className={cn(
          "relative inline-block rounded-full overflow-hidden",
          dim,
        )}
        style={{ background: "var(--gradient-brand)" }}
      >
        <span
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 30% 30%, oklch(0.78 0.16 200 / 0.9) 0%, transparent 55%)",
          }}
        />
      </span>
      <span className={cn("font-serif tracking-tight", text)}>Maponim</span>
    </span>
  );

  if (!href) return inner;
  return (
    <Link href={href} className="inline-flex items-center">
      {inner}
    </Link>
  );
}
