import { Link } from "@tanstack/react-router";
import { Music } from "lucide-react";

/** Shown when the signed-in account has no songs yet. */
export function LibraryEmptyState() {
  return (
    <div
      data-ocid="library.empty_state"
      className="flex flex-col items-center gap-4 rounded-lg border border-dashed border-border bg-card px-8 py-16 text-center shadow-subtle"
    >
      <span
        aria-hidden="true"
        className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground"
      >
        <Music className="size-5" />
      </span>
      <p className="text-base text-muted-foreground">
        No songs yet. Add your first song.
      </p>
      <Link
        to="/songs/new"
        data-ocid="library.empty_new_button"
        className="inline-flex items-center rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-xs transition-smooth hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        New Song
      </Link>
    </div>
  );
}
