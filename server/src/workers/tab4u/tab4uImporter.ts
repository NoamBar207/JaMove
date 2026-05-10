import { ImportedSong } from "../../models/ImportedSong.ts";
import { parseTab4uTabHtml } from "./parseTab4uTabHtml.ts";
import {
  canonicalTab4uHttpsUrl,
  jamoveoImportedIdFromTab4uUrl,
  tab4uNumericSongId,
} from "./tab4uUrl.ts";

/** Max URLs per HTTP request — limits load on Tab4U and request time. */
export const TAB4U_ADMIN_IMPORT_BATCH_MAX = 25;

export function tab4uImportUserAgent(): string {
  return (
    process.env.TAB4U_IMPORT_USER_AGENT ??
    "JaMoveoImporter/1.0 (private rehearsal catalog import; contact site owner for API access)"
  );
}

export async function fetchTab4uHtml(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: {
      "User-Agent": tab4uImportUserAgent(),
      Accept: "text/html,application/xhtml+xml",
    },
    redirect: "follow",
  });
  if (!res.ok) {
    throw new Error(`GET ${url} failed: ${res.status} ${res.statusText}`);
  }
  return res.text();
}

export type Tab4uImportRow = {
  url: string;
  ok: boolean;
  jamoveoId?: string;
  title?: string;
  artist?: string;
  error?: string;
};

/** Upserts one Tab4u song URL into `ImportedSong` (mongoose must already be connected). */
export async function importTab4uSongToMongo(rawUrl: string): Promise<Tab4uImportRow> {
  try {
    const canon = canonicalTab4uHttpsUrl(rawUrl);
    const jamoveoId = jamoveoImportedIdFromTab4uUrl(canon);
    if (!jamoveoId) {
      return {
        url: rawUrl,
        ok: false,
        error: "Expected a Tab4U /tabs/songs/{numericId}_*.html URL on tab4u.com",
      };
    }

    const html = await fetchTab4uHtml(canon);
    const parsed = parseTab4uTabHtml(html, canon);
    await ImportedSong.findOneAndUpdate(
      { jamoveoId },
      {
        jamoveoId,
        title: parsed.title,
        artist: parsed.artist,
        lyrics: parsed.lyrics,
        chordsAndLyrics: parsed.chordsAndLyrics,
        sourceUrl: canon,
        fetchedAt: new Date(),
        externalTab4uSongId: tab4uNumericSongId(canon) ?? undefined,
        ...(parsed.imageUrl ? { imageUrl: parsed.imageUrl } : {}),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return {
      url: canon,
      ok: true,
      jamoveoId,
      title: parsed.title,
      artist: parsed.artist,
    };
  } catch (e) {
    return {
      url: rawUrl,
      ok: false,
      error: e instanceof Error ? e.message : String(e),
    };
  }
}

export function normalizeTab4uUrlInput(body: unknown): string[] | null {
  if (body === null || typeof body !== "object") {
    return null;
  }
  const o = body as Record<string, unknown>;
  const out: string[] = [];
  if (typeof o.url === "string" && o.url.trim()) {
    out.push(o.url.trim());
  }
  if (Array.isArray(o.urls)) {
    for (const x of o.urls) {
      if (typeof x === "string" && x.trim()) {
        out.push(x.trim());
      }
    }
  }
  return [...new Set(out)];
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

export async function importTab4uUrlsSequential(
  urls: string[],
  delayMs: number,
): Promise<Tab4uImportRow[]> {
  const rows: Tab4uImportRow[] = [];
  for (let i = 0; i < urls.length; i++) {
    rows.push(await importTab4uSongToMongo(urls[i] ?? ""));
    if (delayMs > 0 && i < urls.length - 1) {
      await sleep(delayMs);
    }
  }
  return rows;
}
