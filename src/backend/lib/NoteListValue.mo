/// OQL row derivation for a technique-note list: render the song's notes as
/// their texts joined by newlines, so the `notes` column is queryable as text.
import OQL "mo:caffeineai-oql";
import Types "../types/common";

module {
  public func _toRow(self : [Types.TechniqueNote]) : OQL.Value =
    #text(self.values().map(func n = n.text).join("\n"));
};
