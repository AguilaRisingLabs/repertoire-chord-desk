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

  // Old song shape (Stage 2): no readiness, no technique notes.
  type OldSong = {
    id : Nat;
    title : Text;
    artist : Text;
    language : Language;
    lyrics : Text;
    owner : Principal;
    createdAt : Int;
    updatedAt : Int;
    chords : [Chord];
    version : Nat;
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

  // New song shape (Stage 3): adds readiness and technique notes.
  type NewSong = {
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

  type OldActor = {
    accessControlState : AccessControl.AccessControlState;
    songStore : Map.Map<Principal, Map.Map<Nat, OldSong>>;
    songIdCounters : Map.Map<Principal, Nat>;
  };

  type NewActor = {
    accessControlState : AccessControl.AccessControlState;
    songStore : Map.Map<Principal, Map.Map<Nat, NewSong>>;
    songIdCounters : Map.Map<Principal, Nat>;
  };

  public func migration(old : OldActor) : NewActor {
    let songStore = old.songStore.map<Principal, Map.Map<Nat, OldSong>, Map.Map<Nat, NewSong>>(
      func(_, songs) {
        songs.map(
          func(_, song) {
            {
              song with
              readiness = #learning;
              notes = [];
            };
          }
        );
      }
    );
    {
      accessControlState = old.accessControlState;
      songStore;
      songIdCounters = old.songIdCounters;
    };
  };
};
