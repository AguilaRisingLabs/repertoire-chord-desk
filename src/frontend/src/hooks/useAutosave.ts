/**
 * Debounced autosave with ordering guarantees.
 *
 * A monotonically increasing client sequence number tags every save. Only the
 * newest in-flight save may set status to `"saved"`, and a response from an
 * older sequence never overwrites newer state or clears `hasUnsavedChanges`.
 * Saves are serialized so an earlier save cannot land after a newer one. On
 * failure the status becomes `"error"` and `hasUnsavedChanges` stays true so
 * the user can retry with the latest document.
 */

import type { ChordDocument } from "@/lib/chordDocument";
import { useCallback, useEffect, useRef, useState } from "react";

export type AutosaveStatus = "idle" | "saving" | "saved" | "error";

export interface UseAutosaveOptions {
  document: ChordDocument;
  enabled: boolean;
  save: (document: ChordDocument) => Promise<void>;
  debounceMs?: number;
}

export interface Autosave {
  status: AutosaveStatus;
  lastSavedAt: Date | null;
  saveNow: () => void;
  retry: () => void;
  hasUnsavedChanges: boolean;
}

const DEFAULT_DEBOUNCE_MS = 1200;

export function useAutosave({
  document,
  enabled,
  save,
  debounceMs = DEFAULT_DEBOUNCE_MS,
}: UseAutosaveOptions): Autosave {
  const [status, setStatus] = useState<AutosaveStatus>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Latest document, read at save time so a queued save always sends the
  // newest content rather than a stale closure capture.
  const documentRef = useRef(document);
  documentRef.current = document;

  const saveRef = useRef(save);
  saveRef.current = save;

  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  // Sequence bookkeeping.
  const seqRef = useRef(0);
  const savedSeqRef = useRef(0);
  const inFlightRef = useRef(false);
  const queuedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    };
  }, []);

  const runSave = useCallback(async () => {
    if (!enabledRef.current) return;
    if (inFlightRef.current) {
      // A save is running; remember to run again with the newest document.
      queuedRef.current = true;
      return;
    }

    inFlightRef.current = true;
    const seq = seqRef.current;
    if (mountedRef.current) setStatus("saving");

    try {
      await saveRef.current(documentRef.current);
      if (!mountedRef.current) return;
      // Only the newest sequence may report success.
      if (seq >= savedSeqRef.current) {
        savedSeqRef.current = seq;
        setLastSavedAt(new Date());
        if (seq === seqRef.current) {
          setStatus("saved");
          setHasUnsavedChanges(false);
        }
      }
    } catch {
      if (!mountedRef.current) return;
      if (seq === seqRef.current) {
        setStatus("error");
        setHasUnsavedChanges(true);
      }
    } finally {
      inFlightRef.current = false;
      if (queuedRef.current) {
        queuedRef.current = false;
        if (seqRef.current > savedSeqRef.current) {
          void runSave();
        }
      }
    }
  }, []);

  const scheduleSave = useCallback(() => {
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      void runSave();
    }, debounceMs);
  }, [debounceMs, runSave]);

  // Mark dirty and schedule a debounced save whenever the document changes.
  // `document` is the trigger: a new reference means the user edited content.
  const firstRenderRef = useRef(true);
  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    if (!enabled) return;
    // Read the current document so the effect depends on its identity.
    documentRef.current = document;
    seqRef.current += 1;
    setHasUnsavedChanges(true);
    setStatus((current) => (current === "error" ? current : "idle"));
    scheduleSave();
  }, [document, enabled, scheduleSave]);

  const saveNow = useCallback(() => {
    if (!enabledRef.current) return;
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    seqRef.current += 1;
    setHasUnsavedChanges(true);
    void runSave();
  }, [runSave]);

  const retry = useCallback(() => {
    if (!enabledRef.current) return;
    seqRef.current += 1;
    setHasUnsavedChanges(true);
    void runSave();
  }, [runSave]);

  return {
    status,
    lastSavedAt,
    saveNow,
    retry,
    hasUnsavedChanges,
  };
}
