"use client";

import { useEffect, useRef, useState } from "react";

// Loop window in seconds. Set to a number (e.g. 2.5 or 3) to tighten the loop
// to just the first N seconds of the generated clip — lets us tune loop length
// purely on the client without regenerating the video. `null` = play/loop the
// full clip natively.
const LOOP_SECONDS: number | null = null;

/**
 * Plays the AI cinemagraph as a muted, looping hero background.
 *
 * Grounding/UX rules:
 * - The poster is the real hero photo, so the first paint (and the no-JS / SSR
 *   case) shows the genuine still — never a blank frame.
 * - We do NOT use the `autoplay` attribute. Playback is started from JS only
 *   when the user hasn't asked to reduce motion, so reduced-motion users simply
 *   keep the still poster.
 * - Playback pauses when scrolled offscreen to save battery/CPU.
 * - On any load error we fall back to the Ken Burns still image.
 */
export function HeroVideo({
  src,
  poster,
  alt,
}: {
  src: string;
  poster: string;
  alt: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    // React's `muted` JSX prop does not reliably set the underlying DOM
    // property, and browsers only allow autoplay for genuinely-muted videos.
    // Set it imperatively so play() isn't blocked (which would leave us stuck
    // on the poster still).
    video.muted = true;

    const reduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduced) return; // leave it paused on the poster still

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.1 },
    );
    io.observe(video);

    // Tighten the loop to the first LOOP_SECONDS when set. Native `loop` still
    // handles the full-clip case.
    let onTimeUpdate: (() => void) | undefined;
    if (LOOP_SECONDS != null) {
      onTimeUpdate = () => {
        if (video.currentTime >= LOOP_SECONDS) video.currentTime = 0;
      };
      video.addEventListener("timeupdate", onTimeUpdate);
    }

    return () => {
      io.disconnect();
      if (onTimeUpdate) video.removeEventListener("timeupdate", onTimeUpdate);
    };
  }, []);

  if (failed) {
    return (
      <img
        src={poster}
        alt={alt}
        className="kenburns absolute inset-0 h-full w-full object-cover"
      />
    );
  }

  return (
    <video
      ref={ref}
      className="absolute inset-0 h-full w-full object-cover"
      poster={poster}
      src={src}
      muted
      loop
      playsInline
      preload="metadata"
      aria-label={alt}
      onError={() => setFailed(true)}
    />
  );
}
