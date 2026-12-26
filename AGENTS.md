# Project Guidance

## User Preferences

- Desktop-first layout
- Interface copy in English
- The library starts empty: never seed sample songs
- Save feedback reads 'Song saved.' on success and 'Save failed — please try again.' on failure, shown next to the Save button
- Lyrics must keep line breaks, accents and punctuation exactly as entered
- Stage 2 only: technique notes, stage cues, readiness labels, setlists, PDFs and Premium stay out of this build.
- Preserve the Stage 1 warm parchment editorial look (Fraunces headings, General Sans body, Geist Mono chord grid).
- Verification-only requests: do not change application code, rebuild or publish; only test definitions may be added.
- Use disposable test songs and preserve the user's saved repertoire.
- Report observed behavior and the smallest proposed fix for any failure, then wait for approval before fixing.
- Keep editor changes scoped to the editor and preserve existing song records.
- Keep builds in draft; do not publish without explicit approval.
- Keep fixes in the draft preview; do not publish or modify live song data.
- Preserve intentional blank lyric lines and existing chord placements when changing the editor.
- Keep editor fixes in the draft; do not publish or touch live song data.
- Verify editor changes with a disposable song in the draft preview.
- Stage 3 scope only: Practice View, technique notes with stage cues, and readiness. Setlists, PDFs, sharing and Premium stay out until later stages.
- Build changes in a draft and keep the live app and its song data untouched; do not publish.
- Existing songs must keep their lyrics, blank lines and chord placements across every change.
- Place chord must still open with an empty field and no suggestions.
- Keep changes scoped to what was asked; do not start the next stage of work without an explicit request.
- Keep the warm parchment editorial look: Fraunces headings, General Sans body, Geist Mono chord grid, pine-green primary, terracotta accent.
- Keep all builds in a draft; never publish or touch the live app's song data.
- Use explicit Save actions with clear saved or failed status text.
- Keep the update in the draft for review; do not publish to live.
- Use disposable songs for deletion tests.
- Keep Remove from setlist as a separate action that removes only that entry.
- Leave PDF export, automatic capo or chord-shape conversion, sharing, and Premium for later.
- Place chord must appear both above and below the lyrics, and the chord field must open empty beside the selected lyric line.
- After placing or canceling a chord the active lyric line must stay in view so consecutive chords need no scrolling back to a form.

## Accepted Requirements

[Filled after each deployed build — what the user asked for and the build delivered]

## Verified Commands

- **typecheck**: `mops check && pnpm typecheck`
- **fix**: `mops check --fix && pnpm fix`
- **build**: `mops build && pnpm build`

## Learnings

- Saved e2e specs under tests/e2e are write-denied; changed browser flows are restated through pre_commit_checks mainFlowHints, not by hand-editing spec files.
- Technique notes editor labels: 'Note' input, 'Kind' select, 'Add note', per-note 'Edit'/'Remove', 'Stage cue' switch, edit mode 'Edit note'/'Save note'/'Cancel'; save confirmation is exactly 'Song saved.'.
- Setlist storage is Map<Principal, Map<Nat, Setlist>> with per-caller id counters; every lib function keys off the caller principal so ownership is structural.
- Setlist entry notes live only on SetlistEntry.note; updateSetlist replaces name and entries and never touches songStore.
- A rename action must call updateSetlist with the current draft entries and the loaded version as baseVersion, then refresh the setlists list query.
- Entry-note inputs need a visible label and full-width field; an aria-label alone is not discoverable in a narrow row.
- New backend state needs a new migration file with a later timestamp; never edit an existing migration.
- OQL newScoped needs an explicit _toRow when a record has a nested array field such as [SetlistEntry].
- Setlist updatedAt is a nanosecond bigint; divide by 1_000_000n before constructing a Date.
- Song deletion is a single backend call: songs-api.mo deletes the song then calls SetlistsLib.removeSongEntries, so setlists are only cleaned up when the delete succeeds.
- Setlist entry add/remove/reorder are client-side edits to the entries array sent through updateSetlist; there are no per-entry backend methods.
- The setlist entry remove control is labeled 'Remove' in SetlistEntryRow.tsx.
- TechniqueNotes.tsx renders two 'Add note' trigger buttons (top and bottom) sharing one openEnd state and one parent-owned notes array; the inline form's commit button reads 'Save note' so it never submits the outer song form.
- Note ids are derived from array position (index + 1) in buildSongInput, so appending notes from either end is safe.
- AlertDialog primitives in components/ui/alert-dialog.tsx are used for the song delete confirmation; AlertDialogAction closes on click, so preventDefault plus a manual mutate keeps the dialog open to show an inline error.
- Song and setlist record shapes did not change for delete or the second Add note button, so no new migration was needed.
- Library refresh after mutations uses queryClient.invalidateQueries; a song delete also invalidates setlistKeys because setlist entries change.
- E2E specs under tests/e2e are write-denied; new flows are added through pre_commit_checks mainFlowHints.
- A test-only request leaves the app tree identical to the deployed version, so pre_commit_checks records the browser check as done by a waiver (skipped_no_production_change) and no browser runs; report that honestly instead of claiming a pass.
- The Technique notes flow is a runtime pre_commit_checks mainFlowHints argument, not a tree file; verify it against the real UI copy it drives.
- TechniqueNotes handleAdd scrolls the used end's button into view after save, so the top or bottom Add note button stays visible without scrolling back.
- Chord lane clicks must resolve the column from the textarea content box plus the measured cell width, not the lane's own ch width, or a mis-sized lane clamps the chord to the end of the line.
- The lyrics textarea grows to its full content height, so keepLineInView must scroll the page ancestor rather than textarea.scrollTop, and must sum renderRows(i)*LINE_HEIGHT for prior lines to account for wrapped rows.
- Manual Save and the debounced autosave must share one serialized promise chain that reads baseVersion at send time (SongFormPage.tsx), otherwise a Save right after an autosave sends a stale version and traps on staleVersion.
- A first-recording e2e check that expects the app name after a reload can fail because the reload lands back on the Edit Song page; check a screen title the app actually shows at that point instead.
