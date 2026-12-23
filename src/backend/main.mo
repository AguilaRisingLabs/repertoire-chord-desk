import AccessControl "mo:caffeineai-authorization/access-control";
import MixinAuthorization "mo:caffeineai-authorization/MixinAuthorization";
import Principal "mo:core/Principal";
import Iter "mo:core/Iter";
import OQL "mo:caffeineai-oql";
import Expose "mo:caffeineai-oql/Expose";
import Entity "mo:caffeineai-oql/Entity";
import RecordValue "mo:caffeineai-oql/RecordValue";
import NatValue "mo:caffeineai-oql/NatValue";
import TextValue "mo:caffeineai-oql/TextValue";
import PrincipalValue "mo:caffeineai-oql/PrincipalValue";
import IntValue "mo:caffeineai-oql/IntValue";
import LanguageValue "lib/LanguageValue";
import ChordListValue "lib/ChordListValue";
import ReadinessValue "lib/ReadinessValue";
import NoteListValue "lib/NoteListValue";
import Types "types/common";
import SongsLib "lib/songs";
import SongsApi "mixins/songs-api";
import ApiDocMixin "mixins/api-doc";

actor {
  let accessControlState : AccessControl.AccessControlState;
  let songStore : SongsLib.SongStore;
  let songIdCounters : SongsLib.IdCounters;

  // OQL row source: the caller's own songs (or every song when `null`, used
  // only to seed the schema).
  func scopedSongs(subject : ?Principal) : Iter.Iter<Types.Song> {
    switch (subject) {
      case (?p) {
        switch (songStore.get(p)) {
          case (?songs) { songs.values() };
          case null { Iter.empty<Types.Song>() };
        };
      };
      case null {
        songStore.values().flatMap(func(inner) = inner.values());
      };
    };
  };

  include MixinAuthorization(accessControlState, null);
  include SongsApi(songStore, songIdCounters);
  include Expose({
    entities = [
      OQL.Entity.newScoped<Types.Song>(
        "song",
        scopedSongs,
        "Song",
        "id",
      )
        .sample({
          id = 0;
          title = "";
          artist = "";
          language = #english;
          lyrics = "";
          owner = Principal.fromText("aaaaa-aa");
          createdAt = 0;
          updatedAt = 0;
          chords = [];
          readiness = #learning;
          notes = [];
          version = 0;
        })
        .ownedBy("owner")
        .scopedPerUser()
        .build(),
    ];
  });
  include ApiDocMixin();
};

