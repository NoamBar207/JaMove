import mongoose from "mongoose";

/** Mongo-backed catalog rows (worker-imported); same payload shape as `songs.json` plus provenance. */
export interface IImportedSong {
  /** Stable JaMoveo id, e.g. `tab4u:4470` */
  jamoveoId: string;
  title: string;
  artist: string;
  imageUrl?: string;
  durationSec?: number;
  lyrics: string[];
  chordsAndLyrics: string[];
  sourceUrl: string;
  fetchedAt: Date;
  /** Tab4U numeric song id parsed from canonical URL path */
  externalTab4uSongId?: string;
}

const importedSongSchema = new mongoose.Schema<IImportedSong>(
  {
    jamoveoId: { type: String, required: true, unique: true, trim: true, maxlength: 160 },
    title: { type: String, required: true, trim: true, maxlength: 320 },
    artist: { type: String, required: true, trim: true, maxlength: 320 },
    imageUrl: { type: String, required: false, trim: true, maxlength: 2000 },
    durationSec: { type: Number, required: false, min: 1, max: 7200 },
    lyrics: { type: [String], required: true },
    chordsAndLyrics: { type: [String], required: true },
    sourceUrl: { type: String, required: true, unique: true, trim: true, maxlength: 2000 },
    fetchedAt: { type: Date, required: true },
    externalTab4uSongId: { type: String, required: false, trim: true, maxlength: 32 },
  },
  { timestamps: false }
);

export const ImportedSong = mongoose.model<IImportedSong>(
  "ImportedSong",
  importedSongSchema
);
