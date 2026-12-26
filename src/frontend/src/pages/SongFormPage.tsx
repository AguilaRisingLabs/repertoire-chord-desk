import { type SaveStatus, SongForm } from "@/components/song/SongForm";
import { SongFormSkeleton } from "@/components/song/SongFormSkeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  useCreateSong,
  useDeleteSong,
  useSong,
  useUpdateSong,
} from "@/hooks/useQueries";
import { type ChordDocument, fromBackendChords } from "@/lib/chordDocument";
import {
  EMPTY_SONG_DRAFT,
  type SongDraft,
  type SongInput,
  buildSongInput,
} from "@/lib/songs";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { ArrowLeft, Loader2, Trash2, TriangleAlert } from "lucide-react";
import { useCallback, useRef, useState } from "react";

const BACK_LINK_CLASS =
  "inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-muted-foreground transition-smooth hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/** Create a new song, or edit an existing one when the route carries an id. */
export default function SongFormPage() {
  const params = useParams({ strict: false });
  const rawId = (params as { id?: string }).id;
  const songId = rawId !== undefined ? BigInt(rawId) : undefined;

  return (
    <section
      data-ocid="song_form.page"
      className="mx-auto max-w-3xl px-8 py-12"
    >
      {songId === undefined ? <CreateSongForm /> : <EditSongForm id={songId} />}
    </section>
  );
}

function CreateSongForm() {
  const createSong = useCreateSong();
  const [status, setStatus] = useState<SaveStatus>("idle");

  return (
    <SongForm
      mode="create"
      initialDraft={EMPTY_SONG_DRAFT}
      isSaving={createSong.isPending}
      status={status}
      onEdit={() => setStatus("idle")}
      onSave={(input: SongInput) => {
        setStatus("idle");
        createSong.mutate(input, {
          onSuccess: () => setStatus("success"),
          onError: () => setStatus("error"),
        });
      }}
    />
  );
}

function EditSongForm({ id }: { id: bigint }) {
  const songQuery = useSong(id);
  const updateSong = useUpdateSong();
  const [status, setStatus] = useState<SaveStatus>("idle");

  if (songQuery.isLoading) {
    return <SongFormSkeleton />;
  }

  if (songQuery.isError) {
    return (
      <div
        data-ocid="song_form.error_state"
        className="rounded-lg border border-border bg-card p-8 text-center shadow-subtle"
      >
        <p className="font-display text-xl font-semibold text-foreground">
          We couldn't load this song.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          It may have been removed, or it belongs to another account.
        </p>
        <Link
          to="/"
          data-ocid="song_form.back_link"
          className={`${BACK_LINK_CLASS} mt-6`}
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Library
        </Link>
      </div>
    );
  }

  const song = songQuery.data;
  if (!song) {
    return (
      <div
        data-ocid="song_form.empty_state"
        className="rounded-lg border border-border bg-card p-8 text-center shadow-subtle"
      >
        <p className="font-display text-xl font-semibold text-foreground">
          Song not found.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          This song isn't in your library.
        </p>
        <Link
          to="/"
          data-ocid="song_form.back_link"
          className={`${BACK_LINK_CLASS} mt-6`}
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Library
        </Link>
      </div>
    );
  }

  return (
    <LoadedSongForm
      key={song.id.toString()}
      songId={song.id}
      songTitle={song.title}
      initialDraft={{
        title: song.title,
        artist: song.artist,
        language: song.language,
        lyrics: song.lyrics,
        chords: fromBackendChords(song).chords,
        readiness: song.readiness,
        notes: song.notes.map((note) => ({
          id: note.id.toString(),
          text: note.text,
          kind: note.kind,
          stageCue: note.stageCue,
        })),
        version: Number(song.version),
      }}
      updateSong={updateSong}
      status={status}
      setStatus={setStatus}
    />
  );
}

interface LoadedSongFormProps {
  songId: bigint;
  songTitle: string;
  initialDraft: SongDraft;
  updateSong: ReturnType<typeof useUpdateSong>;
  status: SaveStatus;
  setStatus: (status: SaveStatus) => void;
}

/**
 * The edit form for a loaded song. Tracks the loaded version so every save
 * carries the correct `baseVersion`; after a successful save the version is
 * advanced so an earlier save can never overwrite a newer edit.
 */
function LoadedSongForm({
  songId,
  songTitle,
  initialDraft,
  updateSong,
  status,
  setStatus,
}: LoadedSongFormProps) {
  const versionRef = useRef(initialDraft.version);
  // Serializes every write (autosave and manual Save) so a manual Save waits
  // for any in-flight autosave to finish and then sends the version that
  // autosave advanced to, instead of a stale one that traps on staleVersion.
  const saveChainRef = useRef<Promise<void>>(Promise.resolve());
  const deleteSong = useDeleteSong();
  const navigate = useNavigate();
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const enqueueWrite = useCallback(
    (input: SongInput): Promise<void> => {
      const run = saveChainRef.current.then(async () => {
        // Read the version at send time, after any prior write has settled and
        // advanced versionRef, so concurrent saves never reuse a stale version.
        const saved = await updateSong.mutateAsync({
          id: songId,
          input: { ...input, baseVersion: BigInt(versionRef.current) },
        });
        versionRef.current = Number(saved.version);
      });
      // Keep the chain alive even if this write rejects, so later writes run.
      saveChainRef.current = run.catch(() => undefined);
      return run;
    },
    [songId, updateSong],
  );

  const persist = useCallback(
    async (document: ChordDocument, draft: SongDraft) => {
      const input = buildSongInput(
        {
          ...draft,
          lyrics: document.lyrics,
          chords: document.chords,
        },
        { baseVersion: versionRef.current },
      );
      await enqueueWrite(input);
    },
    [enqueueWrite],
  );

  function handleDelete() {
    setDeleteError(null);
    deleteSong.mutate(songId, {
      onSuccess: () => {
        void navigate({ to: "/" });
      },
      onError: () => {
        setDeleteError("Couldn't delete this song. Please try again.");
      },
    });
  }

  const deleteAction = (
    <div className="flex flex-col items-end gap-2">
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            type="button"
            variant="outline"
            data-ocid="song_form.delete_button"
            disabled={deleteSong.isPending}
            className="h-11 rounded-md border-destructive/40 px-4 text-base text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-4" aria-hidden="true" />
            Delete song
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent data-ocid="song_form.delete_dialog">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display">
              Delete "{songTitle}"?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This also removes it from any setlists that use it. This cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              data-ocid="song_form.delete_cancel_button"
              className="h-10 rounded-md px-4"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              data-ocid="song_form.delete_confirm_button"
              disabled={deleteSong.isPending}
              onClick={(event) => {
                event.preventDefault();
                handleDelete();
              }}
              className="h-10 rounded-md bg-destructive px-4 text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteSong.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : null}
              Delete song
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {deleteError ? (
        <p
          data-ocid="song_form.delete_error"
          className="flex items-center gap-1.5 text-sm font-medium text-destructive"
        >
          <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
          {deleteError}
        </p>
      ) : null}
    </div>
  );

  return (
    <SongForm
      mode="edit"
      initialDraft={initialDraft}
      isSaving={updateSong.isPending}
      status={status}
      onEdit={() => setStatus("idle")}
      autosaveEnabled
      onAutosave={persist}
      deleteAction={deleteAction}
      onSave={(input: SongInput) => {
        setStatus("idle");
        enqueueWrite(input).then(
          () => setStatus("success"),
          () => setStatus("error"),
        );
      }}
    />
  );
}
