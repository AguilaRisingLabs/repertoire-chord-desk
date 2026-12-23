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
  /** Height of one lane row in pixels; must match the lyric line height. */
  lineHeight: number;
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
 * keyboard and pointer selection, and is draggable to a new position.
 *
 * The lane itself is pointer-transparent so the lyric textarea underneath keeps
 * receiving clicks. Only the chord buttons and a thin guide strip at the top of
 * each visual row (the space above the lyric text) capture pointer events, so
 * clicking above a word still opens the chord popover at that lyric column.
 */
export function ChordLane({
  chords,
  rows,
  columnsPerRow,
  lineHeight,
  selectedId,
  onSelect,
  onDragStart,
  onDragEnd,
  onPlace,
}: ChordLaneProps) {
  // Height of the clickable guide strip above each lyric line. Kept to the top
  // of the line box so the lyric text below stays clickable for the textarea.
  const guideHeight = Math.max(8, Math.round(lineHeight * 0.4));

  return (
    <div
      className="chord-lane pointer-events-none relative select-none"
      style={{ height: `${rows * lineHeight}px`, width: `${columnsPerRow}ch` }}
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
            className="pointer-events-auto absolute inset-x-0 cursor-text rounded-sm"
            style={{ top: `${row * lineHeight}px`, height: `${guideHeight}px` }}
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
            "pointer-events-auto absolute cursor-grab whitespace-nowrap rounded-sm px-0.5 text-left font-semibold leading-none transition-smooth hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:cursor-grabbing",
            selectedId === chord.id && "chord-selected",
            chord.orphaned && "chord-flagged animate-flag-pulse",
          )}
          style={{ top: `${row * lineHeight}px`, left: `${column}ch` }}
        >
          {chord.symbol}
        </button>
      ))}
    </div>
  );
}
