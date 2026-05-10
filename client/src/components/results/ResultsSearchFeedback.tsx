import type { SongListItem } from "../../types/song.ts";

type Props = {
  loadError: string | null;
  loading: boolean;
  songs: SongListItem[] | null;
  query: string;
};

/** Single place for error / busy / empty copy; priority: error → loading → no hits. */
export function ResultsSearchFeedback({
  loadError,
  loading,
  songs,
  query,
}: Props) {
  if (loadError) {
    return <p className="form-error">{loadError}</p>;
  }
  if (loading) {
    return <p className="muted lead">Searching…</p>;
  }
  if (songs && songs.length === 0 && query) {
    return <p className="muted lead">No songs match that search.</p>;
  }
  return null;
}
