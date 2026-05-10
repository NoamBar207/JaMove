import { readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const serverRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const songsPath = join(serverRoot, "data", "songs.json");

export type SongRecord = {
  id: string;
  title: string;
  artist: string;
  imageUrl?: string;
  /** Target length in seconds (drives live auto-scroll over the full score). */
  durationSec?: number;
  lyrics: string[];
  /** Flat score: chord rows and lyric rows in performance order (spacing matters). */
  chordsAndLyrics: string[];
};

export type SongListItem = Pick<SongRecord, "id" | "title" | "artist" | "imageUrl">;

let cached: SongRecord[] | null = null;

function assertSongShape(raw: unknown): SongRecord[] {
  if (!Array.isArray(raw)) {
    throw new Error("songs.json must be a JSON array");
  }
  const songs: SongRecord[] = [];
  for (let i = 0; i < raw.length; i++) {
    const row = raw[i] as Record<string, unknown>;
    const id = typeof row.id === "string" ? row.id : "";
    const title =
      typeof row.title === "string"
        ? row.title
        : typeof row.songName === "string"
          ? row.songName
          : "";
    const artist = typeof row.artist === "string" ? row.artist : "";
    let imageUrl =
      typeof row.imageUrl === "string" && row.imageUrl.trim().length > 0
        ? row.imageUrl.trim()
        : undefined;
    if (imageUrl === undefined && typeof row.image === "string" && row.image.trim().length > 0) {
      imageUrl = row.image.trim();
    }
    const lyrics = Array.isArray(row.lyrics)
      ? row.lyrics.filter((l): l is string => typeof l === "string")
      : [];
    const chordsAndLyrics = Array.isArray(row.chordsAndLyrics)
      ? row.chordsAndLyrics.filter((l): l is string => typeof l === "string")
      : [];
    if (!id || !title) {
      throw new Error(`songs.json[${i}]: id and title are required`);
    }
    if (lyrics.length === 0) {
      throw new Error(`songs.json[${i}] (${id}): lyrics must be a non-empty array`);
    }
    if (chordsAndLyrics.length === 0) {
      throw new Error(`songs.json[${i}] (${id}): chordsAndLyrics must be a non-empty array`);
    }
    const durationRaw = row.durationSec;
    const durationSec =
      typeof durationRaw === "number" &&
      Number.isFinite(durationRaw) &&
      durationRaw > 0
        ? durationRaw
        : undefined;
    songs.push({
      id,
      title,
      artist,
      imageUrl,
      lyrics,
      chordsAndLyrics,
      ...(durationSec !== undefined ? { durationSec } : {}),
    });
  }
  return songs;
}

export function loadSongCatalog(): SongRecord[] {
  if (cached) {
    return cached;
  }
  const text = readFileSync(songsPath, "utf8");
  cached = assertSongShape(JSON.parse(text) as unknown);
  return cached;
}

export function toListItem(song: SongRecord): SongListItem {
  return {
    id: song.id,
    title: song.title,
    artist: song.artist,
    ...(song.imageUrl !== undefined ? { imageUrl: song.imageUrl } : {}),
  };
}

export function searchSongs(query: string): SongListItem[] {
  const catalog = loadSongCatalog();
  const q = query.trim().toLowerCase();
  if (!q) {
    return [...catalog]
      .sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: "base" }))
      .map(toListItem);
  }
  return catalog
    .filter(
      (s) =>
        s.title.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q)
    )
    .map(toListItem);
}

export function getSongById(id: string): SongRecord | undefined {
  return loadSongCatalog().find((s) => s.id === id);
}
