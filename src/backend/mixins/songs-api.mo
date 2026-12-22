/// Public caller-scoped song library API.
import Runtime "mo:core/Runtime";
import Types "../types/common";
import SongsLib "../lib/songs";

mixin (
  songStore : SongsLib.SongStore,
  songIdCounters : SongsLib.IdCounters,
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

  public query ({ caller }) func listSongs() : async [Types.Song] {
    SongsLib.listSongs(songStore, caller);
  };

  public query ({ caller }) func getSong(id : Nat) : async ?Types.Song {
    SongsLib.getSong(songStore, caller, id);
  };
};
