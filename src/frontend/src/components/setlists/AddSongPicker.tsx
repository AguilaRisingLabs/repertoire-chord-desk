import type { Song } from "@/lib/songs";
import { Plus } from "lucide-react";

interface AddSongPickerProps {
  /** Library songs not yet in the setlist, in library order. */
  availableSongs: Song[];
  /** True when the whole library is empty (no songs at all). */
  libraryEmpty: boolean;
  onAdd: (songId: number) => void;
}

/**
 * The "Add song" panel: lists the user's library songs that are not already in
 * the setlist, each with an Add button that appends it to the draft.
 */
export function AddSongPicker({
  availableSongs,
  libraryEmpty,
  onAdd,
}: AddSongPickerProps) {
  return (
    <section
      data-ocid="setlist.add_song_panel"
      className="rounded-lg border border-border bg-muted/40 p-6"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-display text-xl font-semibold text-foreground">
          Add song
        </h2>
        {!libraryEmpty && availableSongs.length > 0 ? (
          <span className="label-eyebrow">
            {availableSongs.length} available
          </span>
        ) : null}
      </div>

      {libraryEmpty ? (
        <p
          data-ocid="setlist.add_song_empty_library"
          className="mt-4 text-sm text-muted-foreground"
        >
          Your library is empty. Add a song first.
        </p>
      ) : availableSongs.length === 0 ? (
        <p
          data-ocid="setlist.add_song_none_left"
          className="mt-4 text-sm text-muted-foreground"
        >
          All your library songs are already in this setlist.
        </p>
      ) : (
        <ul
          data-ocid="setlist.add_song_list"
          className="mt-4 divide-y divide-border overflow-hidden rounded-md border border-border bg-card"
        >
          {availableSongs.map((song, index) => (
            <li
              key={song.id.toString()}
              data-ocid={`setlist.add_song_item.${index + 1}`}
              className="flex items-center justify-between gap-4 px-4 py-3"
            >
              <div className="min-w-0">
                <p className="truncate font-display text-base font-semibold text-foreground">
                  {song.title}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {song.artist.trim() !== ""
                    ? song.artist
                    : "No artist or composer"}
                </p>
              </div>
              <button
                type="button"
                data-ocid={`setlist.add_song_button.${index + 1}`}
                onClick={() => onAdd(Number(song.id))}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground shadow-xs transition-smooth hover:border-primary/40 hover:bg-primary/5 hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <Plus className="size-3.5" aria-hidden="true" />
                Add
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
