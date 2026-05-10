import { useEffect, useState } from "react";
import api, { apiErrorMessage } from "../lib/api.ts";
import type { SongListItem, SongsSearchResponse } from "../types/song.ts";

type Args = {
  query: string;
  /** Only fetch when rehearsal is in the `results` step. */
  ready: boolean;
};

export function useResultsSearch({ query, ready }: Args) {
  const [songs, setSongs] = useState<SongListItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) {
      setSongs(null);
      setLoadError(null);
      return;
    }

    let cancelled = false;
    setLoadError(null);

    void (async () => {
      try {
        setSongs(null);
        const { data } = await api.get<SongsSearchResponse>("/api/songs/search", {
          params: query ? { q: query } : {},
        });
        if (!cancelled) setSongs(data.songs);
      } catch (e) {
        if (!cancelled) {
          setSongs([]);
          setLoadError(apiErrorMessage(e, "Search failed"));
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [query, ready]);

  const loading = ready && songs === null && !loadError;

  return { songs, loadError, loading };
}
