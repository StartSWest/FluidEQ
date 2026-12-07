---
name: fluideq-graph-check
description: Proving a FluidEQ graph scene stands on the EQ grid - running check_grid, reading its eleven places, the fix for NOTHING LIT, SHIFTED, STRETCHED and OFF, and looking closer with look_at_scene's closer. Load before you say a graph scene is done, whenever check_grid fails, and whenever the member says the bars miss the grid, the frequencies are off or zooming breaks it.
---

# Proving a graph scene is on the grid

A graph scene is right when the grid measures it: a tone at 1 kHz lights the
scene over the grid's 1 kHz line and nowhere else, at every panel, every
span and as close as the listener looks. That is measured, never judged
from a picture, by check_grid - the same check FluidEQ runs before it
publishes a graph scene.

## When to run it

- After the first save of a graph scene, and after anything that moves
  where the spectrum is drawn: the layout, the band's use (r), a column's
  place, the world's axis or camera.
- Again after every fix, until it passes.
- Last, before you tell the member it is done (fluideq-finish).

It builds the scene again for every tone, so it takes some seconds. Run it
when something could have moved, not after a change of colour.

## What it does

It plays the scene pure tones at 50, 100, 200 and 500 Hz and 1, 2, 5 and
10 kHz, one at a time, with the level and the bands held still, and finds
where the picture lights up for each. It does that in eleven places:

- the four panels a graph is drawn on - the EQ graph, the ultra-wide graph,
  the Compact player's picture and full screen - at the graph's usual span;
- the graph at each other span of its View menu;
- looking closer, as a listener does with Ctrl and the wheel: four times
  about 70 Hz, five times about 316 Hz, four times about 1 kHz and three
  and a half times about 6 kHz.

Each tone passes when it lights within a sixth of an octave of its line, or
within half the width it lit (a bar a third of an octave wide lights its
whole width), and never more than half an octave off. A tone within a third
of an octave of a place's edge is not judged there.

## Reading what it says

Each place that fails says how, tone by tone:

- NOTHING LIT - no tone changed the picture. The scene draws from uBands,
  uLevel or the beat, not from uSpectrum along the width; or a threshold,
  a floor of its own or the response's threshold hides a single tone; or
  everything it draws for the spectrum is under something opaque. Draw each
  frequency's own reading at its own place.
- SHIFTED, by so many octaves towards the bass or the treble - the whole
  layout is off by one amount. Bars placed by their left edge instead of
  their centre ((i + 0.5) / n, or the third-octave centres); margins of your
  own at the sides; a world's row laid from axis end to axis end with a line
  layout, which puts the first and last copies on the ends instead of half a
  bar in.
- STRETCHED, so many percent wider or narrower - the spacing is wrong. The
  spectrum spread over the panel instead of the band (0..1 for r.x..r.y); a
  frequency axis that is not 20 Hz to 20 kHz (a log10 where a natural log
  belongs, 20 kHz taken as 1 of a range that ends at 16 kHz); a world's
  "axis" whose two points are not where its row's 20 Hz and 20 kHz stand.
- OFF - some tones right and others not. The axis bends or is drawn
  unevenly: a curve, a warp, a camera turned more than a third of a turn
  from facing the row (FluidEQ stands up and squares only a camera nearer
  than that), columns
  nearer or further than the axis and off the camera's line through their
  frequency, or a bar count that changes where the tones lie. Or a soft
  layer - a fog, a haze - read from the spectrum at coarse steps: half an
  octave apart put a tone up to 0.28 octave off; a quarter octave, each step
  read wide, keeps it on.

And the patterns across places, which check_grid names as well:

- Right across the whole span, wrong looking closer: the scene is placed by
  the panel, or r is clamped into 0..1, or it fades or stops at the panel's
  sides. Place every frequency by r alone; let the band run past the panel.
  Or scenery - a sky, a creature, a lamp - glows with one point of the
  spectrum and is read as the graph lit in the wrong place: let it answer
  uBands, uLevel and the beat, which this check holds still, or the
  spectrum averaged over a wide range.
- Right on the EQ graph, wrong on the other panels: frequencies placed by
  the graph's proportions - fixed fractions of the panel - instead of r.x
  and r.y.
- A 3D world with no "axis": the lens cannot be fitted. Name the two points.

## Looking closer yourself

check_grid measures; a picture shows whether it still looks finished.
look_at_scene's "closer" draws the graph the way a listener sees it after
Ctrl and the wheel, with the grid's lines over it:

    { "shape": "graph", "closer": { "hz": 1000, "times": 4 } }

Look at the bass, the middle and the treble, four to eight times closer.
Bars should have split into narrower bars and kept their gaps, a line
should be a smooth curve - not a chain of straight pieces - with its
thickness and glow the same pixels as before, and nothing should have
blown up into a blur or a blocky staircase. A world's columns widen with
the grid's spacing and keep their height, and its scenery widens with them
unless its shape must hold. If not, the fluideq-graph skill (or
fluideq-graph-3d) has why: sizes given in uv instead of pixels, the
spectrum read with straight lines between its points, one bar count for
every zoom, or a balloon or statue stretched past recognition that should
narrow itself, as the 3D skill shows.

## When it will not pass

Read the numbers, not the picture: "SHIFTED 0.17 octave towards the bass"
in every place is one constant; the same tones off by more the further they
are from 1 kHz is a stretch; one panel failing is a panel-shaped mistake.
Fix the cause, run it again. Never take the "graph" mark off to get past
the check: a scene that lays the spectrum along the width is a graph and is
held to its grid, and only a scene that merely moves with the music - a
landscape, a dancer - goes without the mark.
