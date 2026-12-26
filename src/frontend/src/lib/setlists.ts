import type { Setlist, SetlistEntry, SetlistInput } from "@/backend";

/** One editable setlist entry: a library song plus its optional note. */
export interface SetlistEntryDraft {
  songId: number;
  note: string;
}

/** A setlist being edited in the UI, with plain-number ids. */
export interface SetlistDraft {
  name: string;
  entries: SetlistEntryDraft[];
}

/** A setlist as the UI consumes it: bigint ids flattened to numbers. */
export interface SetlistView {
  id: number;
  name: string;
  entries: SetlistEntryDraft[];
  version: bigint;
  createdAt: bigint;
  updatedAt: bigint;
}

/** Convert a backend `Setlist` (bigint ids) into the frontend shape. */
export function toSetlistView(setlist: Setlist): SetlistView {
  return {
    id: Number(setlist.id),
    name: setlist.name,
    entries: setlist.entries.map((entry) => ({
      songId: Number(entry.songId),
      note: entry.note,
    })),
    version: setlist.version,
    createdAt: setlist.createdAt,
    updatedAt: setlist.updatedAt,
  };
}

/** Build the backend `SetlistInput` from a draft and the version it edits. */
export function buildSetlistInput(
  draft: SetlistDraft,
  baseVersion: bigint,
): SetlistInput {
  const entries: SetlistEntry[] = draft.entries.map((entry) => ({
    songId: BigInt(entry.songId),
    note: entry.note.trim(),
  }));
  return {
    name: draft.name.trim(),
    entries,
    baseVersion,
  };
}

/** True when a setlist name has at least one non-whitespace character. */
export function isValidSetlistName(name: string): boolean {
  return name.trim().length > 0;
}

/** Return a new array with the entry at `index` moved one slot up. */
export function moveEntryUp<T>(entries: readonly T[], index: number): T[] {
  if (index <= 0 || index >= entries.length) return [...entries];
  const next = [...entries];
  const [moved] = next.splice(index, 1);
  next.splice(index - 1, 0, moved);
  return next;
}

/** Return a new array with the entry at `index` moved one slot down. */
export function moveEntryDown<T>(entries: readonly T[], index: number): T[] {
  if (index < 0 || index >= entries.length - 1) return [...entries];
  const next = [...entries];
  const [moved] = next.splice(index, 1);
  next.splice(index + 1, 0, moved);
  return next;
}
