/** List row from `GET /api/songs/search` — mirrors `SongListItem` on the server. */
export type SongListItem = {
  id: string;
  title: string;
  artist: string;
  imageUrl?: string;
};

export type SongsSearchResponse = {
  songs: SongListItem[];
};

/** Full song from `GET /api/songs/:id` — lyrics for singers; full score in `chordsAndLyrics`. */
export type SongDetail = SongListItem & {
  durationSec?: number;
  lyrics: string[];
  chordsAndLyrics: string[];
};

export type SongDetailHttpResponse = {
  song: SongDetail;
};
