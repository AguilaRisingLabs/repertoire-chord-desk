/// Shared data contract for the private song library with anchored chord
/// placement (features wi-song-library, wi-chord-editor).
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
///   listSongs() : async [Song];
///   getSong(id : Nat) : async ?Song;
///
/// Semantics:
/// - Every method is caller-scoped: `owner` is always the caller principal and
///   only the caller's own songs are ever returned or mutated.
/// - `createSong` assigns a fresh `id`, sets `owner = caller`, stamps
///   `createdAt` and `updatedAt` with `Time.now()` (Int nanoseconds), stores the
///   supplied `chords`, and sets `version = 0`. `baseVersion` is ignored on
///   create.
/// - `updateSong` replaces the editable fields (including `chords`) of the
///   caller's own song, refreshes `updatedAt`, and increments `version` by one.
///   It preserves `id`, `owner`, and `createdAt`. When `baseVersion` is
///   non-null and does not equal the stored `version`, the write is rejected
///   with `#staleVersion` and nothing changes (an earlier save cannot overwrite
///   a newer edit). A null `baseVersion` on update is treated as an
///   unconditional write.
/// - `listSongs` returns only the caller's songs.
/// - `getSong` returns the caller's own song, or `null` when it does not exist
///   or is not owned by the caller.
/// - `lyrics` is stored and returned verbatim: line breaks, accents, and
///   punctuation are never trimmed or normalised.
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
    /// The `version` the client last read, for optimistic concurrency on
    /// update. Null on create; null on update means an unconditional write.
    baseVersion : ?Nat;
  };

  /// Caller-visible failure reasons for song operations.
  public type SongError = {
    #notFound;
    #invalidTitle;
    /// The supplied `baseVersion` does not match the stored `version`: a newer
    /// edit already exists, so this write is rejected.
    #staleVersion;
  };
};
