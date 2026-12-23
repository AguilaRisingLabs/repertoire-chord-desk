import { ChordLane, type LaneChord } from "@/components/song/ChordLane";
import { TransposeControls } from "@/components/song/TransposeControls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  type ChordDocument,
  type ChordPlacement,
  chordsForLine,
  editChord,
  layoutPosition,
  moveChord,
  placeChord,
  reanchorLyrics,
  removeChord,
  splitLines,
} from "@/lib/chordDocument";
import { isValidChordSymbol, normalizeChordSymbol } from "@/lib/chords";
import { transposeChord } from "@/lib/transpose";
import { cn } from "@/lib/utils";
import { Check, Pencil, Trash2, X } from "lucide-react";
import {
  type ChangeEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

/** Fallback character cell width in pixels, used before the font is measured. */
const FALLBACK_CELL_WIDTH = 8.4;
/** Minimum columns per visual row before the line wraps. */
const MIN_COLUMNS = 24;
/** Minimum width of the editor surface, in pixels. */
const MIN_WIDTH = 320;
/** Line height of the lyric textarea, in pixels (matches leading-[1.6] at 16px). */
const LINE_HEIGHT = 25.6;
/** Vertical padding of the lyric textarea, in pixels (matches py-2). */
const TEXTAREA_PAD_Y = 8;

interface ChordEditorProps {
  document: ChordDocument;
  onChange: (next: ChordDocument, options: { coalesce?: boolean }) => void;
  onTranspose: (semitones: number) => void;
  transposeOffset: number;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  /** Autosave status line rendered near the editor. */
  statusSlot?: ReactNode;
}

interface Cursor {
  line: number;
  column: number;
}

interface EditorTarget {
  line: number;
  column: number;
  /** The chord being edited, or null when placing a new chord. */
  chordId: string | null;
}

/** The chord exactly at `line`/`column`, or null. */
function exactChordAt(
  doc: ChordDocument,
  line: number,
  column: number,
): ChordPlacement | null {
  return (
    doc.chords.find(
      (chord) => chord.line === line && chord.column === column,
    ) ?? null
  );
}

/** Map a caret offset in the joined lyrics to a line/column pair. */
function offsetToLineColumn(
  lines: string[],
  offset: number,
): { line: number; column: number } {
  let remaining = Math.max(0, offset);
  for (let line = 0; line < lines.length; line += 1) {
    const length = lines[line].length;
    if (remaining <= length) return { line, column: remaining };
    remaining -= length + 1;
  }
  const last = Math.max(lines.length - 1, 0);
  return { line: last, column: (lines[last] ?? "").length };
}

/**
 * The chord editor: a chord lane above a single multiline lyric field. The
 * lyric text keeps its line breaks, blank lines, accents and punctuation
 * verbatim, so a whole lyric can be pasted in one action and Enter inserts a
 * line break. Chords are placed by clicking the lane above a word, pressing
 * ⌘/Ctrl+Enter at the caret, or using the "Place chord" button; chords can be
 * selected, edited, moved (arrow keys or drag), and removed.
 */
export function ChordEditor({
  document,
  onChange,
  onTranspose,
  transposeOffset,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  statusSlot,
}: ChordEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const symbolRef = useRef<HTMLInputElement>(null);

  const [columnsPerRow, setColumnsPerRow] = useState(72);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [target, setTarget] = useState<EditorTarget | null>(null);
  const [symbolInput, setSymbolInput] = useState("");
  const [rejection, setRejection] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const lines = useMemo(() => splitLines(document.lyrics), [document.lyrics]);
  const lineIds = useMemo(() => {
    let offset = 0;
    return lines.map((text) => {
      const id = `line-${offset}`;
      offset += text.length + 1;
      return id;
    });
  }, [lines]);

  const selectedChord =
    document.chords.find((chord) => chord.id === selectedId) ?? null;
  const orphanedChords = document.chords.filter((chord) => chord.orphaned);

  // Measure the monospace cell width and recompute the grid on resize so the
  // chord lane and lyric text wrap together at the same column.
  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const measure = () => {
      const span = measureRef.current;
      const cellWidth =
        span && span.offsetWidth > 0 ? span.offsetWidth : FALLBACK_CELL_WIDTH;
      const width = Math.max(element.clientWidth, MIN_WIDTH);
      setColumnsPerRow(Math.max(MIN_COLUMNS, Math.floor(width / cellWidth)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    if (globalThis.document.fonts) {
      void globalThis.document.fonts.ready.then(measure);
    }
    return () => observer.disconnect();
  }, []);

  // Focus the inline chord input whenever it opens.
  useEffect(() => {
    if (target) symbolRef.current?.focus();
  }, [target]);

  function openEditor(next: EditorTarget, initial: string) {
    setTarget(next);
    setSymbolInput(initial);
    setRejection(null);
  }

  function closeEditor() {
    setTarget(null);
    setSymbolInput("");
    setRejection(null);
  }

  function openAt(line: number, column: number) {
    const existing = exactChordAt(document, line, column);
    if (existing) {
      setSelectedId(existing.id);
      openEditor({ line, column, chordId: existing.id }, existing.symbol);
    } else {
      setSelectedId(null);
      openEditor({ line, column, chordId: null }, "");
    }
  }

  function commitSymbol() {
    if (!target) return;
    const normalized = normalizeChordSymbol(symbolInput);
    if (normalized === "" || !isValidChordSymbol(normalized)) {
      setRejection(
        `“${symbolInput.trim() || "…"}” isn't a valid chord. Check the spelling and try again.`,
      );
      return;
    }
    if (target.chordId) {
      onChange(editChord(document, target.chordId, normalized), {
        coalesce: false,
      });
      setSelectedId(target.chordId);
    } else {
      const placed = placeChord(document, {
        line: target.line,
        column: target.column,
        symbol: normalized,
      });
      onChange(placed, { coalesce: false });
      setSelectedId(
        exactChordAt(placed, target.line, target.column)?.id ?? null,
      );
    }
    closeEditor();
  }

  /** Read the caret's line/column from the textarea's selection start. */
  function readCaret(): Cursor {
    const element = textareaRef.current;
    const offset = element?.selectionStart ?? 0;
    return offsetToLineColumn(lines, offset);
  }

  function handleLyricsChange(event: ChangeEvent<HTMLTextAreaElement>) {
    onChange(reanchorLyrics(document, event.target.value), { coalesce: true });
  }

  function handleLyricsSelect() {}

  function handleLyricsKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter inserts a line break (default textarea behaviour). Chord placement
    // moves to ⌘/Ctrl+Enter so plain Enter is never swallowed.
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      const caret = readCaret();
      openAt(caret.line, caret.column);
      return;
    }
    if (event.key === "Escape") {
      closeEditor();
    }
  }

  function handlePlaceAtCaret() {
    // Always open a fresh, empty placement at the caret. Editing an existing
    // chord stays available through the selected-chord panel's "Edit symbol".
    const caret = readCaret();
    openEditor({ line: caret.line, column: caret.column, chordId: null }, "");
  }

  function handleChordSelect(id: string) {
    const chord = document.chords.find((item) => item.id === id);
    if (!chord) return;
    setSelectedId(id);
    closeEditor();
  }

  function handleEditSelected() {
    if (!selectedChord) return;
    openEditor(
      {
        line: selectedChord.line,
        column: selectedChord.column,
        chordId: selectedChord.id,
      },
      selectedChord.symbol,
    );
  }

  function handleRemoveSelected() {
    if (!selectedChord) return;
    onChange(removeChord(document, selectedChord.id), { coalesce: false });
    setSelectedId(null);
    closeEditor();
  }

  function nudgeSelected(lineDelta: number, columnDelta: number) {
    if (!selectedChord) return;
    const line = Math.min(
      Math.max(selectedChord.line + lineDelta, 0),
      lines.length - 1,
    );
    const lineLength = (lines[line] ?? "").length;
    const column = Math.min(
      Math.max(selectedChord.column + columnDelta, 0),
      lineLength,
    );
    onChange(moveChord(document, selectedChord.id, { line, column }), {
      coalesce: false,
    });
  }

  function handleDrop(event: MouseEvent<HTMLDivElement>, line: number) {
    event.preventDefault();
    if (!draggingId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const cellWidth =
      measureRef.current && measureRef.current.offsetWidth > 0
        ? measureRef.current.offsetWidth
        : FALLBACK_CELL_WIDTH;
    const column = Math.round((event.clientX - rect.left) / cellWidth);
    const lineLength = (lines[line] ?? "").length;
    onChange(
      moveChord(document, draggingId, {
        line,
        column: Math.min(Math.max(column, 0), lineLength),
      }),
      { coalesce: false },
    );
    setDraggingId(null);
  }

  function renderLane(line: number): LaneChord[] {
    return chordsForLine(document, line).map((chord) => {
      const position = layoutPosition(
        lines[line] ?? "",
        chord.column,
        columnsPerRow,
      );
      return { chord, row: position.row, column: position.column };
    });
  }

  function renderRows(line: number): number {
    const length = (lines[line] ?? "").length;
    return Math.max(1, Math.floor(length / columnsPerRow) + 1);
  }

  // One source of truth for the editor's vertical geometry: the lyric textarea
  // content height. The chord guide overlay is pinned to exactly this height so
  // the space above the first lyric line can never drift or accumulate as lines
  // are added and removed.
  const textareaHeight =
    Math.max(lines.length, 1) * LINE_HEIGHT + TEXTAREA_PAD_Y * 2;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-ocid="chord_editor.undo_button"
            disabled={!canUndo}
            onClick={onUndo}
            className="h-9 rounded-md"
          >
            Undo
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-ocid="chord_editor.redo_button"
            disabled={!canRedo}
            onClick={onRedo}
            className="h-9 rounded-md"
          >
            Redo
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-ocid="chord_editor.place_chord_button"
            onClick={handlePlaceAtCaret}
            className="h-9 rounded-md"
          >
            Place chord
          </Button>
        </div>
        <TransposeControls
          offset={transposeOffset}
          onTranspose={onTranspose}
          disabled={document.chords.length === 0}
        />
      </div>

      <div
        ref={containerRef}
        data-ocid="chord_editor.editor"
        className="relative rounded-lg border border-border bg-chord-surface p-4 shadow-subtle"
      >
        <span
          ref={measureRef}
          aria-hidden="true"
          className="chord-grid invisible absolute top-0 left-0 h-0"
          style={{ width: "1ch" }}
        >
          0
        </span>

        <div
          className="relative"
          style={{ height: `${textareaHeight}px` }}
          onDragOver={(event) => {
            if (draggingId) event.preventDefault();
          }}
          onDrop={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            const line = Math.min(
              Math.max(
                Math.floor(
                  (event.clientY - rect.top - TEXTAREA_PAD_Y) / LINE_HEIGHT,
                ),
                0,
              ),
              lines.length - 1,
            );
            handleDrop(event, line);
          }}
        >
          <textarea
            ref={textareaRef}
            value={document.lyrics}
            aria-label="Lyrics"
            data-ocid="chord_editor.lyrics"
            onChange={handleLyricsChange}
            onSelect={handleLyricsSelect}
            onClick={handleLyricsSelect}
            onKeyUp={handleLyricsSelect}
            onKeyDown={handleLyricsKeyDown}
            spellCheck={false}
            autoComplete="off"
            placeholder="Type or paste the lyrics here…"
            style={{ height: `${textareaHeight}px` }}
            className="chord-grid lyrics-preserve block w-full resize-none overflow-y-auto border-0 bg-transparent p-0 py-2 text-base leading-[1.6] text-foreground outline-none placeholder:text-muted-foreground"
          />

          {/* Invisible chord guide: one clickable strip per visual lyric line,
              overlaid on the lyric text so it shares the textarea's exact
              height and never adds space above the first line. The overlay is
              pointer-transparent; only the chord buttons and the thin guide
              strip above each line capture clicks, so the lyric textarea keeps
              receiving clicks on the text itself. */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0"
            style={{ height: `${textareaHeight}px` }}
          >
            {lineIds.map((lineId, line) => (
              <div
                key={lineId}
                className="pointer-events-none"
                style={{ height: `${renderRows(line) * LINE_HEIGHT}px` }}
              >
                <ChordLane
                  chords={renderLane(line)}
                  rows={renderRows(line)}
                  columnsPerRow={columnsPerRow}
                  lineHeight={LINE_HEIGHT}
                  selectedId={selectedId}
                  onSelect={handleChordSelect}
                  onDragStart={setDraggingId}
                  onDragEnd={() => setDraggingId(null)}
                  onPlace={(column) => {
                    const lineLength = (lines[line] ?? "").length;
                    const clamped = Math.min(Math.max(column, 0), lineLength);
                    openAt(line, clamped);
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Type or paste the lyrics — Enter adds a line break. Click the chord lane
        above a word, or press ⌘/Ctrl+Enter at the caret, to place a chord.
      </p>

      {target ? (
        <div
          data-ocid="chord_editor.inline_input_panel"
          className="flex flex-col gap-2 rounded-md border border-accent/40 bg-card p-3 shadow-subtle"
        >
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="chord-symbol-input"
              className="text-sm font-medium text-foreground"
            >
              Chord
            </label>
            <Input
              id="chord-symbol-input"
              ref={symbolRef}
              data-ocid="chord_editor.symbol_input"
              value={symbolInput}
              onChange={(event) => {
                setSymbolInput(event.target.value);
                if (rejection) setRejection(null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  commitSymbol();
                } else if (event.key === "Escape") {
                  event.preventDefault();
                  closeEditor();
                }
              }}
              autoComplete="off"
              spellCheck={false}
              aria-invalid={rejection ? true : undefined}
              aria-describedby={rejection ? "chord-symbol-error" : undefined}
              className="chord-grid h-9 w-40 rounded-md border-input bg-card text-base shadow-xs"
            />
            <Button
              type="button"
              size="sm"
              data-ocid="chord_editor.place_button"
              onClick={commitSymbol}
              className="h-9 rounded-md"
            >
              <Check className="size-4" aria-hidden="true" />
              {target.chordId ? "Update" : "Place"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              data-ocid="chord_editor.cancel_button"
              onClick={closeEditor}
              className="h-9 rounded-md"
            >
              <X className="size-4" aria-hidden="true" />
              Cancel
            </Button>
          </div>
          {rejection ? (
            <p
              id="chord-symbol-error"
              data-ocid="chord_editor.rejection_message"
              role="alert"
              className="text-sm font-medium text-destructive"
            >
              {rejection}
            </p>
          ) : null}
        </div>
      ) : null}

      {selectedChord ? (
        <div
          data-ocid="chord_editor.selected_panel"
          className="flex flex-wrap items-center gap-2 rounded-md border border-accent/40 bg-card p-3 shadow-subtle"
        >
          <span className="chord-grid text-sm font-semibold text-chord-symbol">
            {selectedChord.symbol}
          </span>
          <span className="text-xs text-muted-foreground">
            line {selectedChord.line + 1}, column {selectedChord.column + 1}
          </span>
          <div className="ml-auto flex flex-wrap items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-ocid="chord_editor.edit_button"
              onClick={handleEditSelected}
              className="h-8 rounded-md"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              Edit symbol
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              data-ocid="chord_editor.move_left_button"
              aria-label="Move chord left"
              onClick={() => nudgeSelected(0, -1)}
              className="size-8 rounded-md"
            >
              <span aria-hidden="true" className="text-base leading-none">
                ←
              </span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              data-ocid="chord_editor.move_right_button"
              aria-label="Move chord right"
              onClick={() => nudgeSelected(0, 1)}
              className="size-8 rounded-md"
            >
              <span aria-hidden="true" className="text-base leading-none">
                →
              </span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              data-ocid="chord_editor.move_up_button"
              aria-label="Move chord up a line"
              onClick={() => nudgeSelected(-1, 0)}
              className="size-8 rounded-md"
            >
              <span aria-hidden="true" className="text-base leading-none">
                ↑
              </span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              data-ocid="chord_editor.move_down_button"
              aria-label="Move chord down a line"
              onClick={() => nudgeSelected(1, 0)}
              className="size-8 rounded-md"
            >
              <span aria-hidden="true" className="text-base leading-none">
                ↓
              </span>
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              data-ocid="chord_editor.remove_button"
              onClick={handleRemoveSelected}
              className="h-8 rounded-md"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              Remove
            </Button>
          </div>
        </div>
      ) : null}

      {orphanedChords.length > 0 ? (
        <div
          data-ocid="chord_editor.orphan_strip"
          className="rounded-md border border-chord-flag/50 bg-chord-flag/10 p-3"
        >
          <p className="label-eyebrow mb-2">Needs placement</p>
          <div className="flex flex-wrap gap-2">
            {orphanedChords.map((chord) => (
              <button
                key={chord.id}
                type="button"
                data-ocid={`chord_editor.orphan.${chord.id}`}
                onClick={() => {
                  setSelectedId(chord.id);
                  openEditor(
                    {
                      line: chord.line,
                      column: chord.column,
                      chordId: chord.id,
                    },
                    chord.symbol,
                  );
                }}
                className={cn(
                  "chord-grid chord-flagged rounded-sm px-2 py-1 text-sm font-semibold transition-smooth hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                )}
              >
                {chord.symbol}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            These chords lost their lyric text. Select one, then use the arrow
            keys or drag it back above a syllable.
          </p>
        </div>
      ) : null}

      {statusSlot ? <div className="min-h-6">{statusSlot}</div> : null}
    </div>
  );
}

/** Transpose every chord symbol in a document, keeping placement. */
export function transposeDocument(
  document: ChordDocument,
  semitones: number,
): ChordDocument {
  return {
    lyrics: document.lyrics,
    chords: document.chords.map((chord) => ({
      ...chord,
      symbol: transposeChord(chord.symbol, semitones),
    })),
  };
}
