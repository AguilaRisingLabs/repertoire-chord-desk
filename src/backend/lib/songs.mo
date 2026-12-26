/// Domain logic for the private song library.
///
/// All functions are caller-scoped: the caller principal is passed in and every
/// read or write is confined to that principal's own song map. Lyrics are stored
/// and returned verbatim (Motoko `Text` is UTF-8 safe; nothing is trimmed).
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";
import Time "mo:core/Time";
import Types "../types/common";

module {
  public type SongStore = Map.Map<Principal, Map.Map<Nat, Types.Song>>;
  public type IdCounters = Map.Map<Principal, Nat>;

  /// True when `text` is empty or only whitespace.
  public func isBlank(text : Text) : Bool {
    text.trim(#predicate(func c = c == ' ' or c == '\t' or c == '\n' or c == '\r')).size() == 0;
  };

  /// The caller's own song map, created on first use.
  func songsOf(store : SongStore, caller : Principal) : Map.Map<Nat, Types.Song> {
    switch (store.get(caller)) {
      case (?songs) { songs };
      case null {
        let songs = Map.empty<Nat, Types.Song>();
        store.add(caller, songs);
        songs;
      };
    };
  };

  /// Create a song owned by `caller`. Returns `#err(#invalidTitle)` for a blank
  /// title; otherwise stores and returns the new song.
  public func createSong(
    store : SongStore,
    counters : IdCounters,
    caller : Principal,
    input : Types.SongInput,
  ) : { #ok : Types.Song; #err : Types.SongError } {
    if (isBlank(input.title)) {
      return #err(#invalidTitle);
    };
    let id = counters.get(caller) ?? 0;
    counters.add(caller, id + 1);
    let now = Time.now();
    let song : Types.Song = {
      id;
      title = input.title;
      artist = input.artist;
      language = input.language;
      lyrics = input.lyrics;
      owner = caller;
      createdAt = now;
      updatedAt = now;
      chords = input.chords;
      readiness = input.readiness;
      notes = input.notes;
      version = 0;
    };
    songsOf(store, caller).add(id, song);
    #ok(song);
  };

  /// Update the caller's own song. Returns `#err(#notFound)` when the caller has
  /// no song with `id`, `#err(#invalidTitle)` for a blank title, and
  /// `#err(#staleVersion)` when `input.baseVersion` is non-null and does not
  /// match the stored `version` (nothing is written in that case). Otherwise
  /// replaces the editable fields (including `chords`), refreshes `updatedAt`,
  /// and increments `version` by one.
  public func updateSong(
    store : SongStore,
    caller : Principal,
    id : Nat,
    input : Types.SongInput,
  ) : { #ok : Types.Song; #err : Types.SongError } {
    let songs = songsOf(store, caller);
    switch (songs.get(id)) {
      case null { #err(#notFound) };
      case (?existing) {
        if (isBlank(input.title)) {
          return #err(#invalidTitle);
        };
        switch (input.baseVersion) {
          case (?base) {
            if (base != existing.version) {
              return #err(#staleVersion);
            };
          };
          case null {};
        };
        let updated : Types.Song = {
          id = existing.id;
          title = input.title;
          artist = input.artist;
          language = input.language;
          lyrics = input.lyrics;
          owner = existing.owner;
          createdAt = existing.createdAt;
          updatedAt = Time.now();
          chords = input.chords;
          readiness = input.readiness;
          notes = input.notes;
          version = existing.version + 1;
        };
        songs.add(id, updated);
        #ok(updated);
      };
    };
  };

  /// The caller's songs, newest first.
  public func listSongs(store : SongStore, caller : Principal) : [Types.Song] {
    let songs = songsOf(store, caller).values().toArray();
    songs.sort(func(a, b) = Nat.compare(b.id, a.id));
  };

  /// The caller's own song with `id`, or `null`.
  public func getSong(store : SongStore, caller : Principal, id : Nat) : ?Types.Song {
    songsOf(store, caller).get(id);
  };

  /// Delete the caller's own song `id`. Returns `#err(#notFound)` when the
  /// caller has no song with `id` (including another principal's song) and
  /// changes nothing; otherwise removes the song from the caller's own map and
  /// returns `#ok(())`. The per-caller id counter is left untouched so ids are
  /// never reused. Setlist cleanup is the caller's responsibility (see
  /// `SetlistsLib.removeSongEntries`).
  public func deleteSong(
    store : SongStore,
    caller : Principal,
    id : Nat,
  ) : { #ok : (); #err : Types.SongError } {
    let songs = songsOf(store, caller);
    if (not songs.containsKey(id)) {
      return #err(#notFound);
    };
    songs.remove(id);
    #ok(());
  };
};
