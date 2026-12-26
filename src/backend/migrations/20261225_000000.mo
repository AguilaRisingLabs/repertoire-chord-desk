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

  type Chord = {
    id : Nat;
    symbol : Text;
    line : Nat;
    column : Nat;
    anchorText : Text;
    orphaned : Bool;
  };

  type Readiness = {
    #learning;
    #rehearsing;
    #readyToPerform;
  };

  type NoteKind = {
    #strumming;
    #arpeggio;
    #reminder;
    #other;
  };

  type TechniqueNote = {
    id : Nat;
    text : Text;
    kind : NoteKind;
    stageCue : Bool;
  };

  // Stage 3 song shape (unchanged by this migration).
  type Song = {
    id : Nat;
    title : Text;
    artist : Text;
    language : Language;
    lyrics : Text;
    owner : Principal;
    createdAt : Int;
    updatedAt : Int;
    chords : [Chord];
    readiness : Readiness;
    notes : [TechniqueNote];
    version : Nat;
  };

  type SetlistEntry = {
    songId : Nat;
    note : Text;
  };

  type Setlist = {
    id : Nat;
    name : Text;
    owner : Principal;
    createdAt : Int;
    updatedAt : Int;
    entries : [SetlistEntry];
    version : Nat;
  };

  type OldActor = {
    accessControlState : AccessControl.AccessControlState;
    songStore : Map.Map<Principal, Map.Map<Nat, Song>>;
    songIdCounters : Map.Map<Principal, Nat>;
  };

  type NewActor = {
    accessControlState : AccessControl.AccessControlState;
    songStore : Map.Map<Principal, Map.Map<Nat, Song>>;
    songIdCounters : Map.Map<Principal, Nat>;
    setlistStore : Map.Map<Principal, Map.Map<Nat, Setlist>>;
    setlistIdCounters : Map.Map<Principal, Nat>;
  };

  public func migration(old : OldActor) : NewActor {
    {
      accessControlState = old.accessControlState;
      songStore = old.songStore;
      songIdCounters = old.songIdCounters;
      setlistStore = Map.empty();
      setlistIdCounters = Map.empty();
    };
  };
};
