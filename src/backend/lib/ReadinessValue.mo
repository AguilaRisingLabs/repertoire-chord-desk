import OQL "mo:caffeineai-oql";
import Types "../types/common";

module {
  public func _toRow(self : Types.Readiness) : OQL.Value =
    #text(
      switch (self) {
        case (#learning) { "learning" };
        case (#rehearsing) { "rehearsing" };
        case (#readyToPerform) { "readyToPerform" };
      }
    );
};
