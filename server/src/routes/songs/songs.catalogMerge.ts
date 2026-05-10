import mongoose from "mongoose";
import type { HydratedDocument } from "mongoose";
import { ImportedSong, type IImportedSong } from "../../models/ImportedSong.ts";
import {
  type SongRecord,
  type SongListItem,
  getSongById,
  searchSongs,
} from "./songs.helpers.ts";

function mongoOnline(): boolean {
  return mongoose.connection.readyState === 1;
}

function escapeRegex(q: string): string {
  return q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function importedToSongRecord(doc: HydratedDocument<IImportedSong> | IImportedSong): SongRecord {
  const out: SongRecord = {
    id: doc.jamoveoId,
    title: doc.title,
    artist: doc.artist,
    lyrics: [...doc.lyrics],
    chordsAndLyrics: [...doc.chordsAndLyrics],
  };
  if (doc.imageUrl) {
    out.imageUrl = doc.imageUrl;
  }
  if (doc.durationSec != null && Number.isFinite(doc.durationSec) && doc.durationSec > 0) {
    out.durationSec = doc.durationSec;
  }
  return out;
}

function importedToListItem(
  row: Pick<IImportedSong, "jamoveoId" | "title" | "artist" | "imageUrl">
): SongListItem {
  const item: SongListItem = {
    id: row.jamoveoId,
    title: row.title,
    artist: row.artist,
  };
  if (row.imageUrl) {
    item.imageUrl = row.imageUrl;
  }
  return item;
}

/** JSON catalog first, then Mongo imports (all when q empty, filtered when q non-empty); no duplicate ids. */
export async function searchSongsCatalog(query: string): Promise<SongListItem[]> {
  const jsonPart = searchSongs(query);
  if (!mongoOnline()) {
    return jsonPart;
  }
  const q = query.trim();
  const mongoRows = await ImportedSong.find(
    q
      ? {
          $or: [
            { title: new RegExp(escapeRegex(q), "i") },
            { artist: new RegExp(escapeRegex(q), "i") },
          ],
        }
      : {}
  )
    .select("jamoveoId title artist imageUrl")
    .limit(120)
    .lean()
    .exec();

  const seen = new Set(jsonPart.map((s) => s.id));
  const appended: SongListItem[] = [];
  for (const row of mongoRows) {
    if (!seen.has(row.jamoveoId)) {
      seen.add(row.jamoveoId);
      appended.push(importedToListItem(row));
    }
  }
  return [...jsonPart, ...appended];
}

/** Curated JSON wins on id collision; otherwise resolve from `ImportedSong`. */
export async function getSongByIdCatalog(id: string): Promise<SongRecord | undefined> {
  const fromJson = getSongById(id);
  if (fromJson) {
    return fromJson;
  }
  if (!mongoOnline()) {
    return undefined;
  }
  const doc = await ImportedSong.findOne({ jamoveoId: id }).exec();
  if (!doc) {
    return undefined;
  }
  return importedToSongRecord(doc);
}
