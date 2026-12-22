import { Language } from "@/backend";
import {
  type ChordDocument,
  type ChordPlacement,
  toBackendChords,
} from "@/lib/chordDocument";

export { Language };
export type { Song, SongInput } from "@/backend";

/** Editable shape of a song while it is being drafted in the form. */
export interface SongDraft {
  title: string;
  artist: string;
  language: Language;
  lyrics: string;
  chords: ChordPlacement[];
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

/** A blank draft; Language defaults to English as the design specifies. */
export const EMPTY_SONG_DRAFT: SongDraft = {
  title: "",
  artist: "",
  language: Language.english,
  lyrics: "",
  chords: [],
  version: 0,
};

/**
 * Build a backend `SongInput` from a draft. Chords are converted to the
 * backend shape and `baseVersion` carries the draft's version so a stale write
 * is rejected. Pass `null` for `baseVersion` to force an unconditional write.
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
    ...(baseVersion === null ? {} : { baseVersion: BigInt(baseVersion) }),
  };
}
