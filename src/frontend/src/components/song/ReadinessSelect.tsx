import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { READINESS_OPTIONS, type Readiness } from "@/lib/songs";

interface ReadinessSelectProps {
  value: Readiness;
  onChange: (value: Readiness) => void;
}

/**
 * The song's readiness status. Learning is the default for new songs and for
 * songs created before readiness existed; changing it marks the draft dirty so
 * autosave and Save persist it.
 */
export function ReadinessSelect({ value, onChange }: ReadinessSelectProps) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="song-readiness" className="text-sm font-medium">
        Readiness
      </Label>
      <Select
        value={value}
        onValueChange={(next) => onChange(next as Readiness)}
      >
        <SelectTrigger
          id="song-readiness"
          data-ocid="song_form.readiness_select"
          className="h-11 w-full rounded-md border-input bg-card text-base shadow-xs"
        >
          <SelectValue placeholder="Choose a readiness" />
        </SelectTrigger>
        <SelectContent>
          {READINESS_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
