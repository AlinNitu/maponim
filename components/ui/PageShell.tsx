// Wraps page content with the cool-lavender background and optional
// decorative blobs/dots that bleed off-canvas. Use `decorated` for the
// marketing-style pages (landing, pricing, login) and skip it for tools
// like the editor where decorations would be noisy.

import { cn } from "@/lib/utils";
import { Blob, DotGrid } from "./Decorations";

export function PageShell({
  children,
  decorated = false,
  className,
}: {
  children: React.ReactNode;
  decorated?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("relative min-h-screen overflow-hidden", className)}>
      {decorated && (
        <>
          <Blob
            color="violet"
            size={680}
            className="-top-40 -right-60 opacity-90"
          />
          <Blob
            color="teal"
            size={560}
            className="top-[40%] -left-60 opacity-70"
          />
          <Blob
            color="rose"
            size={420}
            className="bottom-0 right-[10%] opacity-60"
          />
          <DotGrid className="hidden md:block absolute top-[18%] left-4 opacity-60" />
          <DotGrid className="hidden md:block absolute bottom-[8%] right-[6%] opacity-40" />
        </>
      )}
      <div className="relative">{children}</div>
    </div>
  );
}
