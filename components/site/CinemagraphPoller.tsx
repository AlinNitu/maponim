"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * After a paid build, the hero cinemagraph is generated in the background and
 * patched into the site row ~1-2 min later. This polls by re-fetching the
 * server component (router.refresh) until the video shows up, so the owner sees
 * it appear live on the preview without a manual reload.
 *
 * Renders nothing. Stops as soon as `hasVideo` flips true (a refresh updates the
 * prop) or the wait budget elapses.
 */
export function CinemagraphPoller({
  hasVideo,
  intervalMs = 8000,
  maxWaitMs = 240000,
}: {
  hasVideo: boolean;
  intervalMs?: number;
  maxWaitMs?: number;
}) {
  const router = useRouter();

  useEffect(() => {
    if (hasVideo) return;
    const start = Date.now();
    const id = setInterval(() => {
      if (Date.now() - start > maxWaitMs) {
        clearInterval(id);
        return;
      }
      router.refresh();
    }, intervalMs);
    return () => clearInterval(id);
  }, [hasVideo, intervalMs, maxWaitMs, router]);

  return null;
}
