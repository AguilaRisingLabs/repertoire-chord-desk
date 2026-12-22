import AccessControl "mo:caffeineai-authorization/access-control";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";

module {
  type Language = {
    #english;
    #spanish;
    #portuguese;
    #french;
    #other;
  };

  type Song = {
    id : Nat;
    title : Text;
    artist : Text;
    language : Language;
    lyrics : Text;
    owner : Principal;
    createdAt : Int;
    updatedAt : Int;
  };

  type OldActor = {};

  type NewActor = {
    accessControlState : AccessControl.AccessControlState;
    songStore : Map.Map<Principal, Map.Map<Nat, Song>>;
    songIdCounters : Map.Map<Principal, Nat>;
  };

  public func migration(_ : OldActor) : NewActor {
    {
      accessControlState = AccessControl.initState();
      songStore = Map.empty();
      songIdCounters = Map.empty();
    };
  };
};
