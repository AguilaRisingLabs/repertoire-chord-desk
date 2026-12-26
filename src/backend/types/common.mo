/// Shared data contract for the private song library with anchored chord
/// placement (features wi-song-library, wi-chord-editor) plus Stage 3
/// readiness status and technique notes with stage cues
/// (features cap-readiness, cap-technique-notes, cap-practice-view).
///
/// This module is self-contained: it imports nothing and is safe to import from
/// `main.mo`, `lib/*.mo`, and `mixins/*.mo`.
///
/// Service method signatures the implementation must expose (documented here as
/// the authoritative contract; the concrete `public shared` functions live in
/// `mixins/songs-api.mo`):
///
///   createSong(input : SongInput) : async Result.Result<Song, SongError>;
///   updateSong(id : Nat, input : SongInput) : async Result.Result<Song, SongError>;
///   deleteSong(id : Nat) : async Result.Result<(), SongError>;
///   listSongs() : async [Song];
///   getSong(id : Nat) : async ?Song;
///
/// Semantics:
/// - Every method is caller-scoped: `owner` is always the caller principal and
///   only the caller's own songs are ever returned or mutated.
/// - `createSong` assigns a fresh `id`, sets `owner = caller`, stamps
///   `createdAt` and `updatedAt` with `Time.now()` (Int nanoseconds), stores the
///   supplied `chords`, `readiness`, and `notes`, and sets `version = 0`.
///   `baseVersion` is ignored on create. When the caller supplies an empty
///   `readiness`/`notes` (i.e. the client omits them), the backend defaults
///   `readiness` to `#learning` and `notes` to `[]`.
/// - `updateSong` replaces the editable fields (including `chords`,
///   `readiness`, and `notes`) of the caller's own song, refreshes `updatedAt`,
///   and increments `version` by one. It preserves `id`, `owner`, and
///   `createdAt`. When `baseVersion` is non-null and does not equal the stored
///   `version`, the write is rejected with `#staleVersion` and nothing changes
///   (an earlier save cannot overwrite a newer edit). A null `baseVersion` on
///   update is treated as an unconditional write.
/// - `deleteSong` deletes only a song owned by the caller. It returns `#ok(())`
///   on success. When the song does not exist in the caller's own library — the
///   id is unknown, or it belongs to another principal — it returns
///   `#err(#notFound)` and changes nothing. A non-owner is therefore rejected
///   exactly like a missing song: the backend never reveals that another user's
///   song exists. As part of the same operation, `deleteSong` removes every
///   entry whose `songId` equals the deleted id from every setlist owned by the
///   caller, preserving each setlist's remaining entries in their existing
///   order and leaving the setlists themselves (and their other songs) intact.
///   Setlists that end up with no entries are kept, not deleted. `deleteSong`
///   reuses the existing `SongError` variants; no new error variant or result
///   type is introduced for deletion.
/// - Per-entry removal from a setlist is a separate operation: the client sends
///   a new `entries` array through `updateSetlist` (see `SetlistInput`). That
///   action removes only the chosen entry and is unaffected by `deleteSong`.
/// - `listSongs` returns only the caller's songs.
/// - `getSong` returns the caller's own song, or `null` when it does not exist
///   or is not owned by the caller.
/// - `lyrics` is stored and returned verbatim: line breaks (including
///   intentional blank lines), accents, and punctuation are never trimmed or
///   normalised.
///
/// Stage 3 migration contract (enhanced migration chain):
/// - Every existing Stage-2 song must be mapped to `readiness = #learning` and
///   `notes = []`, preserving `lyrics`, `chords`, and `version` exactly. No
///   existing field changes meaning.
/// - `readiness` is a plain variant with `#learning` as the default for both
///   existing and new songs.
/// - `notes` is an ordered array: array order is the user's add order. Note
///   `id`s are assigned by the frontend and are stable within a song; the
///   backend stores them exactly as given (no renumbering, no reordering).
///
/// OQL row-mapping consequence:
/// - The song entity's row projection (the `LanguageValue`-style helpers and
///   the OQL entity adapter) must keep working with the two new fields. The
///   develop task updates those helpers so `readiness` maps to a nullary
///   variant column and `notes` maps to a nested/array column (or is omitted
///   from the row projection) without breaking existing columns.
module {
  /// Supported song languages.
  public type Language = {
    #english;
    #spanish;
    #portuguese;
    #french;
    #other;
  };

  /// A chord anchored to lyric text rather than to a pixel position.
  ///
  /// Anchoring is text-relative so a chord survives text inserted before it,
  /// line wrapping, and window resize, and can be detected as orphaned when its
  /// carrying text is deleted.
  public type Chord = {
    /// Stable identifier of this chord within its song. Unique per song; used
    /// by the client to edit, move, remove, and undo/redo a specific chord.
    id : Nat;
    /// The chord symbol exactly as typed, e.g. "C", "Am", "G7", "D/F#".
    /// Stored verbatim; transposition rewrites this text.
    symbol : Text;
    /// Zero-based index of the lyric line the chord sits on. Line 0 is the
    /// first line of `Song.lyrics`; lines are separated by "\n".
    line : Nat;
    /// Zero-based character offset within that lyric line where the chord
    /// changes (the position of the syllable the chord is played over).
    column : Nat;
    /// The short lyric substring the chord is attached to (the text starting at
    /// `column` on `line`). Used to re-anchor the chord when text is inserted
    /// before it and to detect orphaning when that text is deleted. May be
    /// empty when the chord is placed at end-of-line or is orphaned.
    anchorText : Text;
    /// True when the lyric text carrying this chord was deleted. An orphaned
    /// chord is kept (never silently dropped) so the user can reposition it;
    /// the UI flags it as needing placement.
    orphaned : Bool;
  };

  /// A song's practice readiness. `#learning` is the default for existing and
  /// new songs.
  public type Readiness = {
    /// Still learning the song.
    #learning;
    /// Rehearsing; mostly known.
    #rehearsing;
    /// Ready to perform.
    #readyToPerform;
  };

  /// The kind/label of a technique note.
  public type NoteKind = {
    #strumming;
    #arpeggio;
    #reminder;
    #other;
  };

  /// A short free-text technique note attached to a song.
  ///
  /// Notes are ordered as the user adds them: the array order in
  /// `Song.notes` is the display order. `id` is assigned by the frontend and is
  /// stable within a song; the backend stores it as given.
  public type TechniqueNote = {
    /// Stable identifier of this note within its song, assigned by the client.
    id : Nat;
    /// The note text, stored verbatim.
    text : Text;
    /// Optional label for the note's kind.
    kind : NoteKind;
    /// True when this note is a Stage cue, shown prominently in Practice View.
    stageCue : Bool;
  };

  /// A persisted song owned by exactly one account.
  public type Song = {
    id : Nat;
    title : Text;
    artist : Text;
    language : Language;
    lyrics : Text;
    owner : Principal;
    createdAt : Int;
    updatedAt : Int;
    /// Chords anchored to `lyrics`. Empty for songs created before chord
    /// support (Stage 1 songs load with `chords = []`).
    chords : [Chord];
    /// Practice readiness. Songs created before Stage 3 load with
    /// `readiness = #learning`.
    readiness : Readiness;
    /// Technique notes in the user's add order. Songs created before Stage 3
    /// load with `notes = []`.
    notes : [TechniqueNote];
    /// Monotonically increasing save version, starting at 0 for a new song and
    /// incremented on every successful update. Used to reject stale writes.
    version : Nat;
  };

  /// Editable fields supplied by the client when creating or updating a song.
  public type SongInput = {
    title : Text;
    artist : Text;
    language : Language;
    lyrics : Text;
    /// The full chord set for the song. Replaces the stored chords on update.
    chords : [Chord];
    /// The song's readiness. Replaces the stored readiness on update; defaults
    /// to `#learning` on create when the caller supplies it empty.
    readiness : Readiness;
    /// The full technique-note set for the song, in display order. Replaces the
    /// stored notes on update; defaults to `[]` on create when empty.
    notes : [TechniqueNote];
    /// The `version` the client last read, for optimistic concurrency on
    /// update. Null on create; null on update means an unconditional write.
    baseVersion : ?Nat;
  };

  /// Caller-visible failure reasons for song operations.
  ///
  /// `deleteSong` reuses these variants: `#notFound` covers both a missing song
  /// and a song owned by another principal (never distinguished to the caller).
  public type SongError = {
    #notFound;
    #invalidTitle;
    /// The supplied `baseVersion` does not match the stored `version`: a newer
    /// edit already exists, so this write is rejected.
    #staleVersion;
  };

  /// One song placed in a setlist, with an optional per-entry note.
  ///
  /// The note belongs to this setlist entry only: it never modifies the saved
  /// song or its chords. `note` is empty `Text` when the user has not added one.
  /// Entries are ordered — the array order in `Setlist.entries` is the setlist
  /// order. Ownership is per principal: an entry is only ever part of a setlist
  /// owned by the caller.
  public type SetlistEntry = {
    /// The `Song.id` of a song in the caller's own library.
    songId : Nat;
    /// Optional free-text note for this entry (e.g. "Capo 2", "Play in E").
    /// Empty `Text` when absent. Stored on the entry, never on the song.
    note : Text;
  };

  /// A persisted setlist owned by exactly one account.
  ///
  /// Entries are ordered: the array order of `entries` is the setlist order.
  /// Ownership is per principal — a setlist is only ever returned or mutated
  /// for its owner.
  public type Setlist = {
    id : Nat;
    name : Text;
    owner : Principal;
    createdAt : Int;
    updatedAt : Int;
    /// Ordered entries; array order is the setlist order.
    entries : [SetlistEntry];
    /// Monotonically increasing save version, starting at 0 for a new setlist
    /// and incremented on every successful update. Used to reject stale writes.
    version : Nat;
  };

  /// Editable fields supplied by the client when creating or updating a
  /// setlist. Used for both create (`baseVersion` null) and update
  /// (`baseVersion` = the version the client loaded).
  ///
  /// `entries` is ordered: array order is the setlist order. Ownership is per
  /// principal — the backend only accepts songs from the caller's own library.
  public type SetlistInput = {
    name : Text;
    /// Ordered entries; array order is the setlist order.
    entries : [SetlistEntry];
    /// The `version` the client last read, for optimistic concurrency on
    /// update. Null on create; null on update means an unconditional write.
    baseVersion : ?Nat;
  };

  /// Caller-visible failure reasons for setlist operations.
  public type SetlistError = {
    #notFound;
    #invalidName;
    /// The supplied `baseVersion` does not match the stored `version`: a newer
    /// edit already exists, so this write is rejected.
    #staleVersion;
    /// An entry references a song id that is not in the caller's own library.
    #invalidEntry;
  };
};
