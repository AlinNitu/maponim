"use client";

import { useEffect, useRef, useState, type ElementType } from "react";
import { cn } from "@/lib/utils";

/**
 * Scroll-reveal wrapper for the generated customer sites. Adds `.is-visible`
 * once the element first scrolls into view; the actual transition lives in
 * globals.css and only engages when `html.js` is set, so content stays visible
 * for no-JS users and crawlers.
 *
 * `delay` staggers siblings (e.g. cards in a grid). `as` lets the wrapper be a
 * semantic element (`li`, `ul`, ...) so list markup isn't broken.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  as,
  style,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  as?: ElementType;
  style?: React.CSSProperties;
}) {
  const Tag = as ?? "div";
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // No IntersectionObserver → reveal immediately rather than trap content.
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      className={cn("reveal", visible && "is-visible", className)}
      style={delay ? { ...style, transitionDelay: `${delay}ms` } : style}
    >
      {children}
    </Tag>
  );
}
