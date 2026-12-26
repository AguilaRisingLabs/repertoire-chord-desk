import { ChordEditor, transposeDocument } from "@/components/song/ChordEditor";
import { ReadinessSelect } from "@/components/song/ReadinessSelect";
import { TechniqueNotes } from "@/components/song/TechniqueNotes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAutosave } from "@/hooks/useAutosave";
import { useChordHistory } from "@/hooks/useChordHistory";
import type { ChordDocument } from "@/lib/chordDocument";
import {
  LANGUAGE_OPTIONS,
  type Language,
  type Readiness,
  type SongDraft,
  type SongInput,
  type TechniqueNoteDraft,
} from "@/lib/songs";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Check,
  Loader2,
  RotateCw,
  TriangleAlert,
} from "lucide-react";
import {
  type FormEvent,
  type ReactNode,
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react";

export type SaveStatus = "idle" | "success" | "error";

interface SongFormProps {
  mode: "create" | "edit";
  initialDraft: SongDraft;
  isSaving: boolean;
  status: SaveStatus;
  onSave: (input: SongInput) => void;
  onEdit: () => void;
  /** Persist a document via autosave; resolves on success, rejects on failure. */
  onAutosave?: (document: ChordDocument, draft: SongDraft) => Promise<void>;
  /** True once the song exists on the backend and autosave may run. */
  autosaveEnabled?: boolean;
  /** Optional destructive action (e.g. Delete song) shown in the footer. */
  deleteAction?: ReactNode;
}

const FIELD_CLASS =
  "h-11 rounded-md border-input bg-card text-base shadow-xs focus-visible:ring-ring/40";

/**
 * The editor document carries the running transposition offset alongside the
 * lyrics and chords, so undo and redo restore the offset with the chords.
 */
interface EditorDocument extends ChordDocument {
  transposeOffset: number;
}

/** Attach a transposition offset to a document. */
function withOffset(doc: ChordDocument, offset: number): EditorDocument {
  return { lyrics: doc.lyrics, chords: doc.chords, transposeOffset: offset };
}

/** Read a document's transposition offset, defaulting to 0. */
function readOffset(doc: ChordDocument): number {
  if ("transposeOffset" in doc && typeof doc.transposeOffset === "number") {
    return doc.transposeOffset;
  }
  return 0;
}

/**
 * The shared create/edit song form. Owns the editable draft locally; the page
 * supplies the initial values, the save mutation, and the save status.
 */
export function SongForm({
  mode,
  initialDraft,
  isSaving,
  status,
  onSave,
  onEdit,
  onAutosave,
  autosaveEnabled = false,
  deleteAction,
}: SongFormProps) {
  const [title, setTitle] = useState(initialDraft.title);
  const [artist, setArtist] = useState(initialDraft.artist);
  const [language, setLanguage] = useState<Language>(initialDraft.language);
  const [readiness, setReadiness] = useState<Readiness>(initialDraft.readiness);
  const [notes, setNotes] = useState<TechniqueNoteDraft[]>(initialDraft.notes);
  const [titleError, setTitleError] = useState<string | null>(null);

  const history = useChordHistory(
    withOffset({ lyrics: initialDraft.lyrics, chords: initialDraft.chords }, 0),
  );
  const document = history.document;
  const transposeOffset = readOffset(document);

  // Keep the latest document reachable from the autosave callback.
  const documentRef = useRef(document);
  documentRef.current = document;

  // Readiness and notes are ordinary draft fields. They are folded into the
  // autosave document so a change to either schedules a save, and the latest
  // values are read at save time.
  const readinessRef = useRef(readiness);
  readinessRef.current = readiness;
  const notesRef = useRef(notes);
  notesRef.current = notes;

  const autosaveDocument = useMemo<ChordDocument>(() => {
    // Readiness and notes are not part of the chord document, but a change to
    // either must schedule an autosave, so they are read here to make this
    // memo depend on them.
    void readiness;
    void notes;
    return { lyrics: document.lyrics, chords: document.chords };
  }, [document, readiness, notes]);

  const autosaveSave = useCallback(
    async (doc: ChordDocument) => {
      if (!onAutosave) return;
      const draft: SongDraft = {
        title: initialDraft.title,
        artist: initialDraft.artist,
        language: initialDraft.language,
        lyrics: doc.lyrics,
        chords: doc.chords,
        readiness: readinessRef.current,
        notes: notesRef.current,
        version: initialDraft.version,
      };
      await onAutosave(doc, draft);
    },
    [onAutosave, initialDraft],
  );

  const autosave = useAutosave({
    document: autosaveDocument,
    enabled: autosaveEnabled && onAutosave !== undefined,
    save: autosaveSave,
  });

  const heading = mode === "create" ? "New Song" : "Edit Song";

  function markEdited() {
    onEdit();
  }

  function handleDocumentChange(
    next: ChordDocument,
    options: { coalesce?: boolean },
  ) {
    history.setDocument(withOffset(next, readOffset(document)), {
      coalesce: options.coalesce,
      kind: options.coalesce ? "lyrics" : "chord",
    });
    markEdited();
  }

  function handleTranspose(semitones: number) {
    history.setDocument(
      withOffset(
        transposeDocument(document, semitones),
        readOffset(document) + semitones,
      ),
      { kind: "transpose" },
    );
    markEdited();
  }

  function handleUndo() {
    history.undo();
    markEdited();
  }

  function handleRedo() {
    history.redo();
    markEdited();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (title.trim() === "") {
      setTitleError("Please enter a title before saving.");
      return;
    }
    setTitleError(null);
    onSave({
      title,
      artist,
      language,
      lyrics: documentRef.current.lyrics,
      chords: documentRef.current.chords.map((chord, index) => ({
        id: BigInt(index + 1),
        symbol: chord.symbol,
        line: BigInt(chord.line),
        column: BigInt(chord.column),
        anchorText: chord.anchorText,
        orphaned: chord.orphaned,
      })),
      readiness,
      notes: notes.map((note, index) => ({
        id: BigInt(index + 1),
        text: note.text,
        kind: note.kind,
        stageCue: note.stageCue,
      })),
    });
  }

  const autosaveStatus = autosaveEnabled ? autosave.status : "idle";

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      data-ocid="song_form.panel"
      className="rounded-lg border border-border bg-card p-8 shadow-subtle"
    >
      <div className="flex flex-col gap-1 border-b border-border pb-6">
        <span className="label-eyebrow">
          {mode === "create" ? "Add to your library" : "Refine this entry"}
        </span>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
          {heading}
        </h1>
      </div>

      <div className="mt-6 flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Label htmlFor="song-title" className="text-sm font-medium">
            Title <span className="text-accent">*</span>
          </Label>
          <Input
            id="song-title"
            data-ocid="song_form.title_input"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              if (titleError) setTitleError(null);
              markEdited();
            }}
            placeholder="e.g. Hallelujah"
            autoComplete="off"
            aria-invalid={titleError ? true : undefined}
            aria-describedby={titleError ? "song-title-error" : undefined}
            className={FIELD_CLASS}
          />
          {titleError ? (
            <p
              id="song-title-error"
              data-ocid="song_form.title_error"
              className="flex items-center gap-1.5 text-sm text-destructive"
            >
              <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
              {titleError}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="song-artist" className="text-sm font-medium">
            Artist or Composer
          </Label>
          <Input
            id="song-artist"
            data-ocid="song_form.artist_input"
            value={artist}
            onChange={(event) => {
              setArtist(event.target.value);
              markEdited();
            }}
            placeholder="e.g. Leonard Cohen"
            autoComplete="off"
            className={FIELD_CLASS}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="song-language" className="text-sm font-medium">
            Language
          </Label>
          <Select
            value={language}
            onValueChange={(value) => {
              setLanguage(value as Language);
              markEdited();
            }}
          >
            <SelectTrigger
              id="song-language"
              data-ocid="song_form.language_select"
              className="h-11 w-full rounded-md border-input bg-card text-base shadow-xs"
            >
              <SelectValue placeholder="Choose a language" />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <ReadinessSelect
          value={readiness}
          onChange={(next) => {
            setReadiness(next);
            markEdited();
          }}
        />

        <div className="flex flex-col gap-2">
          <Label className="text-sm font-medium">Lyrics &amp; Chords</Label>
          <ChordEditor
            document={document}
            onChange={handleDocumentChange}
            onTranspose={handleTranspose}
            transposeOffset={transposeOffset}
            canUndo={history.canUndo}
            canRedo={history.canRedo}
            onUndo={handleUndo}
            onRedo={handleRedo}
            statusSlot={
              autosaveEnabled ? (
                <AutosaveStatus
                  status={autosaveStatus}
                  onRetry={autosave.retry}
                />
              ) : null
            }
          />
        </div>

        <TechniqueNotes
          notes={notes}
          onChange={(next) => {
            setNotes(next);
            markEdited();
          }}
        />
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-border pt-6">
        <Button
          type="submit"
          data-ocid="song_form.save_button"
          disabled={isSaving}
          className="h-11 rounded-md px-6 text-base"
        >
          {isSaving ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : null}
          Save
        </Button>

        <div aria-live="polite" className="min-h-6">
          {status === "success" ? (
            <span
              data-ocid="song_form.success_state"
              className="flex items-center gap-1.5 text-sm font-medium text-success"
            >
              <Check className="size-4 shrink-0" aria-hidden="true" />
              Song saved.
            </span>
          ) : null}
          {status === "error" ? (
            <span
              data-ocid="song_form.error_state"
              className="flex items-center gap-1.5 text-sm font-medium text-destructive"
            >
              <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
              Save failed — please try again.
            </span>
          ) : null}
        </div>

        <Link
          to="/"
          data-ocid="song_form.back_link"
          className="ml-auto inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium text-muted-foreground transition-smooth hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Library
        </Link>

        {deleteAction ? <div className="ml-2">{deleteAction}</div> : null}
      </div>
    </form>
  );
}

interface AutosaveStatusProps {
  status: "idle" | "saving" | "saved" | "error";
  onRetry: () => void;
}

/** The autosave status line shown near the editor. */
function AutosaveStatus({ status, onRetry }: AutosaveStatusProps) {
  if (status === "saving") {
    return (
      <span
        data-ocid="chord_editor.autosave_saving"
        className="flex items-center gap-1.5 text-sm text-muted-foreground"
      >
        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        Saving…
      </span>
    );
  }
  if (status === "saved") {
    return (
      <span
        data-ocid="chord_editor.autosave_saved"
        className="flex items-center gap-1.5 text-sm font-medium text-success"
      >
        <Check className="size-3.5" aria-hidden="true" />
        Saved
      </span>
    );
  }
  if (status === "error") {
    return (
      <span
        data-ocid="chord_editor.autosave_error"
        className="flex flex-wrap items-center gap-2 text-sm font-medium text-destructive"
      >
        <TriangleAlert className="size-3.5" aria-hidden="true" />
        Save failed — please try again.
        <Button
          type="button"
          variant="outline"
          size="sm"
          data-ocid="chord_editor.autosave_retry_button"
          onClick={onRetry}
          className="h-7 rounded-md px-2"
        >
          <RotateCw className="size-3.5" aria-hidden="true" />
          Retry
        </Button>
      </span>
    );
  }
  return null;
}
