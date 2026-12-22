import { LibraryEmptyState } from "@/components/library/LibraryEmptyState";
import { LibrarySkeleton } from "@/components/library/LibrarySkeleton";
import { SongList } from "@/components/library/SongList";
import { useSongs } from "@/hooks/useQueries";
import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";

/** The signed-in account's private song library. */
export default function LibraryPage() {
  const { data: songs, isPending, isError } = useSongs();
  const count = songs?.length ?? 0;

  return (
    <section data-ocid="library.page" className="mx-auto max-w-3xl px-8 py-12">
      <div className="flex items-end justify-between gap-6">
        <div className="space-y-2">
          <p className="label-eyebrow">Your songs · {count}</p>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-foreground">
            Library
          </h1>
        </div>
        <Link
          to="/songs/new"
          data-ocid="library.new_song_button"
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-xs transition-smooth hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Plus className="size-4" aria-hidden="true" />
          New Song
        </Link>
      </div>

      <div className="mt-8">
        {isPending ? (
          <LibrarySkeleton />
        ) : isError ? (
          <p
            data-ocid="library.error_state"
            className="rounded-lg border border-destructive/40 bg-card px-6 py-5 text-sm text-destructive shadow-subtle"
          >
            We couldn&apos;t load your songs. Please refresh and try again.
          </p>
        ) : count === 0 ? (
          <LibraryEmptyState />
        ) : (
          <SongList songs={songs ?? []} />
        )}
      </div>
    </section>
  );
}
