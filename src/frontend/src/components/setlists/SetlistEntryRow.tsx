import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Song } from "@/lib/songs";
import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, X } from "lucide-react";

interface SetlistEntryRowProps {
  /** 0-based position in the draft; rendered as a zero-padded gutter number. */
  index: number;
  /** The library song this entry points at, when it is still in the library. */
  song: Song | undefined;
  note: string;
  isFirst: boolean;
  isLast: boolean;
  onNoteChange: (note: string) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
}

const CONTROL_CLASS =
  "inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm font-medium text-muted-foreground transition-smooth hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-40";

/**
 * One row in the setlist running order: position gutter, song title with an
 * optional terracotta note chip, an always-visible note field, and
 * reorder/remove controls. All changes are local draft edits until the setlist
 * is saved.
 */
export function SetlistEntryRow({
  index,
  song,
  note,
  isFirst,
  isLast,
  onNoteChange,
  onMoveUp,
  onMoveDown,
  onRemove,
}: SetlistEntryRowProps) {
  const position = String(index + 1).padStart(2, "0");
  const trimmedNote = note.trim();
  const title = song?.title ?? "Song no longer in your library";
  const artist = song
    ? song.artist.trim() !== ""
      ? song.artist
      : "No artist or composer"
    : "Removed from your library";
  const noteInputId = `setlist-entry-note-${index + 1}`;

  return (
    <li
      data-ocid={`setlist.entry.${index + 1}`}
      className="flex flex-col gap-3 px-6 py-4 transition-smooth hover:bg-muted/30"
    >
      <div className="flex items-start gap-4">
        <span
          aria-hidden="true"
          data-ocid={`setlist.entry_position.${index + 1}`}
          className="position-index w-8 shrink-0 pt-1"
        >
          {position}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {song ? (
              <Link
                to="/songs/$id"
                params={{ id: song.id.toString() }}
                data-ocid={`setlist.entry_open_link.${index + 1}`}
                className="min-w-0 truncate rounded-sm font-display text-lg font-semibold text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {title}
              </Link>
            ) : (
              <span className="min-w-0 truncate font-display text-lg font-semibold text-muted-foreground">
                {title}
              </span>
            )}
            {trimmedNote !== "" ? (
              <span
                data-ocid={`setlist.entry_note_chip.${index + 1}`}
                className="entry-note-chip"
              >
                {trimmedNote}
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 truncate text-sm text-muted-foreground">
            {artist}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
          <button
            type="button"
            data-ocid={`setlist.entry_move_up_button.${index + 1}`}
            onClick={onMoveUp}
            disabled={isFirst}
            className={CONTROL_CLASS}
          >
            <ArrowUp className="size-3.5" aria-hidden="true" />
            Move up
          </button>
          <button
            type="button"
            data-ocid={`setlist.entry_move_down_button.${index + 1}`}
            onClick={onMoveDown}
            disabled={isLast}
            className={CONTROL_CLASS}
          >
            <ArrowDown className="size-3.5" aria-hidden="true" />
            Move down
          </button>
          <button
            type="button"
            data-ocid={`setlist.entry_remove_button.${index + 1}`}
            onClick={onRemove}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm font-medium text-muted-foreground transition-smooth hover:text-destructive focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <X className="size-3.5" aria-hidden="true" />
            Remove
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-1.5 pl-12">
        <Label
          htmlFor={noteInputId}
          className="text-xs font-medium text-muted-foreground"
        >
          Note
        </Label>
        <Input
          id={noteInputId}
          data-ocid={`setlist.entry_note_input.${index + 1}`}
          value={note}
          onChange={(event) => onNoteChange(event.target.value)}
          placeholder="Note (e.g. Capo 2)"
          aria-label={`Note for ${title}`}
          autoComplete="off"
          className="h-9 w-full max-w-md rounded-md border-input bg-card text-sm shadow-xs"
        />
      </div>
    </li>
  );
}
