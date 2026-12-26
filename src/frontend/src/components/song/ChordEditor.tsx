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
/** Approximate height of the inline chord panel, in pixels (used to flip it). */
const PANEL_HEIGHT = 64;
/** Gap between the active lyric line and the inline chord panel, in pixels. */
const PANEL_GAP = 6;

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
  const surfaceRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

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

  // Focus the inline chord input whenever it opens, and make sure the panel
  // (which is pinned to the active lyric line inside the editor surface) is
  // scrolled into view so the field is never opened off-screen on a long song.
  useEffect(() => {
    if (!target) return;
    symbolRef.current?.focus();
    const panel = panelRef.current;
    if (panel) {
      panel.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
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

  /**
   * Scroll the editor so the given lyric line sits comfortably in view. The
   * line's vertical position is measured from the rendered chord-lane rows
   * (which already account for wrapped lines) rather than assuming one row per
   * line, and the correct scroller is chosen: the lyric textarea's own
   * `scrollTop` when the textarea is the scroller, otherwise the nearest
   * genuinely scrollable ancestor. The textarea caret and focus are left
   * untouched.
   */
  function keepLineInView(line: number) {
    const surface = surfaceRef.current;
    if (!surface) return;

    // Vertical offset of the line's top inside the editor surface, derived from
    // the rendered rows above it so wrapped lines are measured correctly.
    let lineTop = TEXTAREA_PAD_Y;
    for (let index = 0; index < line; index += 1) {
      lineTop += renderRows(index) * LINE_HEIGHT;
    }
    const lineHeight = renderRows(line) * LINE_HEIGHT;

    const textarea = textareaRef.current;
    const textareaScrolls =
      !!textarea && textarea.scrollHeight > textarea.clientHeight + 1;

    if (textareaScrolls && textarea) {
      // The textarea is the scroller: scroll its own scrollTop so the line is
      // centered, clamped to its scrollable range.
      const viewTop = textarea.scrollTop;
      const viewBottom = viewTop + textarea.clientHeight;
      const margin = LINE_HEIGHT * 2;
      if (
        lineTop >= viewTop + margin &&
        lineTop + lineHeight <= viewBottom - margin
      ) {
        return;
      }
      const desired = lineTop - textarea.clientHeight / 2 + lineHeight / 2;
      const maxTop = textarea.scrollHeight - textarea.clientHeight;
      textarea.scrollTo({
        top: Math.min(Math.max(0, desired), Math.max(0, maxTop)),
        behavior: "smooth",
      });
      return;
    }

    // Otherwise scroll the nearest genuinely scrollable ancestor of the surface.
    let scroller: HTMLElement | null = surface.parentElement;
    while (scroller) {
      const style = globalThis.getComputedStyle(scroller);
      const scrollable =
        /(auto|scroll)/.test(style.overflowY) &&
        scroller.scrollHeight > scroller.clientHeight + 1;
      if (scrollable) break;
      scroller = scroller.parentElement;
    }
    if (!scroller) {
      surface.scrollIntoView({ block: "nearest", behavior: "smooth" });
      return;
    }
    const scrollerRect = scroller.getBoundingClientRect();
    const surfaceRect = surface.getBoundingClientRect();
    const lineTopInScroller =
      surfaceRect.top - scrollerRect.top + scroller.scrollTop + lineTop;
    const lineBottomInScroller = lineTopInScroller + lineHeight;
    const viewTop = scroller.scrollTop;
    const viewBottom = viewTop + scroller.clientHeight;
    const margin = LINE_HEIGHT * 2;
    if (
      lineTopInScroller >= viewTop + margin &&
      lineBottomInScroller <= viewBottom - margin
    ) {
      return;
    }
    const desired =
      lineTopInScroller - scroller.clientHeight / 2 + lineHeight / 2;
    scroller.scrollTo({ top: Math.max(0, desired), behavior: "smooth" });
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
    const activeLine = target.line;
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
    // Keep the active lyric line in view so the next chord can be placed
    // without scrolling back to a form.
    requestAnimationFrame(() => keepLineInView(activeLine));
  }

  /** Cancel the inline chord panel, keeping the active line in view. */
  function cancelEditor() {
    const activeLine = target?.line ?? null;
    closeEditor();
    if (activeLine !== null) {
      requestAnimationFrame(() => keepLineInView(activeLine));
    }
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
      cancelEditor();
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

  /**
   * Resolve a pointer's `clientX` on a lyric line to the character column under
   * it. The column is measured against the textarea's own content box and the
   * measured monospace cell width, so it matches the rendered chord grid even
   * when the textarea is scrolled horizontally or the line is wrapped. The
   * result is clamped to the line length so a click past the end of the text
   * lands on the last character rather than an out-of-range column.
   */
  function columnFromClientX(line: number, clientX: number): number {
    const textarea = textareaRef.current;
    const lineLength = (lines[line] ?? "").length;
    if (!textarea) return 0;
    const rect = textarea.getBoundingClientRect();
    const style = globalThis.getComputedStyle(textarea);
    const padLeft = Number.parseFloat(style.paddingLeft) || 0;
    const borderLeft = Number.parseFloat(style.borderLeftWidth) || 0;
    const cellWidth =
      measureRef.current && measureRef.current.offsetWidth > 0
        ? measureRef.current.offsetWidth
        : FALLBACK_CELL_WIDTH;
    // Content-box left edge in viewport coordinates, then account for the
    // textarea's own horizontal scroll so a scrolled line still maps correctly.
    const contentLeft = rect.left + borderLeft + padLeft - textarea.scrollLeft;
    const column = Math.round((clientX - contentLeft) / cellWidth);
    return Math.min(Math.max(column, 0), lineLength);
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

  // Vertical offset of the active line inside the editor surface, used to pin
  // the inline chord panel right under (or above) the line being edited.
  const activeLineTop = target ? TEXTAREA_PAD_Y + target.line * LINE_HEIGHT : 0;
  const activeLineBottom = activeLineTop + LINE_HEIGHT;
  // Flip the panel above the line when it would run past the surface bottom.
  const panelAbove = target
    ? activeLineBottom + PANEL_GAP + PANEL_HEIGHT > textareaHeight
    : false;
  const panelTop = panelAbove
    ? Math.max(0, activeLineTop - PANEL_GAP - PANEL_HEIGHT)
    : activeLineBottom + PANEL_GAP;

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
          ref={surfaceRef}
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
                  onPlace={(_row, clientX) => {
                    openAt(line, columnFromClientX(line, clientX));
                  }}
                />
              </div>
            ))}
          </div>

          {/* Inline chord panel, pinned near the active lyric line so the field
              opens right where the chord is being placed. It sits inside the
              editor surface, clamped to the surface's horizontal bounds, and
              flips above the line when it would run past the bottom. */}
          {target ? (
            <div
              ref={panelRef}
              data-ocid="chord_editor.inline_input_panel"
              className="absolute inset-x-0 z-20 flex flex-col gap-2 rounded-md border border-accent/40 bg-card p-3 shadow-subtle"
              style={{ top: `${panelTop}px` }}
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
                  data-ocid="chord_editor.chord_input"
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
                      cancelEditor();
                    }
                  }}
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={rejection ? true : undefined}
                  aria-describedby={
                    rejection ? "chord-symbol-error" : undefined
                  }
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
                  onClick={cancelEditor}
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
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          data-ocid="chord_editor.place_chord_button_bottom"
          onClick={handlePlaceAtCaret}
          className="h-9 rounded-md"
        >
          Place chord
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">
        Type or paste the lyrics — Enter adds a line break. Click the chord lane
        above a word, or press ⌘/Ctrl+Enter at the caret, to place a chord.
      </p>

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
