/// Public caller-scoped setlist API.
import Runtime "mo:core/Runtime";
import Types "../types/common";
import SongsLib "../lib/songs";
import SetlistsLib "../lib/setlists";

mixin (
  setlistStore : SetlistsLib.SetlistStore,
  setlistIdCounters : SetlistsLib.SetlistIdCounters,
  songStore : SongsLib.SongStore,
) {
  public shared ({ caller }) func createSetlist(input : Types.SetlistInput) : async Types.Setlist {
    switch (SetlistsLib.createSetlist(setlistStore, setlistIdCounters, songStore, caller, input)) {
      case (#ok(setlist)) { setlist };
      case (#err(#invalidName)) { Runtime.trap("Setlist name is required") };
      case (#err(#invalidEntry)) { Runtime.trap("Song not found in your library") };
      case (#err(#notFound)) { Runtime.trap("Setlist not found") };
      case (#err(#staleVersion)) {
        Runtime.trap("This setlist was changed elsewhere. Reload and try again.");
      };
    };
  };

  public shared ({ caller }) func updateSetlist(id : Nat, input : Types.SetlistInput) : async Types.Setlist {
    switch (SetlistsLib.updateSetlist(setlistStore, songStore, caller, id, input)) {
      case (#ok(setlist)) { setlist };
      case (#err(#notFound)) { Runtime.trap("Setlist not found") };
      case (#err(#invalidName)) { Runtime.trap("Setlist name is required") };
      case (#err(#invalidEntry)) { Runtime.trap("Song not found in your library") };
      case (#err(#staleVersion)) {
        Runtime.trap("This setlist was changed elsewhere. Reload and try again.");
      };
    };
  };

  public query ({ caller }) func listSetlists() : async [Types.Setlist] {
    SetlistsLib.listSetlists(setlistStore, caller);
  };

  public query ({ caller }) func getSetlist(id : Nat) : async ?Types.Setlist {
    SetlistsLib.getSetlist(setlistStore, caller, id);
  };
};
