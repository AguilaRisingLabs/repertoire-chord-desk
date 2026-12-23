import { AutoscrollControls } from "@/components/practice/AutoscrollControls";
import { PracticeNotes } from "@/components/practice/PracticeNotes";
import { PracticeSheet } from "@/components/practice/PracticeSheet";
import { useSong } from "@/hooks/useQueries";
import { Link, useParams } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

const BACK_LINK_CLASS =
  "inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-muted-foreground transition-smooth hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/**
 * Read-only Practice View for a single song. It composes the header with a way
 * back to the Library, the autoscroll bar, the stage-cue strip and notes, and
 * the practice sheet. Nothing here edits or saves the song.
 */
export default function PracticePage() {
  const params = useParams({ strict: false });
  const rawId = (params as { id?: string }).id;
  const songId = rawId !== undefined ? BigInt(rawId) : undefined;
  const songQuery = useSong(songId);

  return (
    <section
      data-ocid="practice.page"
      className="mx-auto max-w-4xl px-6 py-10 sm:px-8 sm:py-12"
    >
      <Link to="/" data-ocid="practice.back_link" className={BACK_LINK_CLASS}>
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Library
      </Link>

      <div className="mt-6">
        {songQuery.isLoading ? (
          <div
            data-ocid="practice.loading_state"
            className="space-y-3"
            aria-busy="true"
          >
            <div className="h-9 w-2/3 animate-pulse rounded-md bg-muted" />
            <div className="h-4 w-1/3 animate-pulse rounded-md bg-muted" />
            <div className="h-64 w-full animate-pulse rounded-lg bg-muted" />
          </div>
        ) : songQuery.isError ? (
          <div
            data-ocid="practice.error_state"
            className="rounded-lg border border-border bg-card p-8 text-center shadow-subtle"
          >
            <p className="font-display text-xl font-semibold text-foreground">
              We couldn't load this song.
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              It may have been removed, or it belongs to another account.
            </p>
          </div>
        ) : !songQuery.data ? (
          <div
            data-ocid="practice.empty_state"
            className="rounded-lg border border-border bg-card p-8 text-center shadow-subtle"
          >
            <p className="font-display text-xl font-semibold text-foreground">
              Song not found.
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              This song isn't in your library.
            </p>
          </div>
        ) : (
          <div data-ocid="practice.shell" className="space-y-6">
            <AutoscrollControls />
            <PracticeNotes notes={songQuery.data.notes} />
            <PracticeSheet song={songQuery.data} />
          </div>
        )}
      </div>
    </section>
  );
}
