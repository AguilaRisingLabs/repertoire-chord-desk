/// OQL row derivation for a chord list: render the song's chords as their
/// symbols joined by spaces, so the `chords` column is queryable as text.
import OQL "mo:caffeineai-oql";
import Types "../types/common";

module {
  public func _toRow(self : [Types.Chord]) : OQL.Value =
    #text(self.values().map(func c = c.symbol).join(" "));
};
