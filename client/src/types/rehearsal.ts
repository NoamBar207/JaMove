/** Mirrors `server/src/socket/rehearsal/types.ts`. */

export type RehearsalView = "main" | "results" | "live";

/** Payload for `state:update` and `GET /api/rehearsal/state` `state` field. */
export type RehearsalStatePayload = {
  view: RehearsalView;
  query: string;
  songId: string | null;
  autoScroll: boolean;
  /** Server Date.now() when auto-scroll timeline started (with `durationSec` on the song). */
  autoScrollStartedAt: number | null;
  /** Server time (ms) when this snapshot was built; use to align `autoScrollStartedAt` with client clock. */
  serverTimeMs?: number;
  scrollPosition?: number;
};

/** Ensure optional socket fields have stable defaults. */
export function normalizeRehearsalStatePayload(
  raw: RehearsalStatePayload,
): RehearsalStatePayload {
  return {
    ...raw,
    autoScrollStartedAt: raw.autoScrollStartedAt ?? null,
  };
}

/** `GET /api/rehearsal/state` JSON body */
export type RehearsalStateHttpResponse = {
  state: RehearsalStatePayload;
};

/** Server → client `rehearsal:error` event */
export type RehearsalErrorPayload = {
  error: string;
};
