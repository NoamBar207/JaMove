import {
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useLiveAutoScroll } from "../../hooks/useLiveAutoScroll.ts";
import type { SongDetail } from "../../types/song.ts";

/** `chordsAndLyrics` is chord line, lyric line, chord line, lyric line, … */
function chordLyricPairs(lines: string[]): { chord?: string; lyric?: string }[] {
  const pairs: { chord?: string; lyric?: string }[] = [];
  for (let i = 0; i < lines.length; i += 2) {
    pairs.push({
      chord: lines[i],
      lyric: lines[i + 1],
    });
  }
  return pairs;
}

/**
 * Split one chord + lyric pair into multiple visual rows at the same monospace
 * columns so chord symbols stay over the right syllables.
 */
export function splitAlignedChordLyricRows(
  chord: string,
  lyric: string,
  cols: number,
): { chord: string; lyric: string }[] {
  if (cols < 12) {
    return [{ chord, lyric }];
  }
  const n = Math.max(chord.length, lyric.length);
  if (n === 0) {
    return [{ chord: "", lyric: "" }];
  }
  const c = chord.padEnd(n, " ");
  const l = lyric.padEnd(n, " ");
  const rows: { chord: string; lyric: string }[] = [];
  for (let i = 0; i < n; i += cols) {
    rows.push({
      chord: c.slice(i, i + cols),
      lyric: l.slice(i, i + cols),
    });
  }
  return rows;
}

export function LiveLyricsBody({
  song,
  showChords,
  autoScrollActive,
  autoScrollStartedAt,
  durationSec,
  serverTimeMs,
}: {
  song: SongDetail;
  showChords: boolean;
  autoScrollActive: boolean;
  autoScrollStartedAt: number | null;
  durationSec: number;
  serverTimeMs: number | undefined;
}) {
  const scrollElRef = useRef<HTMLDivElement | null>(null);
  useLiveAutoScroll(
    scrollElRef,
    autoScrollActive,
    song.id,
    autoScrollStartedAt,
    durationSec,
    serverTimeMs,
  );

  const fitOuterRef = useRef<HTMLDivElement | null>(null);
  const fitInnerRef = useRef<HTMLDivElement | null>(null);
  const charMeasureRef = useRef<HTMLSpanElement | null>(null);
  const wrapColsRef = useRef(48);
  const [wrapCols, setWrapCols] = useState(48);

  const chordsLinesKey = showChords ? song.chordsAndLyrics.join("\0") : "";

  useLayoutEffect(() => {
    if (!showChords) {
      wrapColsRef.current = 48;
      setWrapCols(48);
      return;
    }

    const outer = fitOuterRef.current;
    const inner = fitInnerRef.current;
    if (!outer || !inner) return;

    wrapColsRef.current = wrapCols;

    function measure() {
      const o = fitOuterRef.current;
      const i = fitInnerRef.current;
      const ruler = charMeasureRef.current;
      if (!o || !i) return;

      const charRect = ruler?.getBoundingClientRect();
      const charW = charRect && charRect.width > 0 ? charRect.width : null;
      const cw = o.clientWidth;
      let nextCols = 48;
      if (charW != null && cw > 0) {
        nextCols = Math.max(12, Math.min(200, Math.floor((cw - 2) / charW)));
      }

      const prevCols = wrapColsRef.current;
      if (Math.abs(nextCols - prevCols) >= 2) {
        wrapColsRef.current = nextCols;
        setWrapCols(nextCols);
      }
    }

    measure();
    void document.fonts?.ready?.then(() => measure());

    const ro = new ResizeObserver(measure);
    ro.observe(outer);
    return () => ro.disconnect();
  }, [showChords, song.id, chordsLinesKey, wrapCols]);

  return (
    <div
      ref={scrollElRef}
      className="live-page-scroll"
      tabIndex={0}
      role="region"
      aria-label="Lyrics"
    >
      {showChords ? (
        <div ref={fitOuterRef} className="live-chords-fit-outer">
          <span
            ref={charMeasureRef}
            className="live-chords-char-ruler"
            aria-hidden
          >
            M
          </span>
          <div ref={fitInnerRef} className="live-chords-fit-inner">
            <div className="live-page-lines live-page-lines--chords">
              {chordLyricPairs(song.chordsAndLyrics).map((pair, idx) => {
                const rows = splitAlignedChordLyricRows(
                  pair.chord ?? "",
                  pair.lyric ?? "",
                  wrapCols,
                );
                return (
                  <div
                    key={`${song.id}-P${idx}`}
                    className="live-chord-lyric-block"
                  >
                    {rows.map((row, ridx) => (
                      <div
                        key={`${song.id}-P${idx}-R${ridx}`}
                        className={
                          ridx > 0
                            ? "live-chord-lyric-pair live-chord-lyric-pair--wrap"
                            : "live-chord-lyric-pair"
                        }
                      >
                        <div className="live-chord-lyric-pair-inner">
                          <div className="live-chord-lyrics-chord">{row.chord}</div>
                          <div className="live-chord-lyrics-lyric">{row.lyric}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="live-page-lines">
          {song.lyrics.map((line, idx) => (
            <div key={`${song.id}-L${idx}`} className="live-line">
              <div className="live-lyric">{line}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
