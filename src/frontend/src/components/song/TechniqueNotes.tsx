import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  NOTE_KIND_OPTIONS,
  NoteKind,
  type TechniqueNoteDraft,
  noteKindLabel,
} from "@/lib/songs";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { type KeyboardEvent, useRef, useState } from "react";

interface TechniqueNotesProps {
  notes: TechniqueNoteDraft[];
  onChange: (notes: TechniqueNoteDraft[]) => void;
}

type AddEnd = "top" | "bottom";

const FIELD_CLASS =
  "h-11 rounded-md border-input bg-card text-base shadow-xs focus-visible:ring-ring/40";

/**
 * Technique notes for a song: short free-text notes with a kind label and a
 * Stage cue toggle. Notes keep the order they were added and stable ids across
 * edits; text is trimmed only at its edges and otherwise kept verbatim.
 *
 * An Add note button sits at both the top and the bottom of the section. The
 * inline form opens next to the button used, and after save or cancel the view
 * stays near that end so another note can be added without scrolling back.
 */
export function TechniqueNotes({ notes, onChange }: TechniqueNotesProps) {
  const [draftText, setDraftText] = useState("");
  const [draftKind, setDraftKind] = useState<NoteKind>(NoteKind.other);
  const [openEnd, setOpenEnd] = useState<AddEnd | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [editKind, setEditKind] = useState<NoteKind>(NoteKind.other);

  const topButtonRef = useRef<HTMLButtonElement | null>(null);
  const bottomButtonRef = useRef<HTMLButtonElement | null>(null);
  const topFormRef = useRef<HTMLDivElement | null>(null);
  const bottomFormRef = useRef<HTMLDivElement | null>(null);

  function scrollToEnd(end: AddEnd) {
    const target = end === "top" ? topFormRef.current : bottomFormRef.current;
    target?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function openForm(end: AddEnd) {
    setOpenEnd(end);
    // Keep the used end in view once the form mounts.
    requestAnimationFrame(() => scrollToEnd(end));
  }

  function closeForm(end: AddEnd) {
    setOpenEnd(null);
    // Return focus and view to the button that was used.
    const button =
      end === "top" ? topButtonRef.current : bottomButtonRef.current;
    button?.focus({ preventScroll: true });
    button?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function handleAdd(end: AddEnd) {
    const text = draftText.trim();
    if (text === "") return;
    const id = `note-${Date.now()}-${notes.length}`;
    onChange([...notes, { id, text, kind: draftKind, stageCue: false }]);
    setDraftText("");
    setDraftKind(NoteKind.other);
    setOpenEnd(null);
    // Stay near the end the note was added from so another can follow.
    requestAnimationFrame(() => {
      const button =
        end === "top" ? topButtonRef.current : bottomButtonRef.current;
      button?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }

  function handleNoteKeyDown(
    event: KeyboardEvent<HTMLInputElement>,
    end: AddEnd,
  ) {
    if (event.key !== "Enter") return;
    // Never let Enter submit the surrounding song form.
    event.preventDefault();
    handleAdd(end);
  }

  function handleRemove(id: string) {
    onChange(notes.filter((note) => note.id !== id));
    if (editingId === id) setEditingId(null);
  }

  function handleToggleCue(id: string, stageCue: boolean) {
    onChange(
      notes.map((note) => (note.id === id ? { ...note, stageCue } : note)),
    );
  }

  function startEdit(note: TechniqueNoteDraft) {
    setEditingId(note.id);
    setEditText(note.text);
    setEditKind(note.kind);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditText("");
  }

  function commitEdit(id: string) {
    const text = editText.trim();
    if (text === "") return;
    onChange(
      notes.map((note) =>
        note.id === id ? { ...note, text, kind: editKind } : note,
      ),
    );
    setEditingId(null);
    setEditText("");
  }

  function renderAddForm(end: AddEnd) {
    const isTop = end === "top";
    const formRef = isTop ? topFormRef : bottomFormRef;
    const textId = isTop ? "note-text-top" : "note-text";
    const kindId = isTop ? "note-kind-top" : "note-kind";
    return (
      <div
        ref={formRef}
        data-ocid={
          isTop ? "technique_notes.add_form_top" : "technique_notes.add_form"
        }
        className="flex flex-col gap-3 rounded-md border border-border bg-background p-3"
      >
        <div className="flex flex-col gap-2">
          <Label htmlFor={textId} className="text-sm font-medium">
            Note
          </Label>
          <Input
            id={textId}
            data-ocid={
              isTop
                ? "technique_notes.note_input_top"
                : "technique_notes.note_input"
            }
            value={draftText}
            onChange={(event) => setDraftText(event.target.value)}
            onKeyDown={(event) => handleNoteKeyDown(event, end)}
            placeholder="e.g. Palm-mute the verse, open up on the chorus"
            autoComplete="off"
            className={FIELD_CLASS}
          />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-2">
            <Label htmlFor={kindId} className="text-sm font-medium">
              Kind
            </Label>
            <Select
              value={draftKind}
              onValueChange={(next) => setDraftKind(next as NoteKind)}
            >
              <SelectTrigger
                id={kindId}
                data-ocid={
                  isTop
                    ? "technique_notes.kind_select_top"
                    : "technique_notes.kind_select"
                }
                className="h-11 w-44 rounded-md border-input bg-card text-base shadow-xs"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {NOTE_KIND_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            type="button"
            data-ocid={
              isTop
                ? "technique_notes.save_note_button_top"
                : "technique_notes.save_note_button"
            }
            onClick={() => handleAdd(end)}
            disabled={draftText.trim() === ""}
            className="h-11 rounded-md px-5"
          >
            <Check className="size-4" aria-hidden="true" />
            Save note
          </Button>
          <Button
            type="button"
            variant="ghost"
            data-ocid={
              isTop
                ? "technique_notes.cancel_add_button_top"
                : "technique_notes.cancel_add_button"
            }
            onClick={() => closeForm(end)}
            className="h-11 rounded-md"
          >
            <X className="size-4" aria-hidden="true" />
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  return (
    <section
      data-ocid="technique_notes.section"
      className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5 shadow-subtle"
    >
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-lg font-semibold tracking-tight text-foreground">
          Technique notes
        </h2>
        <p className="text-sm text-muted-foreground">
          Short reminders for strumming, arpeggios or performance. Mark the ones
          you want pinned as Stage cues in Practice View.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <div>
          <Button
            ref={topButtonRef}
            type="button"
            variant="outline"
            data-ocid="technique_notes.add_button_top"
            onClick={() => openForm("top")}
            aria-expanded={openEnd === "top"}
            className="h-10 rounded-md"
          >
            <Plus className="size-4" aria-hidden="true" />
            Add note
          </Button>
        </div>
        {openEnd === "top" ? renderAddForm("top") : null}
      </div>

      {notes.length === 0 ? (
        <p
          data-ocid="technique_notes.empty_state"
          className="rounded-md border border-dashed border-border bg-muted/40 px-4 py-6 text-center text-sm text-muted-foreground"
        >
          No technique notes yet.
        </p>
      ) : (
        <ul data-ocid="technique_notes.list" className="flex flex-col gap-2">
          {notes.map((note, index) => {
            const isEditing = editingId === note.id;
            return (
              <li
                key={note.id}
                data-ocid={`technique_notes.item.${index + 1}`}
                className="flex flex-col gap-3 rounded-md border border-border bg-background p-3"
              >
                {isEditing ? (
                  <div className="flex flex-col gap-2">
                    <Textarea
                      value={editText}
                      data-ocid={`technique_notes.edit_textarea.${index + 1}`}
                      aria-label="Edit note"
                      onChange={(event) => setEditText(event.target.value)}
                      className="min-h-16 rounded-md border-input bg-card text-base shadow-xs"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <Select
                        value={editKind}
                        onValueChange={(next) => setEditKind(next as NoteKind)}
                      >
                        <SelectTrigger
                          data-ocid={`technique_notes.edit_kind_select.${index + 1}`}
                          aria-label="Edit kind"
                          className="h-9 w-40 rounded-md border-input bg-card text-sm shadow-xs"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {NOTE_KIND_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        type="button"
                        size="sm"
                        data-ocid={`technique_notes.save_edit_button.${index + 1}`}
                        onClick={() => commitEdit(note.id)}
                        disabled={editText.trim() === ""}
                        className="h-9 rounded-md"
                      >
                        <Check className="size-4" aria-hidden="true" />
                        Save note
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        data-ocid={`technique_notes.cancel_edit_button.${index + 1}`}
                        onClick={cancelEdit}
                        className="h-9 rounded-md"
                      >
                        <X className="size-4" aria-hidden="true" />
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="whitespace-pre-wrap break-words text-base text-foreground">
                        {note.text}
                      </p>
                      <span className="mt-1 inline-flex items-center rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                        {noteKindLabel(note.kind)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        data-ocid={`technique_notes.edit_button.${index + 1}`}
                        onClick={() => startEdit(note)}
                        className="h-8 rounded-md"
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        data-ocid={`technique_notes.delete_button.${index + 1}`}
                        onClick={() => handleRemove(note.id)}
                        className="h-8 rounded-md"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                        Remove
                      </Button>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2 border-t border-border pt-2">
                  <Switch
                    id={`note-cue-${note.id}`}
                    data-ocid={`technique_notes.cue_toggle.${index + 1}`}
                    checked={note.stageCue}
                    onCheckedChange={(checked) =>
                      handleToggleCue(note.id, checked)
                    }
                  />
                  <Label
                    htmlFor={`note-cue-${note.id}`}
                    className="text-sm font-medium text-foreground"
                  >
                    Stage cue
                  </Label>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex flex-col gap-3 border-t border-border pt-4">
        <div>
          <Button
            ref={bottomButtonRef}
            type="button"
            variant="outline"
            data-ocid="technique_notes.add_button_bottom"
            onClick={() => openForm("bottom")}
            aria-expanded={openEnd === "bottom"}
            className="h-10 rounded-md"
          >
            <Plus className="size-4" aria-hidden="true" />
            Add note
          </Button>
        </div>
        {openEnd === "bottom" ? renderAddForm("bottom") : null}
      </div>
    </section>
  );
}
