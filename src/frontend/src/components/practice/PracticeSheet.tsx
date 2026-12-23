import {
  type ChordDocument,
  type ChordPlacement,
  chordsForLine,
  fromBackendChords,
  layoutPosition,
  splitLines,
} from "@/lib/chordDocument";
import { type Song, readinessLabel } from "@/lib/songs";
import { useEffect, useMemo, useRef, useState } from "react";

/** Fallback character cell width in pixels, used before the font is measured. */
const FALLBACK_CELL_WIDTH = 8.4;
/** Minimum columns per visual row before a lyric line wraps. */
const MIN_COLUMNS = 24;
/** Minimum width of the sheet surface, in pixels. */
const MIN_WIDTH = 320;
/** Line height of the lyric text, in pixels (matches leading-[1.6] at 16px). */
const LINE_HEIGHT = 25.6;
/** Height reserved above each lyric line for its chord row, in pixels. */
const CHORD_ROW_HEIGHT = 22;

/** Readiness pill class per backend value, using the Stage 3 tokens. */
const READINESS_CLASS: Record<string, string> = {
  learning: "readiness-learning",
  rehearsing: "readiness-rehearsing",
  readyToPerform: "readiness-ready",
};

interface PracticeSheetProps {
  song: Song;
}

/**
 * The read-only practice sheet: title, artist and readiness, then the lyrics
 * with chords sitting above their intended words on the same fixed monospace
 * character grid the editor uses. Each lyric line is a block of one chord row
 * plus its wrapped lyric rows, so a chord stays above its syllable through
 * wrapping and resizing, intentional blank lines keep their height, and no
 * space accumulates above the first lyric line. There are no editing controls.
 */
export function PracticeSheet({ song }: PracticeSheetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const [columnsPerRow, setColumnsPerRow] = useState(72);

  const document: ChordDocument = useMemo(
    () => fromBackendChords(song),
    [song],
  );
  const lines = useMemo(() => splitLines(document.lyrics), [document.lyrics]);
  const lineIds = useMemo(() => {
    let offset = 0;
    return lines.map((text) => {
      const id = `line-${offset}`;
      offset += text.length + 1;
      return id;
    });
  }, [lines]);

  // Measure the monospace cell width and recompute the grid on resize so the
  // chord row and lyric text wrap together at the same column at every width.
  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const measure = () => {
      const span = measureRef.current;
      const cellWidth =
        span && span.offsetWidth > 0 ? span.offsetWidth : FALLBACK_CELL_WIDTH;
      const width = Math.max(element.clientWidth, MIN_WIDTH);
      setColumnsPerRow(Math.max(MIN_COLUMNS, Math.floor(width / cellWidth)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    if (globalThis.document.fonts) {
      void globalThis.document.fonts.ready.then(measure);
    }
    return () => observer.disconnect();
  }, []);

  function rowsForLine(line: number): number {
    const length = (lines[line] ?? "").length;
    return Math.max(1, Math.floor(length / columnsPerRow) + 1);
  }

  function laneForLine(line: number): {
    chord: ChordPlacement;
    row: number;
    column: number;
  }[] {
    return chordsForLine(document, line).map((chord) => {
      const position = layoutPosition(
        lines[line] ?? "",
        chord.column,
        columnsPerRow,
      );
      return { chord, row: position.row, column: position.column };
    });
  }

  const hasArtist = song.artist.trim() !== "";
  const readinessClass =
    READINESS_CLASS[song.readiness] ?? READINESS_CLASS.learning;
  const hasLyrics = document.lyrics.trim() !== "";

  return (
    <article
      data-ocid="practice.sheet"
      className="rounded-lg border border-border bg-card p-6 shadow-subtle sm:p-8"
    >
      <header className="border-b border-border pb-5">
        <p className="label-eyebrow">Practice sheet</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          {song.title}
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p className="text-sm text-muted-foreground">
            {hasArtist ? song.artist : "No artist or composer"}
          </p>
          <span
            data-ocid="practice.readiness"
            className={`readiness-pill ${readinessClass}`}
          >
            {readinessLabel(song.readiness)}
          </span>
        </div>
      </header>

      <div ref={containerRef} className="relative mt-6">
        <span
          ref={measureRef}
          aria-hidden="true"
          className="chord-grid invisible absolute top-0 left-0 h-0"
          style={{ width: "1ch" }}
        >
          0
        </span>

        {hasLyrics ? (
          <div className="chord-grid select-text">
            {lineIds.map((lineId, line) => {
              const lane = laneForLine(line);
              const rows = rowsForLine(line);
              return (
                <div
                  key={lineId}
                  data-ocid={`practice.line.${line + 1}`}
                  className="relative"
                  style={{
                    height: `${CHORD_ROW_HEIGHT + rows * LINE_HEIGHT}px`,
                  }}
                >
                  {lane.map(({ chord, row, column }) => (
                    <span
                      key={chord.id}
                      data-ocid={`practice.chord.${chord.id}`}
                      className="absolute whitespace-nowrap text-sm font-semibold leading-none text-chord-symbol"
                      style={{
                        top: `${row * LINE_HEIGHT}px`,
                        left: `${column}ch`,
                      }}
                    >
                      {chord.symbol}
                    </span>
                  ))}
                  <p
                    className="lyrics-preserve absolute inset-x-0 m-0 text-base leading-[1.6] text-foreground"
                    style={{ top: `${CHORD_ROW_HEIGHT}px` }}
                  >
                    {(lines[line] ?? "") === "" ? "\u00A0" : lines[line]}
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <p
            data-ocid="practice.lyrics_empty_state"
            className="rounded-md border border-dashed border-border bg-muted/40 px-4 py-6 text-center text-sm text-muted-foreground"
          >
            This song has no lyrics yet.
          </p>
        )}
      </div>
    </article>
  );
}
