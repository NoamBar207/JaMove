export type RehearsalView = "main" | "results" | "live";

/** Serialized rehearsal room state (broadcast on `state:update`). */
export type RehearsalStatePayload = {
  view: RehearsalView;
  query: string;
  songId: string | null;
  autoScroll: boolean;
  /** Server `Date.now()` when auto-scroll was last started; drive lyrics position from song duration. */
  autoScrollStartedAt: number | null;
  /** Present on emitted snapshots only — aligns clients to server clock for timed scroll. */
  serverTimeMs?: number;
  scrollPosition?: number;
};
