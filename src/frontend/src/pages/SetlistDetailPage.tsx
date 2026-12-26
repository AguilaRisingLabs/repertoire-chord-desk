import { AddSongPicker } from "@/components/setlists/AddSongPicker";
import { SetlistEntries } from "@/components/setlists/SetlistEntries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  isStaleSetlistError,
  useSetlist,
  useSongs,
  useUpdateSetlist,
} from "@/hooks/useQueries";
import {
  type SetlistDraft,
  type SetlistEntryDraft,
  type SetlistView,
  buildSetlistInput,
  isValidSetlistName,
  moveEntryDown,
  moveEntryUp,
  toSetlistView,
} from "@/lib/setlists";
import type { Song } from "@/lib/songs";
import { Link, useParams } from "@tanstack/react-router";
import { ArrowLeft, Check, Loader2, TriangleAlert } from "lucide-react";
import { useMemo, useRef, useState } from "react";

type SaveStatus = "idle" | "success" | "error";

const BACK_LINK_CLASS =
  "inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-muted-foreground transition-smooth hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/** The setlist detail screen: rename, reorder, note, add, remove, and save. */
export default function SetlistDetailPage() {
  const params = useParams({ strict: false });
  const rawId = (params as { id?: string }).id;
  const setlistId = rawId !== undefined ? BigInt(rawId) : undefined;

  return (
    <section data-ocid="setlist.page" className="mx-auto max-w-3xl px-8 py-12">
      {setlistId === undefined ? (
        <SetlistNotFound />
      ) : (
        <LoadedSetlist id={setlistId} />
      )}
    </section>
  );
}

function SetlistNotFound() {
  return (
    <div
      data-ocid="setlist.not_found_state"
      className="rounded-lg border border-border bg-card p-8 text-center shadow-subtle"
    >
      <p className="font-display text-xl font-semibold text-foreground">
        Setlist not found.
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        It may have been removed, or it belongs to another account.
      </p>
      <Link
        to="/setlists"
        data-ocid="setlist.back_link"
        className={`${BACK_LINK_CLASS} mt-6`}
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Setlists
      </Link>
    </div>
  );
}

function LoadedSetlist({ id }: { id: bigint }) {
  const setlistQuery = useSetlist(id);
  const songsQuery = useSongs();

  if (setlistQuery.isLoading) {
    return (
      <div
        data-ocid="setlist.loading_state"
        className="space-y-4"
        aria-busy="true"
      >
        <div className="h-5 w-32 animate-pulse rounded bg-muted" />
        <div className="h-11 w-full animate-pulse rounded-md bg-muted" />
        <div className="h-40 w-full animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }

  if (setlistQuery.isError) {
    return (
      <div
        data-ocid="setlist.error_state"
        className="rounded-lg border border-border bg-card p-8 text-center shadow-subtle"
      >
        <p className="font-display text-xl font-semibold text-foreground">
          We couldn&apos;t load this setlist.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Please refresh and try again.
        </p>
        <Link
          to="/setlists"
          data-ocid="setlist.back_link"
          className={`${BACK_LINK_CLASS} mt-6`}
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Setlists
        </Link>
      </div>
    );
  }

  const setlist = setlistQuery.data;
  if (!setlist) {
    return <SetlistNotFound />;
  }

  return (
    <SetlistEditor
      key={setlist.id.toString()}
      setlist={toSetlistView(setlist)}
      songs={songsQuery.data ?? []}
    />
  );
}

interface SetlistEditorProps {
  setlist: SetlistView;
  songs: Song[];
}

/**
 * The editable setlist. Every change (rename, add, reorder, remove, note) is
 * local draft state until "Save setlist" writes it with the loaded version as
 * `baseVersion`.
 */
function SetlistEditor({ setlist, songs }: SetlistEditorProps) {
  const updateSetlist = useUpdateSetlist();
  const [draft, setDraft] = useState<SetlistDraft>({
    name: setlist.name,
    entries: setlist.entries,
  });
  const [nameInput, setNameInput] = useState(setlist.name);
  const [nameError, setNameError] = useState<string | null>(null);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const versionRef = useRef(setlist.version);

  const songsById = useMemo(() => {
    const map = new Map<number, Song>();
    for (const song of songs) map.set(Number(song.id), song);
    return map;
  }, [songs]);

  const isDirty = useMemo(() => !draftsEqual(draft, setlist), [draft, setlist]);

  const availableSongs = useMemo(() => {
    const inSetlist = new Set(draft.entries.map((entry) => entry.songId));
    return songs.filter((song) => !inSetlist.has(Number(song.id)));
  }, [songs, draft.entries]);

  function markEdited() {
    if (status !== "idle") setStatus("idle");
  }

  function handleRename() {
    if (!isValidSetlistName(nameInput)) {
      setNameError("Please enter a setlist name.");
      return;
    }
    setNameError(null);
    const nextName = nameInput.trim();
    const nextDraft: SetlistDraft = { ...draft, name: nextName };
    setDraft(nextDraft);
    setStatus("idle");
    const input = buildSetlistInput(nextDraft, versionRef.current);
    updateSetlist.mutate(
      { id: BigInt(setlist.id), input },
      {
        onSuccess: (saved) => {
          versionRef.current = saved.version;
          setStatus("success");
        },
        onError: (error) => {
          setStatus("error");
          if (isStaleSetlistError(error)) {
            setNameError(
              "This setlist was changed elsewhere. Reload and try again.",
            );
          }
        },
      },
    );
  }

  function handleNoteChange(index: number, note: string) {
    setDraft((current) => ({
      ...current,
      entries: current.entries.map((entry, i) =>
        i === index ? { ...entry, note } : entry,
      ),
    }));
    markEdited();
  }

  function handleMoveUp(index: number) {
    setDraft((current) => ({
      ...current,
      entries: moveEntryUp(current.entries, index),
    }));
    markEdited();
  }

  function handleMoveDown(index: number) {
    setDraft((current) => ({
      ...current,
      entries: moveEntryDown(current.entries, index),
    }));
    markEdited();
  }

  function handleRemove(index: number) {
    setDraft((current) => ({
      ...current,
      entries: current.entries.filter((_entry, i) => i !== index),
    }));
    markEdited();
  }

  function handleAdd(songId: number) {
    const entry: SetlistEntryDraft = { songId, note: "" };
    setDraft((current) => ({
      ...current,
      entries: [...current.entries, entry],
    }));
    markEdited();
  }

  function handleSave() {
    if (!isValidSetlistName(draft.name)) {
      setNameError("Please enter a setlist name.");
      return;
    }
    setNameError(null);
    setStatus("idle");
    const input = buildSetlistInput(draft, versionRef.current);
    updateSetlist.mutate(
      { id: BigInt(setlist.id), input },
      {
        onSuccess: (saved) => {
          versionRef.current = saved.version;
          setStatus("success");
        },
        onError: (error) => {
          setStatus("error");
          if (isStaleSetlistError(error)) {
            setNameError(
              "This setlist was changed elsewhere. Reload and try again.",
            );
          }
        },
      },
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <Link
          to="/setlists"
          data-ocid="setlist.back_link"
          className={BACK_LINK_CLASS}
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Setlists
        </Link>

        <div className="flex flex-col gap-2">
          <Label htmlFor="setlist-name" className="text-sm font-medium">
            Name
          </Label>
          <div className="flex flex-wrap items-start gap-3">
            <Input
              id="setlist-name"
              data-ocid="setlist.name_input"
              value={nameInput}
              onChange={(event) => {
                setNameInput(event.target.value);
                if (nameError) setNameError(null);
              }}
              placeholder="e.g. Sunday Service"
              autoComplete="off"
              aria-invalid={nameError ? true : undefined}
              aria-describedby={nameError ? "setlist-name-error" : undefined}
              className="h-11 max-w-md flex-1 rounded-md border-input bg-card text-base shadow-xs"
            />
            <Button
              type="button"
              variant="outline"
              data-ocid="setlist.rename_button"
              onClick={handleRename}
              className="h-11 rounded-md px-5"
            >
              Rename
            </Button>
          </div>
          {nameError ? (
            <p
              id="setlist-name-error"
              data-ocid="setlist.name_error"
              className="flex items-center gap-1.5 text-sm text-destructive"
            >
              <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
              {nameError}
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-xl font-semibold text-foreground">
            Running order
          </h2>
          <span className="label-eyebrow">
            {draft.entries.length}{" "}
            {draft.entries.length === 1 ? "song" : "songs"}
          </span>
        </div>
        <SetlistEntries
          entries={draft.entries}
          songsById={songsById}
          onNoteChange={handleNoteChange}
          onMoveUp={handleMoveUp}
          onMoveDown={handleMoveDown}
          onRemove={handleRemove}
        />
      </div>

      <AddSongPicker
        availableSongs={availableSongs}
        libraryEmpty={songs.length === 0}
        onAdd={handleAdd}
      />

      <div className="flex flex-wrap items-center gap-4 border-t border-border pt-6">
        <Button
          type="button"
          data-ocid="setlist.save_button"
          onClick={handleSave}
          disabled={updateSetlist.isPending}
          className="h-11 rounded-md px-6 text-base"
        >
          {updateSetlist.isPending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : null}
          Save setlist
        </Button>

        <div aria-live="polite" className="min-h-6">
          {status === "success" ? (
            <span
              data-ocid="setlist.success_state"
              className="flex items-center gap-1.5 text-sm font-medium text-success"
            >
              <Check className="size-4 shrink-0" aria-hidden="true" />
              Setlist saved.
            </span>
          ) : null}
          {status === "error" ? (
            <span
              data-ocid="setlist.error_state"
              className="flex items-center gap-1.5 text-sm font-medium text-destructive"
            >
              <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
              Save failed — please try again.
            </span>
          ) : null}
        </div>

        {isDirty && status !== "success" ? (
          <span
            data-ocid="setlist.unsaved_hint"
            className="text-sm font-medium text-accent"
          >
            Unsaved changes
          </span>
        ) : null}
      </div>
    </div>
  );
}

/** True when a draft matches the saved setlist (name and ordered entries). */
function draftsEqual(draft: SetlistDraft, saved: SetlistView): boolean {
  if (draft.name.trim() !== saved.name.trim()) return false;
  if (draft.entries.length !== saved.entries.length) return false;
  return draft.entries.every((entry, index) => {
    const other = saved.entries[index];
    return (
      entry.songId === other.songId && entry.note.trim() === other.note.trim()
    );
  });
}
