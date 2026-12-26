mixin () {
  public query func getApiDoc() : async Text {
    "# Song Library Backend\n" #
    "\n" #
    "A private, per-account song library with anchored chord placement, a practice readiness status, and technique notes with stage cues. Every song belongs to exactly one Internet Identity principal, and every song method is caller-scoped: a caller can only ever read or modify their own songs.\n" #
    "\n" #
    "## Authentication and identity\n" #
    "\n" #
    "- `createSong`, `updateSong`, `deleteSong`, `listSongs`, and `getSong` are caller-scoped. They work for any caller, including anonymous ones, but each caller sees only the songs it created. Sign in with Internet Identity through the app frontend so the caller principal is stable across sessions.\n" #
    "- The app frontend pins an Internet Identity derivation origin, published at `/.well-known/ii-derivation-origin` when available. An agent already holding the user's Internet Identity authorization derives the correct per-app principal against that origin (for example `icp identity link web <name> --app <host>`). Such a delegation acts with the user's full authority in this app until it expires.\n" #
    "- A principal that never signed in through the app's own frontend is a different principal than the one the frontend registered, so it sees an empty library.\n" #
    "\n" #
    "## Methods\n" #
    "\n" #
    "### `createSong(input : SongInput) : async Song`\n" #
    "\n" #
    "Creates a song owned by the caller. `input` has `title` (required), `artist` (optional, may be empty), `language` (one of `english`, `spanish`, `portuguese`, `french`, `other`), `lyrics` (free text), `chords` (the initial chord set, may be empty), `readiness` (one of `learning`, `rehearsing`, `readyToPerform`), `notes` (the initial technique-note set, may be empty), and `baseVersion` (ignored on create). A blank or whitespace-only `title` traps with `Song title is required`. On success the backend assigns a fresh `id`, sets `owner` to the caller, stamps `createdAt` and `updatedAt` with the current time in nanoseconds, stores the supplied `chords`, `readiness`, and `notes`, and sets `version = 0`. Returns the stored song.\n" #
    "\n" #
    "### `updateSong(id : Nat, input : SongInput) : async Song`\n" #
    "\n" #
    "Replaces the editable fields (`title`, `artist`, `language`, `lyrics`, `chords`, `readiness`, `notes`) of the caller's own song `id`, refreshes `updatedAt`, and increments `version` by one, preserving `id`, `owner`, and `createdAt`. Traps with `Song not found` when the caller has no song with that id (including another principal's song), and with `Song title is required` for a blank title. When `input.baseVersion` is non-null and does not equal the stored `version`, the write is rejected with `This song was changed elsewhere. Reload and try again.` and nothing changes, so an earlier save can never overwrite a newer edit. A null `baseVersion` is an unconditional write.\n" #
    "\n" #
    "### `deleteSong(id : Nat) : async ()`\n" #
    "\n" #
    "Deletes the caller's own song `id` from their Library. Ownership is enforced on the backend: a caller can only delete songs they own. When the caller has no song with that id — the id is unknown, or it belongs to another principal — the call traps with `Song not found` and changes nothing; the backend never reveals that another user's song exists. As part of the same successful deletion, every entry whose `songId` equals the deleted id is removed from every setlist the caller owns, while those setlists themselves (name, other entries) remain and their remaining entries keep their existing order. Setlists that did not use the song are left untouched; a setlist that ends up with no entries is kept, not deleted. Each setlist that used the song gets a refreshed `updatedAt` and its `version` incremented by one, so a client holding a stale version sees the existing stale-version behavior rather than silently overwriting. Removing a single entry from a setlist remains a separate operation via `updateSetlist` (send a new `entries` array); that action removes only the chosen entry and does not affect the song.\n" #
    "\n" #
    "### `listSongs() : async [Song]`\n" #
    "\n" #
    "Returns only the caller's songs, newest first (descending `id`). A brand-new caller gets an empty array.\n" #
    "\n" #
    "### `getSong(id : Nat) : async ?Song`\n" #
    "\n" #
    "Returns the caller's own song with `id`, or `null` when it does not exist or is not owned by the caller. Never returns another principal's song.\n" #
    "\n" #
    "## Data model\n" #
    "\n" #
    "`Song` = `{ id : Nat; title : Text; artist : Text; language : Language; lyrics : Text; owner : Principal; createdAt : Int; updatedAt : Int; chords : [Chord]; readiness : Readiness; notes : [TechniqueNote]; version : Nat }`. Timestamps are nanoseconds since the Unix epoch (signed `Int`). `lyrics` is stored and returned verbatim: line breaks (including intentional blank lines), accents, and punctuation are preserved exactly.\n" #
    "\n" #
    "`Chord` = `{ id : Nat; symbol : Text; line : Nat; column : Nat; anchorText : Text; orphaned : Bool }`. Chords are anchored to lyric text, not to pixels, so they survive text inserted before them, line wrapping, and window resize:\n" #
    "\n" #
    "- `id` is a stable identifier of the chord within its song, used by the client to edit, move, remove, and undo/redo a specific chord.\n" #
    "- `symbol` is the chord symbol exactly as typed, e.g. `C`, `Am`, `G7`, `D/F#`. Stored verbatim; transposition rewrites this text.\n" #
    "- `line` is the zero-based index of the lyric line the chord sits on (line 0 is the first line of `lyrics`; lines are separated by `\\n`).\n" #
    "- `column` is the zero-based character offset within that line where the chord changes (the syllable the chord is played over).\n" #
    "- `anchorText` is the short lyric substring the chord is attached to (the text starting at `column` on `line`). It is used to re-anchor the chord when text is inserted before it and to detect orphaning. It may be empty when the chord is at end-of-line or orphaned.\n" #
    "- `orphaned` is `true` when the lyric text carrying the chord was deleted. An orphaned chord is kept (never silently dropped) so the user can reposition it; the UI flags it as needing placement.\n" #
    "\n" #
    "`Readiness` is a variant with exactly three values: `learning`, `rehearsing`, and `readyToPerform`. `learning` is the default for both existing and new songs.\n" #
    "\n" #
    "`TechniqueNote` = `{ id : Nat; text : Text; kind : NoteKind; stageCue : Bool }`:\n" #
    "\n" #
    "- `id` is a stable identifier of the note within its song, assigned by the client and stored as given (never renumbered).\n" #
    "- `text` is the short free-text note, stored verbatim.\n" #
    "- `kind` is the note's label: one of `strumming`, `arpeggio`, `reminder`, `other`.\n" #
    "- `stageCue` is `true` when the note is a Stage cue, shown prominently in Practice View.\n" #
    "\n" #
    "`notes` is an ordered array: array order is the user's add order and is preserved exactly. The backend stores notes and their `stageCue` flags as given; it never reorders or renumbers them.\n" #
    "\n" #
    "Songs created before chord support load with `chords = []` and `version = 0`. Songs created before Stage 3 load with `readiness = learning` and `notes = []`, with their `lyrics`, `chords`, and `version` preserved exactly.\n" #
    "\n" #
    "## Errors and retry safety\n" #
    "\n" #
    "- `createSong` and `updateSong` trap (reject) on invalid input or a stale version; a trap rolls back the message, so a failed save leaves state unchanged and is safe to retry.\n" #
    "- `createSong` is not idempotent: each successful call creates a new song with a new id. Retrying after a successful save creates a duplicate.\n" #
    "- `updateSong` with a matching `baseVersion` is idempotent for the same input except that each successful call increments `version` and advances `updatedAt`; re-sending the same `baseVersion` after a successful save is rejected as stale, which is the intended protection against overwriting a newer edit.\n" #
    "- `deleteSong` is destructive and not idempotent across retries: the first successful call deletes the song and cleans up its setlist entries; retrying the same id afterwards traps with `Song not found` because the song no longer exists. A trap rolls back the message, so a failed deletion leaves the song and setlists unchanged and is safe to retry.\n" #
    "\n" #
    "## OQL\n" #
    "\n" #
    "`schema()` and `execute(qJson)` expose the `song` entity scoped per user: a caller reads only their own songs through OQL, and anonymous callers read none. The `readiness` column is the readiness tag as text (`learning`, `rehearsing`, `readyToPerform`), and the `notes` column is the note texts joined by newlines.\n" #
    "\n" #
    "The `setlist` entity is also exposed, scoped per user: a caller reads only their own setlists through OQL, and anonymous callers read none. Its `entryCount` column is the number of entries and its `entryNotes` column is the entry notes joined by ` | `.\n" #
    "\n" #
    "## Setlists\n" #
    "\n" #
    "Private setlists let a signed-in user group songs from their own library into an ordered performance list. Every setlist belongs to exactly one principal, and every setlist method is caller-scoped: a caller can only ever read or modify their own setlists, and can only add songs from their own library.\n" #
    "\n" #
    "### `createSetlist(input : SetlistInput) : async Setlist`\n" #
    "\n" #
    "Creates a setlist owned by the caller. `input` has `name` (required), `entries` (ordered `[SetlistEntry]`, may be empty), and `baseVersion` (ignored on create). A blank or whitespace-only `name` traps with `Setlist name is required`. Every entry's `songId` must exist in the caller's own song library, otherwise the call traps with `Song not found in your library`. On success the backend assigns a fresh per-caller `id`, sets `owner` to the caller, stamps `createdAt` and `updatedAt` with the current time in nanoseconds, stores `entries` in the given order, and sets `version = 0`. Returns the stored setlist.\n" #
    "\n" #
    "### `updateSetlist(id : Nat, input : SetlistInput) : async Setlist`\n" #
    "\n" #
    "Replaces `name` and `entries` (order preserved exactly as supplied) of the caller's own setlist `id`, refreshes `updatedAt`, and increments `version` by one, preserving `id`, `owner`, and `createdAt`. Traps with `Setlist not found` when the caller has no setlist with that id (including another principal's setlist), with `Setlist name is required` for a blank name, and with `Song not found in your library` when an entry references a song not in the caller's own library. When `input.baseVersion` is non-null and does not equal the stored `version`, the write is rejected with `This setlist was changed elsewhere. Reload and try again.` and nothing changes, so an earlier save can never overwrite a newer edit. A null `baseVersion` is an unconditional write.\n" #
    "\n" #
    "### `listSetlists() : async [Setlist]`\n" #
    "\n" #
    "Returns only the caller's setlists, newest first (descending `id`). A brand-new caller gets an empty array.\n" #
    "\n" #
    "### `getSetlist(id : Nat) : async ?Setlist`\n" #
    "\n" #
    "Returns the caller's own setlist with `id`, or `null` when it does not exist or is not owned by the caller. Never returns another principal's setlist.\n" #
    "\n" #
    "### Setlist data model\n" #
    "\n" #
    "`Setlist` = `{ id : Nat; name : Text; owner : Principal; createdAt : Int; updatedAt : Int; entries : [SetlistEntry]; version : Nat }`. Timestamps are nanoseconds since the Unix epoch (signed `Int`).\n" #
    "\n" #
    "`SetlistEntry` = `{ songId : Nat; note : Text }`. `songId` is the `Song.id` of a song in the caller's own library. `note` is an optional free-text note for that entry (for example `Capo 2` or `Play in E`), empty `Text` when absent. The note belongs to the setlist entry only and never modifies the saved song or its chords.\n" #
    "\n" #
    "`SetlistInput` = `{ name : Text; entries : [SetlistEntry]; baseVersion : ?Nat }`.\n" #
    "\n" #
    "`SetlistError` is a variant with `notFound`, `invalidName`, `staleVersion`, and `invalidEntry`. These are surfaced to callers as traps with the messages above.\n" #
    "\n" #
    "`entries` is ordered: array order is the setlist order. The backend stores entries exactly as supplied and never reorders them; reordering is done by the client sending a new `entries` array in the desired order. Removing an entry removes only that setlist entry; the song itself stays in the caller's library unchanged.\n" #
    "\n" #
    "### Setlist errors and retry safety\n" #
    "\n" #
    "- `createSetlist` and `updateSetlist` trap (reject) on invalid input, a missing song, or a stale version; a trap rolls back the message, so a failed save leaves state unchanged and is safe to retry.\n" #
    "- `createSetlist` is not idempotent: each successful call creates a new setlist with a new id. Retrying after a successful save creates a duplicate.\n" #
    "- `updateSetlist` with a matching `baseVersion` is idempotent for the same input except that each successful call increments `version` and advances `updatedAt`; re-sending the same `baseVersion` after a successful save is rejected as stale, which is the intended protection against overwriting a newer edit."
  };
};
