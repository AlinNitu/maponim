"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

// useLayoutEffect warns during SSR; on the server there's no layout pass to run
// it in anyway, so fall back to useEffect there and keep the pre-paint reset on
// the client (which is what avoids a value→0 flash).
const useIsoLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

const prefersReduced = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const willAnimate = () =>
  typeof IntersectionObserver !== "undefined" && !prefersReduced();

/**
 * Counts up to `value` when scrolled into view. The server renders the final
 * value (crawler / no-JS safe); a pre-paint layout effect resets to 0 only when
 * we will actually animate, so there is never a visible jump.
 */
export function CountUp({
  value,
  decimals = 1,
  className,
}: {
  value: number;
  decimals?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(value);
  const done = useRef(false);

  useIsoLayoutEffect(() => {
    if (willAnimate()) setDisplay(0);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || !willAnimate()) {
      setDisplay(value);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || done.current) return;
        done.current = true;
        io.disconnect();
        const duration = 900;
        let start: number | null = null;
        const tick = (ts: number) => {
          if (start === null) start = ts;
          const p = Math.min(1, (ts - start) / duration);
          const eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
          setDisplay(value * eased);
          if (p < 1) requestAnimationFrame(tick);
          else setDisplay(value);
        };
        requestAnimationFrame(tick);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [value]);

  return (
    <span ref={ref} className={className}>
      {display.toFixed(decimals)}
    </span>
  );
}
