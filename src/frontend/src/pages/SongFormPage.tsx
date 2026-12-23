import { type SaveStatus, SongForm } from "@/components/song/SongForm";
import { SongFormSkeleton } from "@/components/song/SongFormSkeleton";
import { useCreateSong, useSong, useUpdateSong } from "@/hooks/useQueries";
import { type ChordDocument, fromBackendChords } from "@/lib/chordDocument";
import {
  EMPTY_SONG_DRAFT,
  type SongDraft,
  type SongInput,
  buildSongInput,
} from "@/lib/songs";
import { Link, useParams } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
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
  initialDraft,
  updateSong,
  status,
  setStatus,
}: LoadedSongFormProps) {
  const versionRef = useRef(initialDraft.version);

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
      const saved = await updateSong.mutateAsync({ id: songId, input });
      versionRef.current = Number(saved.version);
    },
    [songId, updateSong],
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
      onSave={(input: SongInput) => {
        setStatus("idle");
        updateSong.mutate(
          {
            id: songId,
            input: { ...input, baseVersion: BigInt(versionRef.current) },
          },
          {
            onSuccess: (saved) => {
              versionRef.current = Number(saved.version);
              setStatus("success");
            },
            onError: () => setStatus("error"),
          },
        );
      }}
    />
  );
}
