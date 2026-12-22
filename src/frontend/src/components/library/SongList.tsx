import type { Song } from "@/lib/songs";
import { SongRow } from "./SongRow";

/** The signed-in account's songs as a bordered, hairline-divided list. */
export function SongList({ songs }: { songs: Song[] }) {
  return (
    <ul
      data-ocid="library.list"
      className="overflow-hidden rounded-lg border border-border bg-card shadow-subtle"
    >
      {songs.map((song, index) => (
        <SongRow key={song.id.toString()} song={song} index={index} />
      ))}
    </ul>
  );
}
