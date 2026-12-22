import type { ChordPlacement } from "@/lib/chordDocument";
import { cn } from "@/lib/utils";

/** One chord positioned on the fixed character grid. */
export interface LaneChord {
  chord: ChordPlacement;
  /** Visual row within the wrapped line. */
  row: number;
  /** Column within that row. */
  column: number;
}

interface ChordLaneProps {
  chords: LaneChord[];
  /** Number of visual rows the lyric line occupies. */
  rows: number;
  /** Columns per visual row; sets the lane width in `ch` units. */
  columnsPerRow: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onDragStart: (id: string) => void;
  onDragEnd: () => void;
  /** Open the chord popover at a lyric column when the lane is clicked. */
  onPlace: (column: number) => void;
}

/**
 * The chord lane above one lyric line. Chords are absolutely positioned on the
 * same monospace `ch` grid as the lyric text, so a chord stays above its
 * syllable through wrapping and resizing. Each chord is a real button for
 * keyboard and pointer selection, and is draggable to a new position. Clicking
 * an empty spot in the lane opens the chord popover at that lyric column.
 */
export function ChordLane({
  chords,
  rows,
  columnsPerRow,
  selectedId,
  onSelect,
  onDragStart,
  onDragEnd,
  onPlace,
}: ChordLaneProps) {
  return (
    <div
      className="chord-lane relative select-none"
      style={{ height: `${rows}em`, width: `${columnsPerRow}ch` }}
    >
      {Array.from({ length: rows }, (_, row) => `lane-row-${row}`).map(
        (rowId, row) => (
          <button
            key={rowId}
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            data-ocid={`chord_editor.lane_row.${row + 1}`}
            onClick={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              const cellWidth = rect.width / columnsPerRow;
              const column =
                row * columnsPerRow +
                Math.round((event.clientX - rect.left) / cellWidth);
              onPlace(Math.max(0, column));
            }}
            className="absolute inset-x-0 cursor-text rounded-sm transition-smooth hover:bg-chord-lane/60"
            style={{ top: `${row}em`, height: "1em" }}
          />
        ),
      )}
      {chords.map(({ chord, row, column }) => (
        <button
          key={chord.id}
          type="button"
          draggable
          data-ocid={`chord_editor.chord.${chord.id}`}
          aria-label={`Chord ${chord.symbol}${chord.orphaned ? ", needs placement" : ""}`}
          aria-pressed={selectedId === chord.id}
          onClick={(event) => {
            event.stopPropagation();
            onSelect(chord.id);
          }}
          onDragStart={(event) => {
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", chord.id);
            onDragStart(chord.id);
          }}
          onDragEnd={onDragEnd}
          className={cn(
            "absolute cursor-grab whitespace-nowrap rounded-sm px-0.5 text-left font-semibold leading-none transition-smooth hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:cursor-grabbing",
            selectedId === chord.id && "chord-selected",
            chord.orphaned && "chord-flagged animate-flag-pulse",
          )}
          style={{ top: `${row}em`, left: `${column}ch` }}
        >
          {chord.symbol}
        </button>
      ))}
    </div>
  );
}
