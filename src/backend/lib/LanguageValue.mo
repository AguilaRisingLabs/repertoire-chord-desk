import OQL "mo:caffeineai-oql";
import Types "../types/common";

module {
  public func _toRow(self : Types.Language) : OQL.Value =
    #text(
      switch (self) {
        case (#english) { "english" };
        case (#spanish) { "spanish" };
        case (#portuguese) { "portuguese" };
        case (#french) { "french" };
        case (#other) { "other" };
      }
    );
};
