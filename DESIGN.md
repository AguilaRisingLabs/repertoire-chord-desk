# Design Brief

## Direction

Repertoire Chord Desk — a warm editorial "songbook on screen" extended through Stage 3 into a live practice desk and Stage 4A into private setlists: the library, the chord editor, a read-only Practice View, and a "Setlists" running-order builder that groups songs with per-entry notes.

## Tone

Refined editorial minimalism — quiet parchment, serif titles, one monospace instrument panel; Stage 3 adds a single warm cue color and three calm readiness pills, nothing louder.

## Differentiation

The monospace chord lane locked to the lyric character grid carries a persistent terracotta stage-cue strip; in setlists the same terracotta appears as a quiet "Capo 2"-style entry-note chip beside each song in the running order.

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
| cue-foreground | 0.34 0.07 48 | cue text on the sand surface            |
| readiness-learning | 0.66 0.12 70 | amber pill — Learning               |
| readiness-rehearsing | 0.55 0.06 220 | slate-blue pill — Rehearsing     |
| readiness-ready | 0.48 0.1 155 | pine pill — Ready to perform           |
| success    | 0.48 0.1 155    | "Song saved." / "Setlist saved." feedback |
| destructive| 0.5 0.18 27     | validation + "Save failed" feedback       |
| entry-note-surface | 0.95 0.03 55 | setlist entry-note chip fill        |
| entry-note-border | 0.7 0.09 48  | entry-note chip hairline border        |
| entry-note-foreground | 0.4 0.08 48 | entry-note chip text ("Capo 2")     |
| position-gutter | 0.5 0.02 70 | mono position number "01" in setlist |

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
| App header      | bg-card           | border-b            | wordmark + nav "Setlists" tab + Sign in button     |
| Library header  | bg-card           | border-b            | eyebrow "Your songs · N", h1 "Library", New Song   |
| Setlists header | bg-card           | border-b            | eyebrow "Your setlists", h1 "Setlists", New Setlist |
| Setlists rows   | bg-card rows      | hairline dividers   | name link + "N songs" + last-updated date          |
| Setlist detail  | bg-background     | —                   | back link, editable name + Rename, entry list      |
| Entry rows      | bg-card rows      | hairline dividers   | position · title · note chip · note input · controls |
| Add-song panel  | bg-muted/40       | border-t            | library songs not yet added, each with "Add"       |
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
- Entry-note chip: `entry-note-chip` pill — terracotta border + tinted fill, `text-xs font-semibold`, shown inline after the song title.
- Position index: `.position-index` mono `tabular-nums`, muted gutter, zero-padded "01".
- Reorder controls: compact ghost text buttons "Move up" / "Move down"; disabled (`opacity-40 cursor-not-allowed`) on first / last row; "Remove" ghost destructive text.
- Header nav: wordmark left, "Setlists" text link immediately right of it (active = pine text + 2px pine underline), Sign in button far right.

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

- Library / rows: row = title link (artist or "No artist or composer", language pill) + readiness pill + "Practice"; filter "All/Learning/Rehearsing/Ready to perform", empty "No songs match this filter."
- Practice View: "Play/Pause", speed "Slow/Medium/Fast", status "Paused"/"Playing"; cue strip above lyrics, toggle "Show all notes"/"Hide notes".
- Editor: readiness options default "Learning"; notes empty "No technique notes yet."; note card "Edit"/"Remove", delete confirm "Remove this note?".
- Setlists / list: rows = name link + "N songs" + "Updated MMM D"; empty "No setlists yet. Create your first setlist."; loading skeleton rows; error "We couldn't load your setlists. Please refresh and try again."
- Setlists / create: "New Setlist" reveals form; required "Name" field; submit "Create Setlist"; empty-name validation message under the field.
- Setlist detail / header: "Back to Setlists" link; editable name field + "Rename"; required-name validation; name persists via "Save setlist".
- Setlist detail / entries: each row = position, title link, artist or "No artist or composer", note chip when present, note input placeholder "Note (e.g. Capo 2)", "Move up"/"Move down"/"Remove"; empty "No songs in this setlist yet."
- Setlist detail / add song: "Add song" lists library songs not yet added with "Add"; none left "All your library songs are already in this setlist."; no songs "Your library is empty. Add a song first."
- Setlist detail / save: "Save setlist" button; status "Setlist saved." / "Save failed — please try again."; "Unsaved changes" hint when dirty.
- Setlist detail / not found: "Setlist not found." with a link back to Setlists (covers not-yours).

## Mobile / Narrow Width

- Library rows stack: link on top, readiness pill + Practice button on a second line, right-aligned.
- Practice header wraps: back link row, then title/readiness, then autoscroll bar full-width.
- Sheet scrolls horizontally as one grid unit (lane + lyrics move together); cue strip scrolls with it.
- Notes section cards go full-width; kind select and toggle wrap under the note text.
- Setlists rows stack: name link on top, "N songs" + date on a second muted line.
- Setlist entries stack: position + title + note chip on line one; note input full-width; "Move up/Move down/Remove" wrap right-aligned below.
