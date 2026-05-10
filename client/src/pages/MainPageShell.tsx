import type { ReactNode } from "react";
import type { RehearsalView } from "../types/rehearsal.ts";

export type MainPlayerWaitingView = Extract<RehearsalView, "main" | "results">;

const PLAYER_COPY: Record<MainPlayerWaitingView, { lead: string; caption: string }> = {
  main: {
    lead: "Waiting for next song",
    caption: "The band leader controls the set list.",
  },
  results: {
    lead: "The band is choosing a song…",
    caption: "You will move to Live when they start.",
  },
};

export function MainPageFrame({ children }: { children: ReactNode }) {
  return (
    <div className="page">
      <h1>Main</h1>
      {children}
    </div>
  );
}

/** Player-facing status on Main for `main` or `results` rehearsal views. */
export function MainPlayerStatus({ view }: { view: MainPlayerWaitingView }) {
  const { lead, caption } = PLAYER_COPY[view];
  return (
    <MainPageFrame>
      <p className="lead">{lead}</p>
      <p className="muted small">{caption}</p>
    </MainPageFrame>
  );
}
