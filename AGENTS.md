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

## Accepted Requirements

[Filled after each deployed build — what the user asked for and the build delivered]

## Verified Commands

- **typecheck**: `pnpm typecheck`
- **fix**: `pnpm fix`
- **build**: `pnpm build`

## Learnings

- Enhanced Migration: a new stable field needs both a new migration head file and the main.mo stable declaration; never edit an already-deployed migration file.
- The v2 chord editor is a monospace character grid: click a lyric position (or arrow-key and Enter) to open an inline chord input, then press Place; chords render in a lane above each lyric line.
- Editor toolbar strings: 'Undo', 'Redo', 'Transpose' with − / + and a semitone offset readout; autosave status shows 'Saving…', 'Saved' or 'Save failed — please try again.' with a 'Retry' button.
- A controlled save failure can be simulated from the browser by intercepting the IC HttpAgent POSTs to the canister, then unblocking and pressing Retry.
- The library starts empty by design; no v1 song fixture exists in the draft state, so v1-song compatibility can only be reported as not available.
- The chord editor's lyric area is a chord-placement grid: clicking or pressing Enter on a lyric line opens a 'Place chord at line N, column M' popover, so a browser flow cannot type a second lyric line by clicking into the grid.
- Local e2e flows that depend on a song created by an earlier flow fail when that earlier flow's creation step cannot complete; keep each flow self-contained where possible.
- The chord editor uses one multiline textarea (aria-label "Lyrics", data-ocid chord_editor.lyrics) holding the whole lyric; plain Enter inserts a newline, and the chord popover opens via lane click, Cmd/Ctrl+Enter, or the "Place chord" button.
- Chord anchors re-anchor by nearest absolute offset (reanchorLyrics in lib/chordDocument.ts) on whole-lyric edits, so a chord on the second occurrence of a repeated word survives a line inserted above it.
- The backend stores lyrics verbatim (lib/songs.mo); multiline lyric fixes need no backend, type or migration change.
- Occurrence-exact chord re-anchoring derives the occurrence ordinal from stored line/column/anchorText, so no backend Chord field or migration is needed.
- A repeated-word e2e spec must assert the chord's exact line/column readout, not just that the chord symbol is visible.
- Chord lane buttons expose aria-label 'Chord <symbol>'; a text check for 'Chord G' fails because the visible text is only 'G' — use expectRole button with that name.
- The selected-chord panel readout is 1-based: 'line {line+1}, column {column+1}'.
- The saved e2e specs under tests/e2e/** are write-denied by an explicit permission rule in this project, so a build cannot edit or regenerate them; report that as a blocker instead of retrying.
- ChordLane gives every chord the same 'Chord <symbol>' aria-label, so only the selected-chord readout in ChordEditor ('line N, column M', 1-based) distinguishes which occurrence of a repeated word a chord is anchored to.
- The saved e2e spec tests/e2e/specs/anchor-second-vuelve.json is the source of truth for the generated tests/e2e/anchor-second-vuelve.e2e.ts; a build cannot hand-edit either file, so the only correction path is restating the flow's steps/checks through pre_commit_checks mainFlowHints.
- A test-only change makes the local preflight skip the browser run with skipped_no_production_change, so the position assertions cannot be confirmed by a browser run in that build; report that honestly instead of claiming the test passed.
- Source QA reads the saved spec on disk, which the runtime rewrites only at local deploy, so a restated flow still shows the old checks to a pre-deploy review.
- ChordLane guide rows must be sized in px from the textarea's LINE_HEIGHT (25.6px, leading-[1.6] at 16px), never em, or the guide block drifts from the lyric block and guides stack as lines grow.
- The chord lane stack is a separate flex column above the single lyrics textarea; keep one lane row per lyric line and derive lane height from the same line-height constant as the textarea.
- Chord guide must be a pointer-events-none overlay pinned to the textarea's own height; only the thin guide strip and chord buttons take pointer events, so clicking the lyrics still focuses the textarea.
- Placed chords must render as buttons with aria-label exactly "Chord <symbol>"; an aria-hidden overlay hides them from role queries and breaks saved flows.
- The Place chord toolbar button must always open a fresh empty placement; editing an existing chord stays on the selected-chord panel's Edit symbol button.
- Chord input: plain "Chord" label, no placeholder and no example chords in the rejection message; validation, edit and transpose unchanged.
