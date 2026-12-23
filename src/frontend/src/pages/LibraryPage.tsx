import { LibraryEmptyState } from "@/components/library/LibraryEmptyState";
import { LibrarySkeleton } from "@/components/library/LibrarySkeleton";
import { SongList } from "@/components/library/SongList";
import { useSongs } from "@/hooks/useQueries";
import { READINESS_OPTIONS, type Readiness } from "@/lib/songs";
import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState } from "react";

type ReadinessFilter = Readiness | "all";

const FILTER_OPTIONS: { value: ReadinessFilter; label: string }[] = [
  { value: "all", label: "All" },
  ...READINESS_OPTIONS.map((option) => ({
    value: option.value,
    label: option.label,
  })),
];

/** The signed-in account's private song library. */
export default function LibraryPage() {
  const { data: songs, isPending, isError } = useSongs();
  const [filter, setFilter] = useState<ReadinessFilter>("all");

  const allSongs = songs ?? [];
  const totalCount = allSongs.length;
  const visibleSongs =
    filter === "all"
      ? allSongs
      : allSongs.filter((song) => song.readiness === filter);
  const shownCount = visibleSongs.length;

  return (
    <section data-ocid="library.page" className="mx-auto max-w-3xl px-8 py-12">
      <div className="flex items-end justify-between gap-6">
        <div className="space-y-2">
          <p className="label-eyebrow">Your songs · {shownCount}</p>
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

      {!isPending && !isError && totalCount > 0 ? (
        <div
          data-ocid="library.filter"
          className="mt-8 flex flex-wrap items-center gap-2"
        >
          <span className="label-eyebrow mr-1">Readiness</span>
          {FILTER_OPTIONS.map((option) => {
            const active = filter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                data-ocid={`library.filter.${option.value}`}
                aria-pressed={active}
                onClick={() => setFilter(option.value)}
                className={
                  active
                    ? "rounded-full border border-primary bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground transition-smooth focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    : "rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground transition-smooth hover:border-primary/40 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                }
              >
                {option.label}
              </button>
            );
          })}
        </div>
      ) : null}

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
        ) : totalCount === 0 ? (
          <LibraryEmptyState />
        ) : shownCount === 0 ? (
          <p
            data-ocid="library.filter_empty_state"
            className="rounded-lg border border-dashed border-border bg-card px-6 py-10 text-center text-sm text-muted-foreground shadow-subtle"
          >
            No songs match this filter.
          </p>
        ) : (
          <SongList songs={visibleSongs} />
        )}
      </div>
    </section>
  );
}
