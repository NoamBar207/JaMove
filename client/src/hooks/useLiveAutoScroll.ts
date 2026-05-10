import { useEffect, useRef, type RefObject } from "react";

const MIN_DURATION_MS = 30_000;

/**
 * Drives `scrollTop` on `scrollElRef` from elapsed time vs. song duration.
 * When `autoScrollStartedAt` is set (server ms), uses `serverTimeMs` snapshots to correct client clock skew.
 * If the server omits `autoScrollStartedAt`, uses a local start time when auto-scroll turns on.
 */
export function useLiveAutoScroll(
  scrollElRef: RefObject<HTMLDivElement | null>,
  scrollActive: boolean,
  songId: string,
  autoScrollStartedAt: number | null,
  durationSec: number,
  serverTimeMs: number | undefined,
): RefObject<HTMLDivElement | null> {
  const serverOffsetRef = useRef(0);
  const localStartRef = useRef<number | null>(null);

  useEffect(() => {
    if (serverTimeMs != null && Number.isFinite(serverTimeMs)) {
      serverOffsetRef.current = serverTimeMs - Date.now();
    }
  }, [serverTimeMs]);

  useEffect(() => {
    if (!scrollActive) {
      localStartRef.current = null;
      return;
    }
    if (autoScrollStartedAt == null && localStartRef.current == null) {
      localStartRef.current = Date.now();
    }
  }, [scrollActive, autoScrollStartedAt]);

  useEffect(() => {
    const el = scrollElRef.current;
    if (!el) return;
    el.scrollTop = 0;
  }, [songId]);

  useEffect(() => {
    if (!scrollActive) return;

    const durationMs = Math.max(MIN_DURATION_MS, durationSec * 1000);
    let raf = 0;
    let cancelled = false;

    function alignedNow() {
      return Date.now() + serverOffsetRef.current;
    }

    function timelineStart(): number | null {
      if (autoScrollStartedAt != null) return autoScrollStartedAt;
      return localStartRef.current;
    }

    function tick() {
      if (cancelled) return;
      const node = scrollElRef.current;
      if (!node) {
        raf = requestAnimationFrame(tick);
        return;
      }

      const t0 = timelineStart();
      if (t0 == null) {
        raf = requestAnimationFrame(tick);
        return;
      }

      const maxScroll = Math.max(0, node.scrollHeight - node.clientHeight);
      const elapsed =
        autoScrollStartedAt != null ? alignedNow() - t0 : Date.now() - t0;
      const p = Math.min(1, Math.max(0, elapsed / durationMs));
      node.scrollTop = p * maxScroll;

      raf = requestAnimationFrame(tick);
    }

    raf = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [scrollActive, songId, autoScrollStartedAt, durationSec]);

  return scrollElRef;
}
