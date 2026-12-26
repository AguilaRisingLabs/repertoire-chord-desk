import type { SetlistView } from "@/lib/setlists";
import { Link } from "@tanstack/react-router";

/** "No songs" / "1 song" / "3 songs" for a setlist entry count. */
function songCountLabel(count: number): string {
  if (count === 0) return "No songs";
  if (count === 1) return "1 song";
  return `${count} songs`;
}

/** Format a nanosecond backend timestamp as a readable date, or a fallback. */
function formatUpdatedAt(timestamp: bigint): string {
  const date = new Date(Number(timestamp / 1_000_000n));
  if (Number.isNaN(date.getTime())) return "Updated recently";
  return `Updated ${date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })}`;
}

/** The signed-in account's setlists as a bordered, hairline-divided list. */
export function SetlistList({ setlists }: { setlists: SetlistView[] }) {
  return (
    <ul
      data-ocid="setlists.list"
      className="overflow-hidden rounded-lg border border-border bg-card shadow-subtle"
    >
      {setlists.map((setlist, index) => (
        <li
          key={setlist.id}
          data-ocid={`setlists.row.${index + 1}`}
          className="group relative flex items-center justify-between gap-4 px-6 py-5 transition-smooth hover:bg-muted/40"
        >
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-1 bg-primary opacity-0 transition-smooth group-hover:opacity-100"
          />
          <Link
            to="/setlists/$id"
            params={{ id: setlist.id.toString() }}
            data-ocid={`setlists.open_link.${index + 1}`}
            className="min-w-0 flex-1 rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span className="block truncate font-display text-lg font-semibold text-foreground">
              {setlist.name}
            </span>
            <span className="mt-0.5 block truncate text-sm text-muted-foreground">
              {formatUpdatedAt(setlist.updatedAt)}
            </span>
          </Link>

          <span
            data-ocid={`setlists.song_count.${index + 1}`}
            className="shrink-0 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
          >
            {songCountLabel(setlist.entries.length)}
          </span>
        </li>
      ))}
    </ul>
  );
}
