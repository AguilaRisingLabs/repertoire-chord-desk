import { SetlistCreateForm } from "@/components/setlists/SetlistCreateForm";
import { SetlistList } from "@/components/setlists/SetlistList";
import { Skeleton } from "@/components/ui/skeleton";
import { useSetlists } from "@/hooks/useQueries";
import { toSetlistView } from "@/lib/setlists";
import { ListMusic, Plus } from "lucide-react";
import { useState } from "react";

const SKELETON_IDS = Array.from(
  { length: 3 },
  (_, index) => `setlists-skeleton-${index}`,
);

/** Layout-matched placeholder rows while the setlist list loads. */
function SetlistsSkeleton() {
  return (
    <div
      data-ocid="setlists.loading_state"
      className="overflow-hidden rounded-lg border border-border bg-card shadow-subtle"
    >
      {SKELETON_IDS.map((id) => (
        <div
          key={id}
          className="flex items-center justify-between gap-6 border-b border-border px-6 py-5 last:border-b-0"
        >
          <div className="space-y-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-32" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
}

/** The signed-in account's private setlists. */
export default function SetlistsPage() {
  const { data: setlists, isPending, isError } = useSetlists();
  const [isCreating, setIsCreating] = useState(false);

  const views = (setlists ?? []).map(toSetlistView);
  const totalCount = views.length;

  return (
    <section data-ocid="setlists.page" className="mx-auto max-w-3xl px-8 py-12">
      <div className="flex items-end justify-between gap-6">
        <div className="space-y-2">
          <p className="label-eyebrow">Your setlists · {totalCount}</p>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-foreground">
            Setlists
          </h1>
          <p className="max-w-md text-sm text-muted-foreground">
            Build running orders for gigs and rehearsals from songs in your
            library.
          </p>
        </div>
        <button
          type="button"
          data-ocid="setlists.new_setlist_button"
          onClick={() => setIsCreating(true)}
          className="inline-flex shrink-0 items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-xs transition-smooth hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Plus className="size-4" aria-hidden="true" />
          New Setlist
        </button>
      </div>

      {isCreating ? (
        <div className="mt-8">
          <SetlistCreateForm
            onCreated={() => setIsCreating(false)}
            onCancel={() => setIsCreating(false)}
          />
        </div>
      ) : null}

      <div className="mt-8">
        {isPending ? (
          <SetlistsSkeleton />
        ) : isError ? (
          <p
            data-ocid="setlists.error_state"
            className="rounded-lg border border-destructive/40 bg-card px-6 py-5 text-sm text-destructive shadow-subtle"
          >
            We couldn&apos;t load your setlists. Please refresh and try again.
          </p>
        ) : totalCount === 0 ? (
          <div
            data-ocid="setlists.empty_state"
            className="flex flex-col items-center gap-4 rounded-lg border border-dashed border-border bg-card px-8 py-16 text-center shadow-subtle"
          >
            <span
              aria-hidden="true"
              className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground"
            >
              <ListMusic className="size-5" />
            </span>
            <p className="text-base text-muted-foreground">
              No setlists yet. Create your first setlist.
            </p>
            <button
              type="button"
              data-ocid="setlists.empty_new_button"
              onClick={() => setIsCreating(true)}
              className="inline-flex items-center rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-xs transition-smooth hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              New Setlist
            </button>
          </div>
        ) : (
          <SetlistList setlists={views} />
        )}
      </div>
    </section>
  );
}
