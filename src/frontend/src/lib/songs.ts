import { Language, NoteKind, Readiness } from "@/backend";
import {
  type ChordDocument,
  type ChordPlacement,
  toBackendChords,
} from "@/lib/chordDocument";

export { Language, NoteKind, Readiness };
export type { Song, SongInput, TechniqueNote } from "@/backend";

/** Editable shape of a technique note while it is being drafted. */
export interface TechniqueNoteDraft {
  /** Stable client-side id, e.g. `note-3`. */
  id: string;
  text: string;
  kind: NoteKind;
  /** True when the note is pinned as a Stage cue in Practice View. */
  stageCue: boolean;
}

/** Editable shape of a song while it is being drafted in the form. */
export interface SongDraft {
  title: string;
  artist: string;
  language: Language;
  lyrics: string;
  chords: ChordPlacement[];
  readiness: Readiness;
  notes: TechniqueNoteDraft[];
  /** Backend version the draft was loaded from; 0 for a brand-new song. */
  version: number;
}

export interface LanguageOption {
  value: Language;
  label: string;
}

/** Canonical Language choices, in the order the brief lists them. */
export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { value: Language.english, label: "English" },
  { value: Language.spanish, label: "Spanish" },
  { value: Language.portuguese, label: "Portuguese" },
  { value: Language.french, label: "French" },
  { value: Language.other, label: "Other" },
];

/** Render a backend Language value as its human-readable label. */
export function languageLabel(language: Language): string {
  return (
    LANGUAGE_OPTIONS.find((option) => option.value === language)?.label ??
    "Other"
  );
}

export interface ReadinessOption {
  value: Readiness;
  label: string;
}

/** Canonical Readiness choices, in the order the brief lists them. */
export const READINESS_OPTIONS: ReadinessOption[] = [
  { value: Readiness.learning, label: "Learning" },
  { value: Readiness.rehearsing, label: "Rehearsing" },
  { value: Readiness.readyToPerform, label: "Ready to perform" },
];

/** Render a backend Readiness value as its human-readable label. */
export function readinessLabel(readiness: Readiness): string {
  return (
    READINESS_OPTIONS.find((option) => option.value === readiness)?.label ??
    "Learning"
  );
}

/** Readiness for a brand-new song and the fallback for older songs. */
export const DEFAULT_READINESS: Readiness = Readiness.learning;

export interface NoteKindOption {
  value: NoteKind;
  label: string;
}

/** Canonical NoteKind choices, in the order the brief lists them. */
export const NOTE_KIND_OPTIONS: NoteKindOption[] = [
  { value: NoteKind.strumming, label: "Strumming" },
  { value: NoteKind.arpeggio, label: "Arpeggio" },
  { value: NoteKind.reminder, label: "Reminder" },
  { value: NoteKind.other, label: "Other" },
];

/** Render a backend NoteKind value as its human-readable label. */
export function noteKindLabel(kind: NoteKind): string {
  return (
    NOTE_KIND_OPTIONS.find((option) => option.value === kind)?.label ?? "Other"
  );
}

/** A blank draft; Language defaults to English as the design specifies. */
export const EMPTY_SONG_DRAFT: SongDraft = {
  title: "",
  artist: "",
  language: Language.english,
  lyrics: "",
  chords: [],
  readiness: DEFAULT_READINESS,
  notes: [],
  version: 0,
};

/**
 * Build a backend `SongInput` from a draft. Chords are converted to the
 * backend shape and `baseVersion` carries the draft's version so a stale write
 * is rejected. Pass `null` for `baseVersion` to force an unconditional write.
 * Note ids are derived from their position and the user's text is kept verbatim.
 */
export function buildSongInput(
  draft: SongDraft,
  options: { baseVersion?: number | null } = {},
): {
  title: string;
  artist: string;
  language: Language;
  lyrics: string;
  chords: ReturnType<typeof toBackendChords>;
  readiness: Readiness;
  notes: { id: bigint; text: string; kind: NoteKind; stageCue: boolean }[];
  baseVersion?: bigint;
} {
  const document: ChordDocument = {
    lyrics: draft.lyrics,
    chords: draft.chords,
  };
  const baseVersion =
    options.baseVersion === undefined ? draft.version : options.baseVersion;

  return {
    title: draft.title,
    artist: draft.artist,
    language: draft.language,
    lyrics: draft.lyrics,
    chords: toBackendChords(document),
    readiness: draft.readiness,
    notes: draft.notes.map((note, index) => ({
      id: BigInt(index + 1),
      text: note.text,
      kind: note.kind,
      stageCue: note.stageCue,
    })),
    ...(baseVersion === null ? {} : { baseVersion: BigInt(baseVersion) }),
  };
}
