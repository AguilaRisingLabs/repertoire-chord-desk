/**
 * Chord symbol parsing and formatting.
 *
 * A chord symbol is split into three parts: the root note (letter + optional
 * accidental), the quality suffix (everything between the root and a slash,
 * e.g. `m7`, `maj7`, `sus4`, `add9`, `13`), and an optional slash bass note.
 * Parsing is deliberately permissive about quality text so that unusual but
 * valid spellings survive a round trip unchanged.
 */

export interface ChordParts {
  /** Root note, e.g. `C`, `F#`, `Bb`. */
  root: string;
  /** Quality suffix exactly as written, e.g. `m7`, `maj7`, `sus4`, `""`. */
  quality: string;
  /** Slash bass note, e.g. `F#` in `D/F#`, or null when there is no slash. */
  bass: string | null;
}

const NOTE_LETTERS = "ABCDEFG";
const ACCIDENTALS = "#b";

/** A single note token: a letter A–G followed by at most one accidental. */
const NOTE_PATTERN = /^[A-Ga-g][#b]?$/;

/** Quality text: letters, digits, and the common chord punctuation. */
const QUALITY_PATTERN = /^[A-Za-z0-9#b+\-()°øΔ]*$/;

/** True when `token` is a well-formed note name such as `C`, `F#`, or `Bb`. */
export function isNoteName(token: string): boolean {
  return NOTE_PATTERN.test(token);
}

/**
 * Parse a chord symbol into its parts, or return null when the symbol is not a
 * recognisable chord. Handles plain triads (`C`, `Am`), sevenths (`G7`,
 * `Cmaj7`), extended and altered qualities (`sus4`, `add9`, `6`, `9`, `11`,
 * `13`), and slash chords (`D/F#`).
 */
export function parseChord(symbol: string): ChordParts | null {
  const trimmed = symbol.trim();
  if (trimmed === "") return null;

  const slashIndex = trimmed.indexOf("/");
  const head = slashIndex === -1 ? trimmed : trimmed.slice(0, slashIndex);
  const bassRaw = slashIndex === -1 ? null : trimmed.slice(slashIndex + 1);

  if (head.length === 0) return null;

  const root = head.slice(
    0,
    head.length >= 2 && ACCIDENTALS.includes(head[1]) ? 2 : 1,
  );
  if (!isNoteName(root)) return null;

  const quality = head.slice(root.length);
  if (!QUALITY_PATTERN.test(quality)) return null;

  let bass: string | null = null;
  if (bassRaw !== null) {
    if (!isNoteName(bassRaw)) return null;
    bass = bassRaw;
  }

  return { root, quality, bass };
}

/** Reassemble chord parts into a symbol string. */
export function formatChord(parts: ChordParts): string {
  const base = `${parts.root}${parts.quality}`;
  return parts.bass ? `${base}/${parts.bass}` : base;
}

/** Capitalise a note letter while keeping its accidental as typed. */
function normalizeNote(note: string): string {
  const letter = note.charAt(0).toUpperCase();
  const accidental = note.slice(1);
  return `${letter}${accidental}`;
}

/**
 * Normalise a user-typed chord symbol: trim surrounding space, capitalise the
 * root and bass letters, and keep the quality casing as written. Returns `""`
 * when the input is not a valid chord.
 */
export function normalizeChordSymbol(input: string): string {
  const parts = parseChord(input);
  if (!parts) return "";
  return formatChord({
    root: normalizeNote(parts.root),
    quality: parts.quality,
    bass: parts.bass ? normalizeNote(parts.bass) : null,
  });
}

/** True when `input` parses as a chord symbol. */
export function isValidChordSymbol(input: string): boolean {
  return parseChord(input) !== null;
}

/** True when the symbol's root uses a flat accidental. */
export function usesFlatRoot(symbol: string): boolean {
  return parseChord(symbol)?.root.includes("b") ?? false;
}

/** The set of note letters, exported for callers that build note tables. */
export const CHORD_NOTE_LETTERS = NOTE_LETTERS;
