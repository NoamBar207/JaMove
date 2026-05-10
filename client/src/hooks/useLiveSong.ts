import { useEffect, useState } from "react";
import api, { apiErrorMessage } from "../lib/api.ts";
import type { SongDetail, SongDetailHttpResponse } from "../types/song.ts";

export function useLiveSong(options: {
  songId: string | null;
  /** When false, clears song and skips fetch (route guard / syncing). */
  ready: boolean;
}) {
  const { songId, ready } = options;
  const [song, setSong] = useState<SongDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready || !songId) {
      setSong(null);
      setLoadError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    void (async () => {
      try {
        const { data } = await api.get<SongDetailHttpResponse>(
          `/api/songs/${encodeURIComponent(songId)}`
        );
        if (!cancelled) {
          setSong(data.song);
          setLoadError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setSong(null);
          setLoadError(apiErrorMessage(err));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [songId, ready]);

  return { song, loading, loadError };
}
