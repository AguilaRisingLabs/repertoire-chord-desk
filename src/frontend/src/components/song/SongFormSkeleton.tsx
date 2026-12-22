import { Skeleton } from "@/components/ui/skeleton";

const SKELETON_ROWS = ["title", "artist", "language", "lyrics"] as const;

/** Layout-matched placeholder shown while an existing song is fetched. */
export function SongFormSkeleton() {
  return (
    <div
      data-ocid="song_form.loading_state"
      aria-busy="true"
      aria-label="Loading song"
      className="rounded-lg border border-border bg-card p-8 shadow-subtle"
    >
      <div className="flex flex-col gap-2 border-b border-border pb-6">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-8 w-48" />
      </div>
      <div className="mt-6 flex flex-col gap-6">
        {SKELETON_ROWS.map((row) => (
          <div key={row} className="flex flex-col gap-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton
              className={row === "lyrics" ? "h-64 w-full" : "h-11 w-full"}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
