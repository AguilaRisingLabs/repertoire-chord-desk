/// Domain logic for private setlists.
///
/// All functions are caller-scoped: the caller principal is passed in and every
/// read or write is confined to that principal's own setlist map. Entry order is
/// preserved exactly as supplied (array order is the setlist order). Entry notes
/// live on the setlist entry only and never touch the song store.
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";
import Time "mo:core/Time";
import Types "../types/common";
import SongsLib "songs";

module {
  public type SetlistStore = Map.Map<Principal, Map.Map<Nat, Types.Setlist>>;
  public type SetlistIdCounters = Map.Map<Principal, Nat>;

  /// True when `text` is empty or only whitespace.
  public func isBlank(text : Text) : Bool {
    text.trim(#predicate(func c = c == ' ' or c == '\t' or c == '\n' or c == '\r')).size() == 0;
  };

  /// The caller's own setlist map, created on first use.
  func setlistsOf(store : SetlistStore, caller : Principal) : Map.Map<Nat, Types.Setlist> {
    switch (store.get(caller)) {
      case (?setlists) { setlists };
      case null {
        let setlists = Map.empty<Nat, Types.Setlist>();
        store.add(caller, setlists);
        setlists;
      };
    };
  };

  /// True when every entry references a song in the caller's own library.
  func entriesValid(songStore : SongsLib.SongStore, caller : Principal, entries : [Types.SetlistEntry]) : Bool {
    let songs = switch (songStore.get(caller)) {
      case (?songs) { songs };
      case null { return entries.size() == 0 };
    };
    entries.all(func(entry) = songs.containsKey(entry.songId));
  };

  /// Create a setlist owned by `caller`. Returns `#err(#invalidName)` for a blank
  /// name and `#err(#invalidEntry)` when an entry references a song not in the
  /// caller's own library; otherwise stores and returns the new setlist.
  public func createSetlist(
    store : SetlistStore,
    counters : SetlistIdCounters,
    songStore : SongsLib.SongStore,
    caller : Principal,
    input : Types.SetlistInput,
  ) : { #ok : Types.Setlist; #err : Types.SetlistError } {
    if (isBlank(input.name)) {
      return #err(#invalidName);
    };
    if (not entriesValid(songStore, caller, input.entries)) {
      return #err(#invalidEntry);
    };
    let id = counters.get(caller) ?? 0;
    counters.add(caller, id + 1);
    let now = Time.now();
    let setlist : Types.Setlist = {
      id;
      name = input.name;
      owner = caller;
      createdAt = now;
      updatedAt = now;
      entries = input.entries;
      version = 0;
    };
    setlistsOf(store, caller).add(id, setlist);
    #ok(setlist);
  };

  /// Update the caller's own setlist. Returns `#err(#notFound)` when the caller
  /// has no setlist with `id`, `#err(#invalidName)` for a blank name,
  /// `#err(#staleVersion)` when `input.baseVersion` is non-null and does not
  /// match the stored `version`, and `#err(#invalidEntry)` when an entry
  /// references a song not in the caller's own library (nothing is written in
  /// any error case). Otherwise replaces `name` and `entries` (order preserved),
  /// refreshes `updatedAt`, and increments `version` by one.
  public func updateSetlist(
    store : SetlistStore,
    songStore : SongsLib.SongStore,
    caller : Principal,
    id : Nat,
    input : Types.SetlistInput,
  ) : { #ok : Types.Setlist; #err : Types.SetlistError } {
    let setlists = setlistsOf(store, caller);
    switch (setlists.get(id)) {
      case null { #err(#notFound) };
      case (?existing) {
        if (isBlank(input.name)) {
          return #err(#invalidName);
        };
        switch (input.baseVersion) {
          case (?base) {
            if (base != existing.version) {
              return #err(#staleVersion);
            };
          };
          case null {};
        };
        if (not entriesValid(songStore, caller, input.entries)) {
          return #err(#invalidEntry);
        };
        let updated : Types.Setlist = {
          id = existing.id;
          name = input.name;
          owner = existing.owner;
          createdAt = existing.createdAt;
          updatedAt = Time.now();
          entries = input.entries;
          version = existing.version + 1;
        };
        setlists.add(id, updated);
        #ok(updated);
      };
    };
  };

  /// The caller's setlists, newest first (descending id).
  public func listSetlists(store : SetlistStore, caller : Principal) : [Types.Setlist] {
    let setlists = setlistsOf(store, caller).values().toArray();
    setlists.sort(func(a, b) = Nat.compare(b.id, a.id));
  };

  /// The caller's own setlist with `id`, or `null`.
  public func getSetlist(store : SetlistStore, caller : Principal, id : Nat) : ?Types.Setlist {
    setlistsOf(store, caller).get(id);
  };

  /// Remove every entry whose `songId` equals `songId` from every setlist owned
  /// by `caller`, preserving the order of the remaining entries and leaving the
  /// setlist itself (name, other entries) intact. Only setlists that actually
  /// used the song are rewritten; each rewritten setlist gets a refreshed
  /// `updatedAt` and its `version` incremented by one, matching `updateSetlist`,
  /// so a client holding a stale version sees the existing stale-version
  /// behavior. Setlists that did not use the song are left untouched. Other
  /// principals' setlists are never touched.
  public func removeSongEntries(
    store : SetlistStore,
    caller : Principal,
    songId : Nat,
  ) : () {
    let setlists = setlistsOf(store, caller);
    for ((id, existing) in setlists.entries()) {
      let kept = existing.entries.filter(func(entry) = entry.songId != songId);
      if (kept.size() != existing.entries.size()) {
        let updated : Types.Setlist = {
          id = existing.id;
          name = existing.name;
          owner = existing.owner;
          createdAt = existing.createdAt;
          updatedAt = Time.now();
          entries = kept;
          version = existing.version + 1;
        };
        setlists.add(id, updated);
      };
    };
  };
};
