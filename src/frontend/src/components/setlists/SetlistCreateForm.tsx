import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateSetlist } from "@/hooks/useQueries";
import { buildSetlistInput, isValidSetlistName } from "@/lib/setlists";
import { useState } from "react";

/**
 * Inline form that creates a new, empty setlist. The name is required; a blank
 * submit shows a validation message and never reaches the backend.
 */
export function SetlistCreateForm({
  onCreated,
  onCancel,
}: {
  onCreated: () => void;
  onCancel: () => void;
}) {
  const createSetlist = useCreateSetlist();
  const [name, setName] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isValidSetlistName(name)) {
      setValidationError("Please enter a setlist name.");
      return;
    }
    setValidationError(null);
    const input = buildSetlistInput({ name, entries: [] }, 0n);
    createSetlist.mutate(input, {
      onSuccess: () => {
        setName("");
        onCreated();
      },
    });
  };

  return (
    <form
      data-ocid="setlists.create_form"
      onSubmit={handleSubmit}
      noValidate
      className="rounded-lg border border-border bg-card p-6 shadow-subtle"
    >
      <div className="space-y-2">
        <Label htmlFor="setlist-name">Name</Label>
        <Input
          id="setlist-name"
          data-ocid="setlists.name_input"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            if (validationError) setValidationError(null);
          }}
          placeholder="Friday night set"
          autoComplete="off"
          aria-invalid={validationError ? true : undefined}
          aria-describedby={validationError ? "setlist-name-error" : undefined}
        />
        {validationError ? (
          <p
            id="setlist-name-error"
            data-ocid="setlists.name_error"
            className="text-sm text-destructive"
          >
            {validationError}
          </p>
        ) : null}
      </div>

      {createSetlist.isError ? (
        <p
          data-ocid="setlists.create_error"
          className="mt-3 text-sm text-destructive"
        >
          We couldn&apos;t create your setlist. Please try again.
        </p>
      ) : null}

      <div className="mt-5 flex items-center gap-3">
        <button
          type="submit"
          data-ocid="setlists.create_submit_button"
          disabled={createSetlist.isPending}
          className="inline-flex items-center rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-xs transition-smooth hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
        >
          {createSetlist.isPending ? "Creating…" : "Create Setlist"}
        </button>
        <button
          type="button"
          data-ocid="setlists.create_cancel_button"
          onClick={onCancel}
          className="inline-flex items-center rounded-md border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground shadow-xs transition-smooth hover:border-primary/40 hover:bg-primary/5 hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
