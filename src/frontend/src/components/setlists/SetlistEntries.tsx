import { SetlistEntryRow } from "@/components/setlists/SetlistEntryRow";
import type { SetlistEntryDraft } from "@/lib/setlists";
import type { Song } from "@/lib/songs";

interface SetlistEntriesProps {
  entries: SetlistEntryDraft[];
  /** Library songs keyed by numeric id, used to render each entry's title. */
  songsById: Map<number, Song>;
  onNoteChange: (index: number, note: string) => void;
  onMoveUp: (index: number) => void;
  onMoveDown: (index: number) => void;
  onRemove: (index: number) => void;
}

/**
 * The ordered running order of a setlist. Renders the empty state when there
 * are no entries, otherwise a hairline-divided list of editable rows.
 */
export function SetlistEntries({
  entries,
  songsById,
  onNoteChange,
  onMoveUp,
  onMoveDown,
  onRemove,
}: SetlistEntriesProps) {
  if (entries.length === 0) {
    return (
      <p
        data-ocid="setlist.entries_empty_state"
        className="rounded-lg border border-dashed border-border bg-card px-6 py-10 text-center text-sm text-muted-foreground shadow-subtle"
      >
        No songs in this setlist yet.
      </p>
    );
  }

  return (
    <ul
      data-ocid="setlist.entries_list"
      className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card shadow-subtle"
    >
      {entries.map((entry, index) => (
        <SetlistEntryRow
          key={`${entry.songId}-${index}`}
          index={index}
          song={songsById.get(entry.songId)}
          note={entry.note}
          isFirst={index === 0}
          isLast={index === entries.length - 1}
          onNoteChange={(note) => onNoteChange(index, note)}
          onMoveUp={() => onMoveUp(index)}
          onMoveDown={() => onMoveDown(index)}
          onRemove={() => onRemove(index)}
        />
      ))}
    </ul>
  );
}
