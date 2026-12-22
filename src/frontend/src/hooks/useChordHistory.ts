/**
 * Undo/redo over a whole `ChordDocument` (lyrics and chords together).
 *
 * Every committed change pushes a snapshot of the full document, so undo
 * restores both the lyrics and their chord placements. Rapid same-kind edits
 * within a short window coalesce into one history entry so undo is not
 * per-keystroke; a transposition is always a single entry.
 */

import type { ChordDocument } from "@/lib/chordDocument";
import { useCallback, useRef, useState } from "react";

/** Window within which same-kind edits merge into one history entry. */
const COALESCE_WINDOW_MS = 600;

/** The kind of edit, used to decide whether two edits may coalesce. */
export type EditKind = "lyrics" | "chord" | "transpose" | "other";

export interface SetDocumentOptions {
  /** Merge this change into the previous entry when it is the same kind. */
  coalesce?: boolean;
  /** The kind of edit; defaults to `"other"`. */
  kind?: EditKind;
}

export interface ChordHistory {
  document: ChordDocument;
  setDocument: (next: ChordDocument, options?: SetDocumentOptions) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  reset: (doc: ChordDocument) => void;
}

interface HistoryState {
  past: ChordDocument[];
  present: ChordDocument;
  future: ChordDocument[];
}

interface CoalesceState {
  kind: EditKind;
  at: number;
}

export function useChordHistory(initial: ChordDocument): ChordHistory {
  const [state, setState] = useState<HistoryState>({
    past: [],
    present: initial,
    future: [],
  });
  const coalesceRef = useRef<CoalesceState | null>(null);

  const setDocument = useCallback(
    (next: ChordDocument, options: SetDocumentOptions = {}) => {
      const kind = options.kind ?? "other";
      const now = Date.now();
      const previous = coalesceRef.current;
      const canMerge =
        options.coalesce === true &&
        kind !== "transpose" &&
        previous !== null &&
        previous.kind === kind &&
        now - previous.at <= COALESCE_WINDOW_MS;

      coalesceRef.current = { kind, at: now };

      setState((current) => {
        if (canMerge) {
          // Replace the present without pushing a new past entry.
          return { past: current.past, present: next, future: [] };
        }
        return {
          past: [...current.past, current.present],
          present: next,
          future: [],
        };
      });
    },
    [],
  );

  const undo = useCallback(() => {
    coalesceRef.current = null;
    setState((current) => {
      if (current.past.length === 0) return current;
      const previous = current.past[current.past.length - 1];
      return {
        past: current.past.slice(0, -1),
        present: previous,
        future: [current.present, ...current.future],
      };
    });
  }, []);

  const redo = useCallback(() => {
    coalesceRef.current = null;
    setState((current) => {
      if (current.future.length === 0) return current;
      const [next, ...rest] = current.future;
      return {
        past: [...current.past, current.present],
        present: next,
        future: rest,
      };
    });
  }, []);

  const reset = useCallback((doc: ChordDocument) => {
    coalesceRef.current = null;
    setState({ past: [], present: doc, future: [] });
  }, []);

  return {
    document: state.present,
    setDocument,
    undo,
    redo,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    reset,
  };
}
