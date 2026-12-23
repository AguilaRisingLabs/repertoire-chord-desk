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

## Accepted Requirements

[Filled after each deployed build — what the user asked for and the build delivered]

## Verified Commands

- **typecheck**: `pnpm typecheck`
- **fix**: `pnpm fix`
- **build**: `pnpm build`

## Learnings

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
- Stage 3 added readiness (#learning/#rehearsing/#readyToPerform, default Learning) and ordered technique notes ({id,text,kind,stageCue}) to Song/SongInput; migration 20261223_000000.mo maps Stage-2 songs to readiness=#learning, notes=[] while copying lyrics, chords and version unchanged.
- Adding a field to Song requires a new migration head, a matching stable declaration in main.mo, and pnpm bindgen; never edit an existing migration file.
- OQL auto-derive needs a top-level <Type>Value import per non-primitive field (ReadinessValue.mo, NoteListValue.mo follow LanguageValue.mo).
- Never nest a <form> inside SongForm's outer form: an inner submit also submits the outer form and resets the draft. Use a div plus a type=button onClick handler.
- Practice View reuses the editor's measured monospace grid: each lyric block is CHORD_ROW_HEIGHT + rows*LINE_HEIGHT with the lyric at top=CHORD_ROW_HEIGHT, so no space accumulates above the first line.
- Library rows are no longer a single link: the title link, the Practice link and the readiness badge are siblings, since nested interactive elements inside one link are invalid.
- Saved e2e specs under tests/e2e are write-denied; new flows are added through pre_commit_checks mainFlowHints.
- Tailwind opacity variants such as text-primary/80 emit no CSS rule when the colour token lacks an /<alpha-value> entry; use the plain token (text-primary) for cue text.
- The Practice View cue strip is src/frontend/src/components/practice/PracticeNotes.tsx; .cue-strip is defined in src/frontend/src/index.css with cue-surface background and cue-foreground text.
- Saved e2e specs under tests/e2e are write-denied; changed browser flows are restated through pre_commit_checks mainFlowHints, not by hand-editing spec files.
- Technique notes editor labels: 'Note' input, 'Kind' select, 'Add note', per-note 'Edit'/'Remove', 'Stage cue' switch, edit mode 'Edit note'/'Save note'/'Cancel'; save confirmation is exactly 'Song saved.'.
