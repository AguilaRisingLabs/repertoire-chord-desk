import { type Song, languageLabel } from "@/lib/songs";
import { Link } from "@tanstack/react-router";

/** One song in the library: serif title, artist/composer, language pill. */
export function SongRow({ song, index }: { song: Song; index: number }) {
  const hasArtist = song.artist.trim() !== "";

  return (
    <li className="border-b border-border last:border-b-0">
      <Link
        to="/songs/$id"
        params={{ id: song.id.toString() }}
        data-ocid={`library.row.${index + 1}`}
        className="group relative flex items-center justify-between gap-6 px-6 py-5 transition-smooth hover:bg-muted/40 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-1 bg-primary opacity-0 transition-smooth group-hover:opacity-100"
        />
        <span className="min-w-0">
          <span className="block truncate font-display text-lg font-semibold text-foreground">
            {song.title}
          </span>
          <span className="mt-0.5 block truncate text-sm text-muted-foreground">
            {hasArtist ? song.artist : "No artist or composer"}
          </span>
        </span>
        <span className="shrink-0 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
          {languageLabel(song.language)}
        </span>
      </Link>
    </li>
  );
}
