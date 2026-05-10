import { load } from "cheerio";
import type { Element } from "domhandler";

export type ParsedTab4uTab = {
  title: string;
  artist: string;
  imageUrl?: string;
  lyrics: string[];
  chordsAndLyrics: string[];
};

export type Segment = { kind: "c" | "s"; text: string };

function normalizeWs(input: string): string {
  return input.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * Tab4u aligns chords over lyrics using runs of `&nbsp;` between `span.c_C` nodes.
 * Do not collapse spaces — Live relies on monospace column width matching the lyric line.
 */
function normalizeChordLineWs(input: string): string {
  let s = input.replace(/\u00a0/g, " ");
  s = s.replace(/[\t\n\r\f\v]+/g, " ");
  return s.trim();
}

type CheerioLoaded = ReturnType<typeof load>;

/** English Tab4u pages prepend fingering cheats ("D4*: xx0987") as `td.song`-only rows — not lyrics. */
function isChordFingeringLegendLine(text: string): boolean {
  return /\bxx\d+\b/i.test(text.trim());
}

/** Tab4u `span.titLine` or a short `td.song` line like `פזמון:`. */
function rowSectionLabel($: CheerioLoaded, row: Element): string | null {
  const $row = $(row);
  const $song = $row.find("td.song").first();
  if (!$song.length) {
    return null;
  }
  const tit = $song.find("span.titLine").first();
  if (tit.length) {
    return normalizeWs(tit.text());
  }
  const full = normalizeWs($song.text());
  if (!full || full.length > 48) {
    return null;
  }
  const hasChordTd = $row.find("td.chords, td.chords_en").length > 0;
  /** English-style rows sometimes put `chords_en` + `Bridge:` in the same `<tr>`. */
  if (hasChordTd) {
    if (
      /^solo\b/iu.test(full) ||
      /^סולו\b/u.test(full) ||
      /^bridge\b/iu.test(full) ||
      /^מעבר\b/u.test(full)
    ) {
      return full;
    }
    return null;
  }
  if (
    /:$/u.test(full) ||
    /^solo\b/iu.test(full) ||
    /^סולו\b/u.test(full) ||
    /^bridge\b/iu.test(full) ||
    /^מעבר\b/u.test(full)
  ) {
    return full;
  }
  return null;
}

function isSoloSectionLabel(label: string): boolean {
  const t = label.replace(/\u00a0/g, " ").trim();
  if (/^סולו\b/u.test(t)) {
    return true;
  }
  if (/^solo\b/iu.test(t)) {
    return true;
  }
  return false;
}

function isBridgeSectionLabel(label: string): boolean {
  const t = label.replace(/\u00a0/g, " ").trim();
  if (/^מעבר\b/u.test(t)) {
    return true;
  }
  if (/^bridge\b/iu.test(t)) {
    return true;
  }
  return false;
}

function collectSegments($: CheerioLoaded): Segment[] {
  const segments: Segment[] = [];
  let skippingSoloSection = false;
  /** Previous row's parent `<table>` — new table + consecutive chords must not merge across blocks. */
  let prevTableRef: Element | undefined;
  $("#songContentTPL tr").each((_i, row) => {
    const $row = $(row);
    const tableEl = $row.closest("table").get(0) as Element | undefined;
    try {
      if (skippingSoloSection) {
        const sectionLabel = rowSectionLabel($, row);
        if (sectionLabel !== null && !isSoloSectionLabel(sectionLabel)) {
          skippingSoloSection = false;
        } else {
          return;
        }
      }

      if ($row.find("td.tabs").length > 0) {
        return;
      }

      const chordTd = $row.find("td.chords, td.chords_en").first();
      const chordTextRaw = chordTd.length ? chordTd.text() : "";
      const chordText = chordTextRaw ? normalizeChordLineWs(chordTextRaw) : "";

      const songText = normalizeWs($row.find("td.song").text());
      const hasChordTd = $row.find("td.chords, td.chords_en").length > 0;

      if (!hasChordTd && isChordFingeringLegendLine(songText)) {
        return;
      }

      const sectionLabel = rowSectionLabel($, row);
      if (sectionLabel !== null) {
        if (isSoloSectionLabel(sectionLabel)) {
          segments.push({ kind: "c", text: "" }, { kind: "s", text: sectionLabel });
          skippingSoloSection = true;
          if (chordText) {
            pushChordRespectingTableBoundary(segments, chordText, prevTableRef, tableEl);
          }
          return;
        }
        if (isBridgeSectionLabel(sectionLabel)) {
          segments.push({ kind: "c", text: "" }, { kind: "s", text: sectionLabel });
          skippingSoloSection = false;
          if (chordText) {
            pushChordRespectingTableBoundary(segments, chordText, prevTableRef, tableEl);
          }
          return;
        }
        skippingSoloSection = false;
      }

      if (chordText) {
        pushChordRespectingTableBoundary(segments, chordText, prevTableRef, tableEl);
      }
      if (songText) {
        segments.push({ kind: "s", text: songText });
      }
    } finally {
      if (tableEl !== undefined) {
        prevTableRef = tableEl;
      }
    }
  });
  return segments;
}

/** Inserts an empty lyric segment when chord rows would straddle two different `<table>` elements (avoids collapse merging). */
function pushChordRespectingTableBoundary(
  segments: Segment[],
  chordText: string,
  prevTable: Element | undefined,
  tableEl: Element | undefined,
): void {
  const lastSeg = segments[segments.length - 1];
  if (
    lastSeg?.kind === "c" &&
    prevTable !== undefined &&
    tableEl !== undefined &&
    prevTable !== tableEl
  ) {
    segments.push({ kind: "s", text: "" });
  }
  segments.push({ kind: "c", text: chordText });
}

/** Merge consecutive rows of the same kind (intro often has chord row + chord row). */
export function collapseSegments(segments: Segment[]): Segment[] {
  const out: Segment[] = [];
  for (const seg of segments) {
    const last = out[out.length - 1];
    const joinWith = seg.kind === "s" ? "\n" : " ";
    if (last?.kind === seg.kind) {
      const chordSpacer =
        seg.kind === "c" &&
        (normalizeChordLineWs(last.text) === "" || normalizeChordLineWs(seg.text) === "");
      if (chordSpacer) {
        out.push({ kind: seg.kind, text: seg.text });
      } else {
        const merged = `${last.text}${joinWith}${seg.text}`;
        last.text = seg.kind === "c" ? normalizeChordLineWs(merged) : normalizeWs(merged);
      }
    } else {
      out.push({ kind: seg.kind, text: seg.text });
    }
  }
  return out;
}

/**
 * Walk collapsed segments into JaMoveo `chordsAndLyrics` (alternating chord line, lyric line).
 * Leading lyric sections (often “פתיחה:”) get an empty chord line above them.
 */
export function segmentsToChordLyricPairs(collapsed: Segment[]): string[] {
  const flat: string[] = [];
  let i = 0;
  while (i < collapsed.length && collapsed[i]?.kind === "s") {
    flat.push("", collapsed[i]?.text ?? "");
    i++;
  }
  while (i < collapsed.length) {
    if (collapsed[i]?.kind === "s") {
      flat.push("", collapsed[i]?.text ?? "");
      i++;
      continue;
    }
    const chordLine = collapsed[i]?.text ?? "";
    i++;
    let lyricLine = "";
    if (collapsed[i]?.kind === "s") {
      lyricLine = collapsed[i]?.text ?? "";
      i++;
    }
    flat.push(chordLine, lyricLine);
  }
  if (flat.length % 2 !== 0) {
    flat.push("");
  }
  return flat;
}

/** Title + performer from chord page markup (matches Tab4U desktop HTML circa 2026). */
function extractTitleArtist($: CheerioLoaded): { title: string; artist: string } {
  const artist = normalizeWs($(".song_block h1 .artistTitle").first().text());
  const h1clone = $(".song_block h1").first().clone();
  h1clone.find("a").remove();
  let head = normalizeWs(h1clone.text());
  head = head.replace(/^אקורדים לשיר\s+/u, "").replace(/\sשל\s*$/u, "").trim();

  let title = head;
  let outArtist = artist;

  const pageTitle = normalizeWs($("title").first().text()).split("|")[0]?.trim();
  const parts = pageTitle?.split(/\s-\s/).map((p) => p.trim()) ?? [];
  if ((!title || !outArtist) && parts.length >= 2) {
    const left = parts[0]?.replace(/^אקורדים לשיר\s+/u, "").trim() ?? "";
    const maybeArtist = parts[parts.length - 1]?.trim();
    title = title || left;
    outArtist = outArtist || maybeArtist;
  }

  if (!title) {
    title = "Imported song";
  }
  return { title, artist: outArtist || "" };
}

function extractArtistImage($: CheerioLoaded, canonicalBaseUrl: string): string | undefined {
  const bg = $(".song_block .artPicOnTop, .song_block span.artPicOnTop").first().attr("style") ?? "";
  const m = bg.match(/url\(\s*['"]?\/?([^'")]+)['"]?\s*\)/i);
  const rel = m?.[1]?.trim();
  if (!rel) {
    return undefined;
  }
  try {
    return new URL(rel, canonicalBaseUrl).href;
  } catch {
    return undefined;
  }
}

/** Parse fetched HTML from a canonical Tab4U `/tabs/songs/....html` page (`td.chords` Hebrew layout or `td.chords_en` + `td.song` alternating English layout). */
export function parseTab4uTabHtml(pageHtml: string, canonicalSongUrl: string): ParsedTab4uTab {
  const $ = load(pageHtml);
  const { title, artist } = extractTitleArtist($);
  const imageUrl = extractArtistImage($, canonicalSongUrl);
  const rawSegs = collectSegments($);
  if (rawSegs.length === 0) {
    throw new Error(
      "Could not parse any rows from #songContentTPL — wrong page type or Tab4U markup changed."
    );
  }

  const collapsed = collapseSegments(rawSegs);
  const chordsAndLyrics = segmentsToChordLyricPairs(collapsed);

  const lyricsOnly = collapsed
    .filter((s) => s.kind === "s")
    .map((s) => s.text.trim())
    .filter((t) => t.length > 0);
  if (lyricsOnly.length === 0) {
    throw new Error("Parsed song has empty lyrics.");
  }

  return {
    title,
    artist,
    ...(imageUrl ? { imageUrl } : {}),
    lyrics: lyricsOnly,
    chordsAndLyrics,
  };
}
