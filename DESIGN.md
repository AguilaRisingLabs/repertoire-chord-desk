# Design Brief

## Direction

Repertoire Chord Desk — a warm editorial "songbook on screen" extended in Stage 3 into a live practice desk: the library, the chord editor, and a read-only Practice View where stage cues and readiness turn a lead sheet into a performance plan.

## Tone

Refined editorial minimalism — quiet parchment, serif titles, one monospace instrument panel; Stage 3 adds a single warm cue color and three calm readiness pills, nothing louder.

## Differentiation

The monospace chord lane locked to the lyric character grid now carries a persistent terracotta stage-cue strip, so a player sees "what to remember" at a glance without leaving the sheet.

## Color Palette

| Token      | OKLCH (light)   | Role                                      |
| ---------- | --------------- | ----------------------------------------- |
| background | 0.97 0.012 78   | warm parchment app canvas                 |
| foreground | 0.23 0.018 68   | warm near-black text                      |
| card       | 0.995 0.006 80  | song rows, toolbar, practice header       |
| primary    | 0.42 0.07 160   | deep pine — buttons, links, focus         |
| accent     | 0.6 0.09 45     | terracotta: caret, selected outline       |
| muted      | 0.93 0.014 78   | language badges, filter track             |
| chord-symbol | 0.36 0.08 160 | chord text in the lane                    |
| cue-surface | 0.94 0.05 60  | stage-cue strip background (warm sand)    |
| cue-border | 0.72 0.1 55    | cue strip left rule + cue chip fill       |
| cue-foreground | 0.34 0.07 48 | cue text on the sand surface            |
| readiness-learning | 0.66 0.12 70 | amber pill — Learning               |
| readiness-rehearsing | 0.55 0.06 220 | slate-blue pill — Rehearsing     |
| readiness-ready | 0.48 0.1 155 | pine pill — Ready to perform           |
| success    | 0.48 0.1 155    | "Saved" autosave feedback                 |
| destructive| 0.5 0.18 27     | validation + "Save failed" feedback       |

## Typography

- Display: Fraunces (serif) — wordmark, page headings, song titles, practice title.
- Body: General Sans — labels, buttons, metadata, status, note text, filter controls.
- Mono: Geist Mono — chord lane, lyric grid, transpose offset, autoscroll speed readout.
- Scale: practice title `text-4xl font-display tracking-tight`, library h1 `text-3xl font-display`, eyebrow `label-eyebrow`, lyrics/chords `text-base leading-[1.6] chord-grid`, note body `text-sm`, pill `text-xs font-semibold`.

## Elevation & Depth

Flat parchment canvas; depth from hairline borders plus `shadow-subtle` on the sticky practice header and `shadow-elevated` on the autoscroll bar and note cards — no gradients, no glow.

## Structural Zones

| Zone            | Background        | Border              | Notes                                              |
| --------------- | ----------------- | ------------------- | -------------------------------------------------- |
| Library header  | bg-card           | border-b            | eyebrow "Your songs · N", h1 "Library", New Song   |
| Library filter  | bg-background     | border-b (hairline) | ready-segmented filter, right-aligned count        |
| Library rows    | bg-card rows      | hairline dividers   | link + readiness pill + Practice button per row    |
| Practice header | bg-card           | border-b, sticky    | back link, title/artist, readiness pill, autoscroll |
| Cue strip       | cue-surface       | left 3px cue-border | always visible, above lyrics                       |
| Practice sheet  | bg-chord-surface  | hairline, rounded-lg| chord lane + lyrics, no top gap before line 1      |
| Notes section   | bg-background     | —                   | editor only: cards on parchment                     |
| Notes toggle    | bg-card           | border              | "Show all notes" / "Hide notes"                    |

## Spacing & Rhythm

Practice column `max-w-3xl mx-auto px-8 py-10`; library column `max-w-3xl mx-auto px-8 py-12`; section gap `space-y-6`; cue strip `px-4 py-3`; note card `px-4 py-3`; micro 4/8/12/16.

## Component Patterns

- Buttons: primary pine solid `rounded-md`; secondary ghost + border; Practice row action = compact pine outline pill; disabled `opacity-40 cursor-not-allowed`.
- Readiness pill: `rounded-full text-xs`; Learning = amber fill `readiness-learning`; Rehearsing = slate-blue fill `readiness-rehearsing`; Ready to perform = pine fill `readiness-ready`; each with a 6px leading dot.
- Readiness segmented control: three bordered options in one `rounded-md` track; selected = pine fill + white text; unselected = card + border.
- Stage cue: `cue-chip` pill with "Stage cue" label; cue note card gets `cue-strip` left rule and a star marker.
- Filter: segmented pill group `All · Learning · Rehearsing · Ready to perform`; selected = pine fill.
- Autoscroll bar: bordered card, primary Play/Pause, mono speed readout, three-step speed.
- Inputs: `bg-card border-input rounded-md`, focus `ring-2 ring-ring ring-offset-2`.

## Motion

- Entrance: content fades/rises 8px, 200ms ease-out on route change.
- Hover: buttons/rows 150ms color shift; cue chip hover lifts border to `cue-border`.
- Decorative: caret blink 1.25s (editor only); "Playing" state shows a slow pulsing dot; no motion in the lyric sheet itself.

## Constraints

- Desktop-first (desktop + tablet); all interface copy in English; preserve Stage 1 palette, fonts, and tokens.
- Lyrics and chord lanes share one fixed Geist Mono character grid (`.chord-grid`); never proportional fonts in the sheet surfaces.
- Lyrics keep `lyrics-preserve` semantics; blank lines preserved; no extra top gap above the first lyric line.
- Practice View is read-only; Stage 3 only — no setlists, PDFs, sharing, Premium.

## Signature Detail

The persistent terracotta stage-cue strip above a monospace lead sheet — the song's performance reminders pinned in place while everything else stays paper-calm (category: editorial music archive).

## Screen States

- Library / rows: each row = link (serif title, artist or "No artist or composer", language pill) + readiness pill + "Practice" button; whole row hover tints; Practice is a separate focusable control.
- Library / filter: "All", "Learning", "Rehearsing", "Ready to perform"; selected pill pine; empty filter result shows "No songs match this filter." with a "Show all songs" reset.
- Practice View / paused (default): header shows "Play" enabled, "Pause" disabled, speed "Medium"; status text "Paused".
- Practice View / playing: "Play" disabled, "Pause" enabled; status "Playing"; speed readout "Slow" / "Medium" / "Fast".
- Practice View / cues: cue strip always visible above lyrics; when no cues exist it is hidden and the toggle reads "Show all notes".
- Practice View / notes: toggle "Show all notes" reveals non-cue notes; becomes "Hide notes".
- Editor / notes empty: "No technique notes yet." + "Add a note" + helper "Notes are saved with this song."
- Editor / note card: kind label select, note text, "Stage cue" toggle, "Edit", "Remove".
- Editor / readiness: label "Readiness", three options, default "Learning", helper "Set how ready this song is to perform."
- Editor / delete note: inline confirm "Remove this note?" with "Remove" and "Cancel".

## Mobile / Narrow Width

- Library rows stack: link on top, readiness pill + Practice button on a second line, right-aligned.
- Practice header wraps: back link row, then title/readiness, then autoscroll bar full-width.
- Sheet scrolls horizontally as one grid unit (lane + lyrics move together); cue strip scrolls with it.
- Notes section cards go full-width; kind select and toggle wrap under the note text.
