/**
 * The lyrics + chords document model.
 *
 * A chord is anchored to a lyric position by three values: the zero-based
 * `line`, the zero-based `column` within that line, and the `anchorText` — the
 * lyric substring the chord is attached to. When the lyrics change, every
 * chord is re-anchored by searching for its `anchorText` so it keeps sitting
 * above the syllable the author intended. A chord whose carrying text has been
 * deleted is kept in the document with `orphaned = true` so it can be
 * repositioned rather than silently lost.
 */

import type { Chord, Song } from "@/backend";

export interface ChordPlacement {
  /** Stable client-side id, e.g. `chord-3`. */
  id: string;
  /** Chord symbol, e.g. `Am`, `G7`, `D/F#`. */
  symbol: string;
  /** Zero-based lyric line index. */
  line: number;
  /** Zero-based character offset within the line. */
  column: number;
  /** The lyric substring the chord is attached to. */
  anchorText: string;
  /** True when the carrying text was deleted and the chord needs placement. */
  orphaned: boolean;
}

export interface ChordDocument {
  lyrics: string;
  chords: ChordPlacement[];
}

/** Split lyrics into lines, preserving empty lines and trailing breaks. */
export function splitLines(lyrics: string): string[] {
  return lyrics.split("\n");
}

/** Clamp a value into the inclusive range [min, max]. */
function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** The lyric line at `line`, or `""` when the index is out of range. */
function lineAt(lines: string[], line: number): string {
  return lines[line] ?? "";
}

/** Chords on `line`, sorted by column ascending. */
function chordsOnLine(doc: ChordDocument, line: number): ChordPlacement[] {
  return doc.chords
    .filter((chord) => chord.line === line)
    .sort((a, b) => a.column - b.column);
}

/**
 * Compute the anchor text for a chord placed at `line`/`column`: the lyric
 * substring from `column` up to the next chord on that line (or the line end),
 * trimmed. Falls back to the single character at `column`, then to `""`.
 */
function computeAnchorText(
  lines: string[],
  line: number,
  column: number,
  chords: ChordPlacement[],
  excludeId?: string,
): string {
  const text = lineAt(lines, line);
  const start = clamp(column, 0, text.length);
  const nextColumn = chords
    .filter(
      (chord) =>
        chord.line === line && chord.id !== excludeId && chord.column > start,
    )
    .reduce<number | null>(
      (min, chord) => (min === null || chord.column < min ? chord.column : min),
      null,
    );
  const end =
    nextColumn === null ? text.length : Math.min(nextColumn, text.length);
  const slice = text.slice(start, end).trim();
  if (slice !== "") return slice;
  return text.charAt(start);
}

/** The next free chord id for a document. */
export function nextChordId(doc: ChordDocument): string {
  let max = 0;
  for (const chord of doc.chords) {
    const match = /^chord-(\d+)$/.exec(chord.id);
    if (match) max = Math.max(max, Number(match[1]));
  }
  return `chord-${max + 1}`;
}

/**
 * Insert a chord at `line`/`column`, computing its anchor text. An existing
 * chord at the same line and column is replaced.
 */
export function placeChord(
  doc: ChordDocument,
  placement: { line: number; column: number; symbol: string },
): ChordDocument {
  const lines = splitLines(doc.lyrics);
  const line = clamp(placement.line, 0, Math.max(lines.length - 1, 0));
  const column = clamp(placement.column, 0, lineAt(lines, line).length);

  const existing = doc.chords.find(
    (chord) => chord.line === line && chord.column === column,
  );
  const anchorText = computeAnchorText(
    lines,
    line,
    column,
    doc.chords,
    existing?.id,
  );

  if (existing) {
    return {
      lyrics: doc.lyrics,
      chords: doc.chords.map((chord) =>
        chord.id === existing.id
          ? { ...chord, symbol: placement.symbol, anchorText, orphaned: false }
          : chord,
      ),
    };
  }

  const chord: ChordPlacement = {
    id: nextChordId(doc),
    symbol: placement.symbol,
    line,
    column,
    anchorText,
    orphaned: false,
  };
  return { lyrics: doc.lyrics, chords: [...doc.chords, chord] };
}

/** Move a chord to a new line/column, recomputing its anchor and clearing orphan. */
export function moveChord(
  doc: ChordDocument,
  id: string,
  target: { line: number; column: number },
): ChordDocument {
  const lines = splitLines(doc.lyrics);
  const line = clamp(target.line, 0, Math.max(lines.length - 1, 0));
  const column = clamp(target.column, 0, lineAt(lines, line).length);
  const anchorText = computeAnchorText(lines, line, column, doc.chords, id);

  return {
    lyrics: doc.lyrics,
    chords: doc.chords.map((chord) =>
      chord.id === id
        ? { ...chord, line, column, anchorText, orphaned: false }
        : chord,
    ),
  };
}

/** Change a chord's symbol, leaving its placement untouched. */
export function editChord(
  doc: ChordDocument,
  id: string,
  symbol: string,
): ChordDocument {
  return {
    lyrics: doc.lyrics,
    chords: doc.chords.map((chord) =>
      chord.id === id ? { ...chord, symbol } : chord,
    ),
  };
}

/** Remove a chord from the document. */
export function removeChord(doc: ChordDocument, id: string): ChordDocument {
  return {
    lyrics: doc.lyrics,
    chords: doc.chords.filter((chord) => chord.id !== id),
  };
}

/** Every start index of `needle` within `haystack`. */
function allIndicesOf(haystack: string, needle: string): number[] {
  if (needle === "") return [];
  const indices: number[] = [];
  let from = 0;
  while (from <= haystack.length) {
    const found = haystack.indexOf(needle, from);
    if (found === -1) break;
    indices.push(found);
    from = found + 1;
  }
  return indices;
}

/**
 * The occurrence ordinal of `anchorText` at `column` within `line`: how many
 * earlier occurrences of the same text start before `column`. This is derived
 * from the stored `line`/`column`/`anchorText` alone, so it survives a save and
 * reload without adding a field to the backend `Chord`.
 */
function occurrenceOrdinal(
  line: string,
  column: number,
  anchorText: string,
): number {
  if (anchorText === "") return 0;
  const starts = allIndicesOf(line, anchorText);
  let ordinal = 0;
  for (const start of starts) {
    if (start < column) ordinal += 1;
  }
  return ordinal;
}

/**
 * The start column of the `ordinal`-th occurrence of `anchorText` in `line`, or
 * `null` when the line has fewer occurrences. When the ordinal is out of range
 * the last occurrence is used so a chord never silently jumps to an earlier
 * occurrence of a repeated word.
 */
function occurrenceColumn(
  line: string,
  anchorText: string,
  ordinal: number,
): number | null {
  if (anchorText === "") return null;
  const starts = allIndicesOf(line, anchorText);
  if (starts.length === 0) return null;
  const index = clamp(ordinal, 0, starts.length - 1);
  return starts[index];
}

/**
 * The line index of the first line that differs between the previous and next
 * lyrics, or `null` when the two texts are identical. A line inserted above
 * existing lines makes this the insertion point; a line removed makes it the
 * removal point.
 */
function firstChangedLine(prev: string[], next: string[]): number | null {
  const limit = Math.min(prev.length, next.length);
  for (let line = 0; line < limit; line += 1) {
    if (prev[line] !== next[line]) return line;
  }
  if (prev.length !== next.length) return limit;
  return null;
}

/**
 * Re-anchor every chord after the lyrics change.
 *
 * A chord is bound to a specific occurrence of its `anchorText` on its line,
 * identified by the occurrence ordinal derived from its stored column. On an
 * edit:
 *
 * 1. Lines inserted or removed above a chord shift its line index by the same
 *    amount, so the chord follows its lyric line and keeps its column.
 * 2. On the (possibly shifted) line, the chord is re-found at the same
 *    occurrence ordinal of its anchor text — never the nearest absolute offset,
 *    so a line inserted above cannot pull it onto an earlier occurrence of a
 *    repeated word.
 * 3. If the anchor text is gone from that line, the chord is marked `orphaned`
 *    and kept in place rather than silently moved.
 */
export function reanchorLyrics(
  doc: ChordDocument,
  nextLyrics: string,
): ChordDocument {
  const lines = splitLines(nextLyrics);
  const prevLines = splitLines(doc.lyrics);
  const changedLine = firstChangedLine(prevLines, lines);
  const lineDelta = changedLine === null ? 0 : lines.length - prevLines.length;

  const chords = doc.chords.map((chord) => {
    const anchor = chord.anchorText;
    if (anchor === "") {
      return { ...chord, orphaned: true };
    }

    // Follow the lyric line when lines were inserted or removed above it.
    const shiftedLine =
      changedLine !== null && chord.line >= changedLine
        ? clamp(chord.line + lineDelta, 0, Math.max(lines.length - 1, 0))
        : chord.line;

    const prevLineText = lineAt(prevLines, chord.line);
    const ordinal = occurrenceOrdinal(prevLineText, chord.column, anchor);

    const nextLineText = lineAt(lines, shiftedLine);
    const column = occurrenceColumn(nextLineText, anchor, ordinal);
    if (column === null) {
      return { ...chord, line: shiftedLine, orphaned: true };
    }
    return { ...chord, line: shiftedLine, column, orphaned: false };
  });

  return { lyrics: nextLyrics, chords };
}

/**
 * Given a lyric line and a character column, return the visual row and the
 * column within that row for a fixed character grid. Used to render the chord
 * lane above the wrapped row. Pure and testable.
 */
export function layoutPosition(
  line: string,
  column: number,
  columnsPerRow: number,
): { row: number; column: number } {
  const width = Math.max(1, Math.floor(columnsPerRow));
  const safeColumn = clamp(column, 0, line.length);
  return {
    row: Math.floor(safeColumn / width),
    column: safeColumn % width,
  };
}

/**
 * Re-anchor chords after a layout change. Placement is stored in lyric
 * coordinates, so wrapping and resizing never move a chord; this returns the
 * document unchanged and exists as the explicit hook for the chord lane.
 */
export function reanchorOnWrap(doc: ChordDocument): ChordDocument {
  return doc;
}

/** Convert a document's chords to the backend `Chord` shape. */
export function toBackendChords(doc: ChordDocument): Chord[] {
  return doc.chords.map((chord, index) => ({
    id: BigInt(index + 1),
    symbol: chord.symbol,
    line: BigInt(chord.line),
    column: BigInt(chord.column),
    anchorText: chord.anchorText,
    orphaned: chord.orphaned,
  }));
}

/** Build a document from a backend song, giving each chord a string id. */
export function fromBackendChords(song: Song): ChordDocument {
  const chords: ChordPlacement[] = song.chords.map((chord, index) => ({
    id: `chord-${index + 1}`,
    symbol: chord.symbol,
    line: Number(chord.line),
    column: Number(chord.column),
    anchorText: chord.anchorText,
    orphaned: chord.orphaned,
  }));
  return { lyrics: song.lyrics, chords };
}

/** True when two documents are structurally equal (used for dirty checks). */
export function documentsEqual(a: ChordDocument, b: ChordDocument): boolean {
  if (a.lyrics !== b.lyrics) return false;
  if (a.chords.length !== b.chords.length) return false;
  return a.chords.every((chord, index) => {
    const other = b.chords[index];
    return (
      chord.id === other.id &&
      chord.symbol === other.symbol &&
      chord.line === other.line &&
      chord.column === other.column &&
      chord.anchorText === other.anchorText &&
      chord.orphaned === other.orphaned
    );
  });
}

/** Chords on a given line, sorted by column, for the chord lane renderer. */
export function chordsForLine(
  doc: ChordDocument,
  line: number,
): ChordPlacement[] {
  return chordsOnLine(doc, line);
}
