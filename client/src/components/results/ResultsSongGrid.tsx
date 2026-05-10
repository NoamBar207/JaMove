import type { SongListItem } from "../../types/song.ts";

type Props = {
  songs: SongListItem[];
  onSelectSong: (songId: string) => void;
};

export function ResultsSongGrid({ songs, onSelectSong }: Props) {
  return (
    <ul className="results-grid">
      {songs.map((song) => (
        <li key={song.id}>
          <button
            type="button"
            className="results-card"
            onClick={() => onSelectSong(song.id)}
          >
            <span className="results-card-image-wrap">
              {song.imageUrl ? (
                <img
                  src={song.imageUrl}
                  alt=""
                  className="results-card-image"
                  loading="lazy"
                />
              ) : (
                <span className="results-card-placeholder" aria-hidden>
                  ♪
                </span>
              )}
            </span>
            <span className="results-card-text">
              <span className="results-card-title">{song.title}</span>
              <span className="muted small results-card-artist">{song.artist}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
