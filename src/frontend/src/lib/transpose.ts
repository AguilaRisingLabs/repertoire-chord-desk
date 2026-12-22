/**
 * Semitone transposition of chord symbols.
 *
 * Roots and slash basses are transposed independently while the quality text
 * is preserved exactly. Accidentals follow a fixed preference table: sharp
 * spellings by default, flat spellings when the input root already used a flat
 * (so flat-key charts stay flat). Non-chord text is returned unchanged.
 */

import { type ChordParts, formatChord, parseChord } from "@/lib/chords";

/** Chromatic pitch classes for sharp and flat spellings, index 0 = C. */
const SHARP_NAMES = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
] as const;

const FLAT_NAMES = [
  "C",
  "Db",
  "D",
  "Eb",
  "E",
  "F",
  "Gb",
  "G",
  "Ab",
  "A",
  "Bb",
  "B",
] as const;

/** Pitch class of each natural note letter. */
const LETTER_PITCH: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

/** Convert a note name such as `F#` or `Bb` to a pitch class 0–11. */
function noteToPitch(note: string): number {
  const letter = note.charAt(0).toUpperCase();
  const accidental = note.slice(1);
  let pitch = LETTER_PITCH[letter] ?? 0;
  if (accidental === "#") pitch += 1;
  if (accidental === "b") pitch -= 1;
  return ((pitch % 12) + 12) % 12;
}

/** Wrap a semitone offset into the 0–11 range. */
function wrapPitch(pitch: number): number {
  return ((pitch % 12) + 12) % 12;
}

/** Transpose a single note name by `semitones`, honouring `preferFlats`. */
function transposeNote(
  note: string,
  semitones: number,
  preferFlats: boolean,
): string {
  const table = preferFlats ? FLAT_NAMES : SHARP_NAMES;
  return table[wrapPitch(noteToPitch(note) + semitones)];
}

/** Transpose parsed chord parts, keeping the quality text untouched. */
function transposeParts(parts: ChordParts, semitones: number): ChordParts {
  const preferFlats = parts.root.includes("b");
  return {
    root: transposeNote(parts.root, semitones, preferFlats),
    quality: parts.quality,
    bass: parts.bass ? transposeNote(parts.bass, semitones, preferFlats) : null,
  };
}

/**
 * Transpose a chord symbol by `semitones`. Up two semitones gives C→D, Am→Bm,
 * G7→A7, and D/F#→E/G#. Text that is not a chord is returned unchanged.
 */
export function transposeChord(symbol: string, semitones: number): string {
  const parts = parseChord(symbol);
  if (!parts) return symbol;
  return formatChord(transposeParts(parts, semitones));
}

/** Transpose every chord symbol in an array, preserving order. */
export function transposeChords(
  symbols: string[],
  semitones: number,
): string[] {
  return symbols.map((symbol) => transposeChord(symbol, semitones));
}
