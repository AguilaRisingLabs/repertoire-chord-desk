/// Public caller-scoped song library API.
import Runtime "mo:core/Runtime";
import Types "../types/common";
import SongsLib "../lib/songs";
import SetlistsLib "../lib/setlists";

mixin (
  songStore : SongsLib.SongStore,
  songIdCounters : SongsLib.IdCounters,
  setlistStore : SetlistsLib.SetlistStore,
) {
  public shared ({ caller }) func createSong(input : Types.SongInput) : async Types.Song {
    switch (SongsLib.createSong(songStore, songIdCounters, caller, input)) {
      case (#ok(song)) { song };
      case (#err(_)) { Runtime.trap("Song title is required") };
    };
  };

  public shared ({ caller }) func updateSong(id : Nat, input : Types.SongInput) : async Types.Song {
    switch (SongsLib.updateSong(songStore, caller, id, input)) {
      case (#ok(song)) { song };
      case (#err(#notFound)) { Runtime.trap("Song not found") };
      case (#err(#invalidTitle)) { Runtime.trap("Song title is required") };
      case (#err(#staleVersion)) {
        Runtime.trap("This song was changed elsewhere. Reload and try again.");
      };
    };
  };

  /// Delete the caller's own song `id` and, in the same operation, remove its
  /// entries from every setlist the caller owns. Traps with `Song not found`
  /// when the caller has no song with that id (including another principal's
  /// song), changing nothing.
  public shared ({ caller }) func deleteSong(id : Nat) : async () {
    switch (SongsLib.deleteSong(songStore, caller, id)) {
      case (#ok(())) {
        SetlistsLib.removeSongEntries(setlistStore, caller, id);
      };
      case (#err(#notFound)) { Runtime.trap("Song not found") };
      case (#err(#invalidTitle)) { Runtime.trap("Song title is required") };
      case (#err(#staleVersion)) {
        Runtime.trap("This song was changed elsewhere. Reload and try again.");
      };
    };
  };

  public query ({ caller }) func listSongs() : async [Types.Song] {
    SongsLib.listSongs(songStore, caller);
  };

  public query ({ caller }) func getSong(id : Nat) : async ?Types.Song {
    SongsLib.getSong(songStore, caller, id);
  };
};
