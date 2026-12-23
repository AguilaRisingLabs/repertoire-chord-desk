import { type TechniqueNote, noteKindLabel } from "@/lib/songs";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";

interface PracticeNotesProps {
  notes: TechniqueNote[];
}

/**
 * Technique notes for the practice sheet. Stage cues are always visible in a
 * distinct strip at the top so they can be read at a glance; the remaining
 * notes sit behind a "Show all notes" toggle. The cue strip is never hidden by
 * the toggle.
 */
export function PracticeNotes({ notes }: PracticeNotesProps) {
  const [showAll, setShowAll] = useState(false);

  const cues = notes.filter((note) => note.stageCue);
  const others = notes.filter((note) => !note.stageCue);

  return (
    <section
      data-ocid="practice.notes_section"
      className="rounded-lg border border-border bg-card p-6 shadow-subtle"
    >
      <div className="cue-strip rounded-md px-4 py-3">
        <p className="label-eyebrow text-primary">Stage cues</p>
        {cues.length > 0 ? (
          <ul data-ocid="practice.cue_list" className="mt-2 space-y-1.5">
            {cues.map((note, index) => (
              <li
                key={note.id.toString()}
                data-ocid={`practice.cue.${index + 1}`}
                className="flex items-start gap-2 text-sm font-medium text-primary"
              >
                <span
                  aria-hidden="true"
                  className="cue-chip mt-0.5 rounded-full px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide"
                >
                  {noteKindLabel(note.kind)}
                </span>
                <span className="min-w-0 break-words">{note.text}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p
            data-ocid="practice.cues_empty_state"
            className="mt-1 text-sm text-primary"
          >
            No stage cues.
          </p>
        )}
      </div>

      {notes.length === 0 ? (
        <p
          data-ocid="practice.notes_empty_state"
          className="mt-4 text-sm text-muted-foreground"
        >
          No technique notes.
        </p>
      ) : others.length > 0 ? (
        <div className="mt-4">
          <button
            type="button"
            data-ocid="practice.notes_toggle"
            aria-expanded={showAll}
            onClick={() => setShowAll((current) => !current)}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground shadow-xs transition-smooth hover:border-primary/40 hover:bg-primary/5 hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {showAll ? (
              <ChevronUp className="size-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="size-4" aria-hidden="true" />
            )}
            {showAll ? "Hide all notes" : "Show all notes"}
          </button>

          {showAll ? (
            <ul data-ocid="practice.notes_list" className="mt-3 space-y-2">
              {others.map((note, index) => (
                <li
                  key={note.id.toString()}
                  data-ocid={`practice.note.${index + 1}`}
                  className="flex items-start gap-2 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                >
                  <span className="mt-0.5 shrink-0 rounded-full bg-muted px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-muted-foreground">
                    {noteKindLabel(note.kind)}
                  </span>
                  <span className="min-w-0 break-words">{note.text}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
