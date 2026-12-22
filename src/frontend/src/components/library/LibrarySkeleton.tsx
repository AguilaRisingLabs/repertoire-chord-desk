import { Skeleton } from "@/components/ui/skeleton";

const SKELETON_IDS = Array.from(
  { length: 3 },
  (_, index) => `library-skeleton-${index}`,
);

/** Layout-matched placeholder rows while the library loads. */
export function LibrarySkeleton() {
  return (
    <div
      data-ocid="library.loading_state"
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
