import { type Song, languageLabel, readinessLabel } from "@/lib/songs";
import { Link } from "@tanstack/react-router";
import { Play } from "lucide-react";

/** Readiness pill class per backend value, using the Stage 3 tokens. */
const READINESS_CLASS: Record<string, string> = {
  learning: "readiness-learning",
  rehearsing: "readiness-rehearsing",
  readyToPerform: "readiness-ready",
};

/**
 * One song in the library: serif title, artist/composer, language pill,
 * readiness badge, and a separate Practice action beside the editor link.
 */
export function SongRow({ song, index }: { song: Song; index: number }) {
  const hasArtist = song.artist.trim() !== "";
  const readinessClass =
    READINESS_CLASS[song.readiness] ?? READINESS_CLASS.learning;

  return (
    <li
      data-ocid={`library.row.${index + 1}`}
      className="group relative flex items-center justify-between gap-4 px-6 py-5 transition-smooth hover:bg-muted/40"
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-1 bg-primary opacity-0 transition-smooth group-hover:opacity-100"
      />
      <Link
        to="/songs/$id"
        params={{ id: song.id.toString() }}
        data-ocid={`library.open_link.${index + 1}`}
        className="min-w-0 flex-1 rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span className="block truncate font-display text-lg font-semibold text-foreground">
          {song.title}
        </span>
        <span className="mt-0.5 block truncate text-sm text-muted-foreground">
          {hasArtist ? song.artist : "No artist or composer"}
        </span>
      </Link>

      <div className="flex shrink-0 items-center gap-3">
        <span
          data-ocid={`library.readiness.${index + 1}`}
          className={`readiness-pill ${readinessClass}`}
        >
          {readinessLabel(song.readiness)}
        </span>
        <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
          {languageLabel(song.language)}
        </span>
        <Link
          to="/songs/$id/practice"
          params={{ id: song.id.toString() }}
          data-ocid={`library.practice_link.${index + 1}`}
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground shadow-xs transition-smooth hover:border-primary/40 hover:bg-primary/5 hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Play className="size-3.5" aria-hidden="true" />
          Practice
        </Link>
      </div>
    </li>
  );
}
