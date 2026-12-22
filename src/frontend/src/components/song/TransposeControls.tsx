import { Button } from "@/components/ui/button";
import { Minus, Plus } from "lucide-react";

interface TransposeControlsProps {
  /** Current semitone offset from the original key. */
  offset: number;
  /** Transpose every chord by `semitones` (one undo step). */
  onTranspose: (semitones: number) => void;
  disabled?: boolean;
}

/** Render the offset with a true minus sign and an explicit plus. */
function formatOffset(offset: number): string {
  if (offset === 0) return "0";
  return offset > 0 ? `+${offset}` : `−${Math.abs(offset)}`;
}

/**
 * Whole-song transposition. Up/Down move every chord by one semitone and the
 * offset readout shows the running total. Each press is a single undo step.
 */
export function TransposeControls({
  offset,
  onTranspose,
  disabled = false,
}: TransposeControlsProps) {
  return (
    <div
      data-ocid="chord_editor.transpose_panel"
      className="flex items-center gap-2"
    >
      <span className="label-eyebrow">Transpose</span>
      <div className="flex items-center overflow-hidden rounded-md border border-input bg-card shadow-xs">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          data-ocid="chord_editor.transpose_down_button"
          aria-label="Transpose down one semitone"
          disabled={disabled}
          onClick={() => onTranspose(-1)}
          className="size-9 rounded-none"
        >
          <Minus className="size-4" aria-hidden="true" />
        </Button>
        <output
          data-ocid="chord_editor.transpose_offset"
          aria-live="polite"
          className="chord-grid min-w-10 border-x border-input px-2 text-center text-sm font-semibold tabular-nums text-foreground"
        >
          {formatOffset(offset)}
        </output>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          data-ocid="chord_editor.transpose_up_button"
          aria-label="Transpose up one semitone"
          disabled={disabled}
          onClick={() => onTranspose(1)}
          className="size-9 rounded-none"
        >
          <Plus className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
