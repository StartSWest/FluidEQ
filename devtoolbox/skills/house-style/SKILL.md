---
name: house-style
description: "FluidEQ's design rules. Load before designing or restyling any UI."
---

# The house style

The full rules are in `docs/rules/ui-work.md` (UI work) and `docs/rules/typography.md` (fonts).
Read typography before touching any font, weight or text size. Below is what to
do, in order.

## Use what exists

- **Reuse the app's classes; never invent a style.** `button small` is the
  filled accent, `button small subtle` the quiet outline, measured, not
  assumed: when a style misbehaves, read `getComputedStyle` in the live window
  instead of reasoning about the cascade.
- **Emphasis follows recommendation**: the suggested action wears the loud
  style, the decline the quiet one.
- Tokens, not literals: colours, spacing (`_constant.scss`, `_theme.scss`),
  weights (`$weight-*`; `check-styles.ts` rejects a raw number), breakpoints
  (`$bp-*`), `$font-mono`.

## Flat and still

- **No drop shadows**: no card shadow, no glow under a button, no avatar
  shadow. Separate things with a slightly lighter surface or spacing; fewer
  lines and borders.
- **Nothing moves when data arrives.** Anything that fills in later (engine
  readings, a measurement, a count, a picture, a status line) holds its final
  size from the first frame with a same-size placeholder (a muted "—", an empty
  value under its label, a skeleton). Changing text keeps a fixed slot
  (tabular-nums, min-width, one line with an ellipsis). Things that come and go
  take reserved space or overlay; `visibility`/`opacity`, never mount/unmount in
  the flow.
- **Standard breakpoints only, on containers.** Make rows wrap and dials shrink
  first (flex-wrap, `flex-basis: min-content`, `minmax(0, size)` tracks,
  `wrap-reverse`); a query that remains uses a token of the standard scale
  (`$bp-lg` 1024, `$bp-xl` 1280) on a container, not the window, unless it is
  about height. The DSP stylesheet once had 22 queries at measured widths, each
  right for one locale and wrong in the next.
- A row that must stay one line at a narrower panel turns its buttons into
  glyphs at a container tier (`font-size: 0` on the button, glyph sized,
  `title` naming it, the word kept in the accessible name), not `nowrap` (a
  squeeze a fixed-width field cannot answer overflows on top of its neighbour).

## Typography in one breath

System fonts only, one native family per platform in the stack
(`-apple-system`, `Segoe UI`, `Ubuntu`, `Cantarell`, `Noto Sans`,
`DejaVu Sans`); never name a family that is not shipped; no bundled webfont
for UI text (it was softer on Windows' hinting); `$weight-bold` is the ceiling
at UI sizes (Segoe UI has no cut between Bold and Black; 800 lands on Black,
which closes up under 20px); `$weight-display` (900) only above ~20px; keep
`font-variant-numeric: tabular-nums` on the shell. `CSS.getPlatformFontsForNode`
over CDP says which real font painted a node; measure DOM text, never canvas
text.

## Motion and work

- **Keep the motion a style already had** when making it "clean": take away
  blur and noise, never movement.
- **One animated tile at a time**: only the hovered or focused tile plays
  (`src/renderer/utils/onePlaying.ts`, `useOnePlaying`/`useTileAttention`);
  reduced motion shows stills. Thirty clips decoding at once cost 5-8 cores.
- **Results and controls live on the surface where the work happens.** A
  result inside a closed popover reads as "the feature did nothing".
- **A long-running action shows progress from its first second**, is
  cancellable, and can be sent to the background.
- Anything that makes processing slower (oversampling) is off by default and
  only the user switches it on; never swap a scene for a lesser look on a slow
  PC.

## Impressive, never basic

The first version of a visualizer, a scene or a control is never the one to
show: a row of rhombi, a straight cable, a grey wedge for a light beam, a
hairline firework tail were each sent back as "sucks". Before showing anything
visual ask: does it read as the real thing (a bridge with foundations, cables
that drape, a road with markings)? Does it move with the music in more than one
way (level, beat, bass and treble separately)? Does it keep its shape at every
size and in the mirror? Does it have depth and light? Any no: fix it before the
screenshot. Then look at it (`look-at-ui`).

## Before touching a look somebody already approved

Knobs, sliders, the power control and colours need pictures first: numbered
options beside "as it is today", at Black, Ocean and Light, the hover state
drawn. People answer a picture with a number; words alone never converged. Build
them on a stand-in page, never in a file the running app loads, and keep the
last accepted version so "put it back" takes a second. The neon knob's design is
the maintainer's.
