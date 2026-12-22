# Design Brief

## Direction

Repertoire Chord Desk — a warm, editorial "songbook on screen" extended into a precise chord desk: a private library plus a monospace chord grid that reads like a hand-annotated lead sheet.

## Tone

Refined editorial minimalism — quiet, premium, typographic; the monospace chord grid is the only instrument panel, everything else stays paper-calm.

## Differentiation

Serif song titles on parchment with a monospace chord lane locked to the lyric character grid, so chords sit exactly above their syllable and survive wrap and resize.

## Color Palette

| Token      | OKLCH (light)      | Role                                     |
| ---------- | ------------------ | ---------------------------------------- |
| background | 0.97 0.012 78      | warm parchment app canvas                |
| foreground | 0.23 0.018 68      | warm near-black text                     |
| card       | 0.995 0.006 80     | song rows, form card, header surface     |
| primary    | 0.42 0.07 160      | deep pine — buttons, links, focus, brand |
| accent     | 0.6 0.09 45        | terracotta: chord caret + selected outline |
| muted      | 0.93 0.014 78      | language badges, chord lane tint         |
| chord-symbol | 0.36 0.08 160    | chord text in the lane (pine, darker)    |
| chord-flag | 0.62 0.14 55       | "Needs placement" flagged strip          |
| success    | 0.48 0.1 155       | "Saved" autosave feedback                |
| destructive| 0.5 0.18 27        | validation + "Save failed" feedback      |

## Typography

- Display: Fraunces (serif) — wordmark, page headings, song title field.
- Body: General Sans — labels, inputs, metadata, buttons, status text.
- Mono: Geist Mono — chord lane, lyric grid, transpose offset, chord input.
- Scale: title field `text-3xl font-display tracking-tight`, eyebrow `label-eyebrow`, lyrics/chords `text-base leading-relaxed chord-grid`, help `text-xs`, status `text-sm`.

## Elevation & Depth

Flat parchment canvas; depth from hairline borders plus `shadow-subtle` on header/toolbar and `shadow-elevated` on the editor surface and chord popover — no gradients.

## Structural Zones

| Zone    | Background        | Border            | Notes                                              |
| ------- | ----------------- | ----------------- | -------------------------------------------------- |
| Header  | bg-card           | border-b          | sticky; wordmark left, "Back to library" right     |
| Meta    | bg-background     | —                 | eyebrow, title/artist/language fields              |
| Toolbar | bg-card           | border, rounded-lg | undo/redo, transpose, Save, autosave status        |
| Editor  | bg-chord-surface  | hairline, rounded-lg | chord lane + lyric grid, flagged strip, help     |
| Popover | bg-popover        | border, elevated  | chord entry input + Edit/Remove                    |

## Spacing & Rhythm

Column `max-w-3xl mx-auto px-8 py-12`; section gap `space-y-6`; toolbar `px-4 py-3 gap-3`; editor lines `py-3`; chord lane `pb-1` above lyric; flagged strip `mt-4 px-4 py-3`; micro 4/8/12/16.

## Component Patterns

- Buttons: primary = solid pine `rounded-md`; toolbar ghost = transparent + border, disabled at `opacity-40 cursor-not-allowed`; stepper = bordered mono box with up/down chevrons.
- Chord chip: mono, `text-chord-symbol`; selected = `chord-selected` (terracotta 2px outline); flagged = `chord-flagged` pill in flagged strip.
- Caret: 1.5px terracotta vertical bar in chord lane, `animate-caret-blink`.
- Inputs: `bg-card border-input rounded-md`, focus `ring-2 ring-ring ring-offset-2`.
- Status: "Saved" success color + check; "Saving…" muted; failure destructive.

## Motion

- Entrance: content fades/rises 8px, 200ms ease-out on route change.
- Hover: buttons/rows 150ms color shift; chord chip hover lifts outline to `border-accent`.
- Decorative: caret blink 1.25s; flagged strip `flag-pulse` 2s only when focused.

## Constraints

- Desktop-first; all interface copy in English; preserve Stage 1 palette, fonts, and tokens.
- Lyrics and chord lanes share one fixed Geist Mono character grid (`.chord-grid`); never proportional fonts in the editor surface.
- Lyrics keep `lyrics-preserve` semantics (accents, punctuation, line breaks) — chord anchors store character offsets, not visual positions.
- Stage 2 only: no technique notes, stage cues, readiness labels, setlists, PDFs, Premium.

## Signature Detail

The monospace chord lane locked to the lyric grid with a blinking terracotta caret — a lead sheet you can type into (category: editorial music archive).

## Screen States

- Editor / new: eyebrow "NEW SONG", empty title/artist/lyrics, Transpose "0", Undo/Redo disabled, status hidden.
- Editor / existing: fields prefilled, chords rendered above syllables, Transpose shows current offset ("0", "+2", "−1").
- Editor / no chords yet: empty chord lanes; help line visible; nothing flagged.
- Toolbar / undo available: "Undo" enabled; else disabled. Redo mirrors.
- Transpose: stepper shows signed offset; Up/Down adjust by one semitone; whole-song, single undo step.
- Autosave: "Saving…" (muted) → "Saved" (success + check) → "Save failed — please try again." (destructive). Save button always present.
- Chord entry popover: mono input placeholder "e.g. C, Am, G7, D/F#"; buttons "Edit" and "Remove" for existing chords; "Add chord" for new.
- Selected chord: terracotta outline + popover anchored above it.
- Orphaned chord: removed from lane, shown in flagged strip chip labeled "Needs placement"; drag or re-place to restore.
- Help line: "Arrow keys move the chord cursor · Enter places or edits a chord · Delete removes it".
- Empty lyrics: muted "Add lyrics to start placing chords." inside the editor surface.

## Mobile / Narrow Width

- Under `md`: toolbar wraps to two rows — undo/redo/transpose row, then Save + status row full-width.
- Editor surface scrolls horizontally as a single grid unit (lane + lyrics move together) so alignment never breaks; a subtle right-edge fade hints more text.
- Chord popover becomes a bottom sheet pinned above the keyboard with the same input and Edit/Remove actions.
- Flagged strip stays a horizontally scrollable chip row; help line collapses to "Tap a syllable to place a chord."
