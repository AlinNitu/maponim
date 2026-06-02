import { cn } from "@/lib/utils";
import { Reveal } from "./Reveal";

export function Section({
  id,
  className,
  eyebrow,
  title,
  children,
}: {
  id?: string;
  className?: string;
  eyebrow?: string;
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className={cn("py-16 sm:py-20", id && "scroll-mt-20", className)}
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        {(eyebrow || title) && (
          <Reveal>
            {eyebrow && (
              <p className="text-xs uppercase tracking-[0.2em] text-[var(--color-ember)] mb-3">
                {eyebrow}
              </p>
            )}
            {title && (
              <h2 className="text-3xl sm:text-4xl font-serif mb-8">{title}</h2>
            )}
          </Reveal>
        )}
        {children}
      </div>
    </section>
  );
}

export function Cta({
  cta,
  variant = "primary",
}: {
  cta: { label: string; href: string };
  variant?: "primary" | "ghost";
}) {
  // tel: / mailto: links must stay in the same tab so the OS handler fires
  // cleanly. Web links (Reserve / Order / Directions) open in a new tab.
  const external = /^https?:\/\//i.test(cta.href);
  return (
    <a
      href={cta.href}
      className={variant === "primary" ? "btn btn-site-cta" : "btn btn-ghost"}
      {...(external
        ? { target: "_blank", rel: "noopener noreferrer" }
        : {})}
    >
      {cta.label}
    </a>
  );
}
