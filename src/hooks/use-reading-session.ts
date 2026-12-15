"use client";

import { useEffect } from "react";
import {
  generateSessionId,
  getOrCreateSessionId,
  hasOptedOutOfTracking,
} from "@/lib/analytics/session";

const TRACK_URL = "/api/analytics/track";
/** A visit counts as a view once the post has been on screen this long. */
const MIN_VIEW_MS = 1000;

/** Where the reader came from: a ?utm_source= tag wins, then an outside site. */
function getSource(): string | null {
  const utm = new URLSearchParams(window.location.search).get("utm_source");
  if (utm) return utm.trim().toLowerCase().slice(0, 100) || null;

  try {
    const { hostname } = new URL(document.referrer);
    if (!hostname || hostname === window.location.hostname) return null;
    return hostname.replace(/^www\./, "");
  } catch {
    return null; // No referrer: a direct visit
  }
}

/**
 * Records one view per visit to a post, with active reading time and scroll depth.
 *
 * Every report carries the same viewId, so the server updates one row instead of
 * adding a row per report. Reports go out after MIN_VIEW_MS and again whenever the
 * page is hidden. Phones often never fire `beforeunload`, so it is not used.
 */
export function useReadingSession(postId: string) {
  useEffect(() => {
    if (hasOptedOutOfTracking()) return;

    const viewId = generateSessionId();
    const sessionId = getOrCreateSessionId();
    const source = getSource();
    let activeMs = 0;
    let visibleSince: number | null = document.hidden ? null : performance.now();
    let scrollDepth = 0;
    let firstReport: ReturnType<typeof setTimeout> | undefined;

    const updateScrollDepth = () => {
      const { scrollHeight } = document.documentElement;
      if (!scrollHeight) return;
      const seen = ((window.scrollY + window.innerHeight) / scrollHeight) * 100;
      scrollDepth = Math.min(100, Math.max(scrollDepth, Math.round(seen)));
    };

    const getActiveMs = () =>
      activeMs + (visibleSince === null ? 0 : performance.now() - visibleSince);

    const report = () => {
      const total = getActiveMs();
      if (total < MIN_VIEW_MS) return;

      const body = JSON.stringify({
        viewId,
        postId,
        sessionId,
        source,
        timeSpent: Math.round(total / 1000), // seconds
        scrollDepth,
      });
      const isQueued = navigator.sendBeacon?.(
        TRACK_URL,
        new Blob([body], { type: "application/json" })
      );
      if (!isQueued) {
        fetch(TRACK_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          keepalive: true,
        }).catch(() => {});
      }
    };

    const scheduleFirstReport = () => {
      clearTimeout(firstReport);
      const wait = MIN_VIEW_MS - getActiveMs();
      if (wait > 0) firstReport = setTimeout(report, wait + 50);
    };

    const pause = () => {
      if (visibleSince === null) return;
      activeMs = getActiveMs();
      visibleSince = null;
      clearTimeout(firstReport);
      report();
    };

    const resume = () => {
      if (visibleSince !== null || document.hidden) return;
      visibleSince = performance.now();
      scheduleFirstReport();
    };

    const onVisibilityChange = () => (document.hidden ? pause() : resume());

    updateScrollDepth();
    if (visibleSince !== null) scheduleFirstReport();

    window.addEventListener("scroll", updateScrollDepth, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", pause);
    window.addEventListener("pageshow", resume);

    return () => {
      window.removeEventListener("scroll", updateScrollDepth);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", pause);
      window.removeEventListener("pageshow", resume);
      pause();
    };
  }, [postId]);
}
