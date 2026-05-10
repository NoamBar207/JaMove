import { useAuth } from "../contexts/AuthContext.tsx";
import { useRehearsalSocket } from "../contexts/RehearsalSocketContext.tsx";
import { LiveAutoScrollBar } from "../components/live/LiveAutoScrollBar.tsx";
import { LiveCenterMessage } from "../components/live/LiveCenterMessage.tsx";
import { LiveLyricsBody } from "../components/live/LiveLyricsBody.tsx";
import { LiveSongHeader } from "../components/live/LiveSongHeader.tsx";
import { useLiveSong } from "../hooks/useLiveSong.ts";
import type { RehearsalStatePayload } from "../types/rehearsal.ts";
import type { SongDetail } from "../types/song.ts";
import type { SafeUser } from "../types/user.ts";

type LivePageView =
  { mode: "center"; variant: "muted" | "error"; message: string }
  | {
      mode: "live";
      song: SongDetail;
      user: SafeUser;
      rehearsalState: RehearsalStatePayload;
    };

function resolveLivePageView(params: {
  rehearsalState: RehearsalStatePayload | null;
  user: SafeUser | null;
  loading: boolean;
  song: SongDetail | null;
  loadError: string | null;
}): LivePageView {
  const { rehearsalState, user, loading, song, loadError } = params;

  if (!rehearsalState) {
    return { mode: "center", variant: "muted", message: "Loading…" };
  }
  if (rehearsalState.view !== "live" || !rehearsalState.songId) {
    return {
      mode: "center",
      variant: "muted",
      message: "Syncing with the session…",
    };
  }
  if (!user) {
    return { mode: "center", variant: "muted", message: "Loading…" };
  }
  if (loading && !song) {
    return { mode: "center", variant: "muted", message: "Loading song…" };
  }
  if (loadError || !song) {
    return {
      mode: "center",
      variant: "error",
      message: loadError ?? "Song unavailable.",
    };
  }
  return { mode: "live", song, user, rehearsalState };
}

export default function LivePage() {
  const { user } = useAuth();
  const {
    rehearsalState,
    emitAdminQuit,
    emitAdminToggleAutoScroll,
  } = useRehearsalSocket();

  const readyLive =
    rehearsalState != null &&
    rehearsalState.view === "live" &&
    rehearsalState.songId != null;

  const songId = rehearsalState?.songId ?? null;

  const { song, loading, loadError } = useLiveSong({
    songId,
    ready: readyLive && Boolean(user),
  });

  const view = resolveLivePageView({
    rehearsalState,
    user,
    loading,
    song,
    loadError,
  });

  switch (view.mode) {
    case "center":
      return (
        <LiveCenterMessage
          variant={view.variant === "error" ? "error" : "muted"}
          message={view.message}
        />
      );
    case "live": {
      const showChords = view.user.role !== "singer";
      const isAdmin = view.user.role === "admin";
      return (
        <div className="live-page" aria-label="Live rehearsal">
          <LiveSongHeader
            title={view.song.title}
            artist={view.song.artist}
            isAdmin={isAdmin}
            onQuit={() => emitAdminQuit()}
          />
          <LiveLyricsBody
            key={view.song.id}
            song={view.song}
            showChords={showChords}
            autoScrollActive={view.rehearsalState.autoScroll}
            autoScrollStartedAt={view.rehearsalState.autoScrollStartedAt ?? null}
            durationSec={view.song.durationSec ?? 180}
            serverTimeMs={view.rehearsalState.serverTimeMs}
          />
          <LiveAutoScrollBar
            autoScrollOn={view.rehearsalState.autoScroll}
            isAdmin={isAdmin}
            onToggle={() =>
              emitAdminToggleAutoScroll(!view.rehearsalState.autoScroll)
            }
          />
        </div>
      );
    }
  }
}
