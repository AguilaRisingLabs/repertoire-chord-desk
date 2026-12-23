mixin () {
  public query func getApiDoc() : async Text {
    "# Song Library Backend\n" #
    "\n" #
    "A private, per-account song library with anchored chord placement, a practice readiness status, and technique notes with stage cues. Every song belongs to exactly one Internet Identity principal, and every song method is caller-scoped: a caller can only ever read or modify their own songs.\n" #
    "\n" #
    "## Authentication and identity\n" #
    "\n" #
    "- `createSong`, `updateSong`, `listSongs`, and `getSong` are caller-scoped. They work for any caller, including anonymous ones, but each caller sees only the songs it created. Sign in with Internet Identity through the app frontend so the caller principal is stable across sessions.\n" #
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
    "\n" #
    "## OQL\n" #
    "\n" #
    "`schema()` and `execute(qJson)` expose the `song` entity scoped per user: a caller reads only their own songs through OQL, and anonymous callers read none. The `readiness` column is the readiness tag as text (`learning`, `rehearsing`, `readyToPerform`), and the `notes` column is the note texts joined by newlines."
  };
};
