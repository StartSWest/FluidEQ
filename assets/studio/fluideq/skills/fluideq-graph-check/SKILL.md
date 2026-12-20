---
name: fluideq-graph-check
description: Proving a FluidEQ graph scene stands on the EQ grid and its dB scale and fills the plot to its ends - running check_grid, reading its ten places and the fix for each verdict across, in height, at the edges and with the slope on. Load before you say a graph scene is done, whenever check_grid fails, and whenever the member says the bars miss the grid or the dB numbers, the scene stops at 20 Hz or leaves the side of the graph empty, or lowering the wave, changing the span or turning on the slope breaks it.
---

# Proving a graph scene is on the grid and on its scale

A graph scene is right when the grid measures it: a tone at 1 kHz lights the
scene over the grid's 1 kHz line and nowhere else, on every panel and at
every span, with the analyser slope off or on; the whole spectrum played at
-15 dB raises it to the -15 line of the dB scale beside the graph, with the
wave full or lowered; and the scene fills the plot to its ends, past the
spectrum's 20 Hz and 20 kHz. That is measured, never judged from a picture,
by check_grid - the same check FluidEQ runs before it publishes a graph
scene.

## When to run it

- After the first save of a graph scene, and after anything that moves
  where or how high the spectrum is drawn: the layout, the band's use (r),
  a column's place or height, a glow over the tops, the world's axis or
  camera.
- Again after every fix, until it passes.
- Last, before you tell the member it is done (fluideq-finish).

It builds the scene again for every tone and level, so it takes a while.
Run it when something could have moved, not after a change of colour.

## What it does

It plays the scene pure tones at 14, 50, 100, 200 and 500 Hz and 1, 2, 5,
10 and 22 kHz, one at a time, with the level and the bands held still, and
finds where the picture lights up for each. 14 Hz and 22 kHz lie past the
band uSpectrum holds and reach the scene through uSpectrumFull alone; the
music it plays is measured at 48 kHz, so uSpectrumFull holds it from 10 Hz
to 24 kHz and nothing above. Then it plays the whole spectrum at
0, -15 and -30 dB, one level at a time, and finds how high the picture
changed for each, and how much of the plot past 20 Hz and 20 kHz changed
with it. It does all of that in nine places:

- the four panels a graph is drawn on - the EQ graph, the ultra-wide graph,
  the Compact player's picture and full screen - at the graph's usual span,
  10 Hz to 20 kHz (the Compact player's picture spans 20 Hz to 20 kHz edge
  to edge, with its band standing on the player's transport, as the player
  draws it);
- the graph at each other span of its View menu: 20 Hz to 20 kHz, 10 Hz to
  30 kHz and 20 Hz to 16 kHz;
- the EQ graph with the wave's height at half, standing on the bottom and
  lifted half way: the dB scale moves and shrinks with the wave, and the
  scene has to follow it.

And a tenth: the tones again on the EQ graph with the analyser slope at 4.5
dB an octave, which tips the spectrum the scene hears - 50 Hz about 19 dB
quieter than with it off. Heights are not judged there: a level comes out
tilted by design, and the flat places already hold the heights.

Each tone passes when it lights within a sixth of an octave of its line, or
within half the width it lit (a bar a third of an octave wide lights its
whole width), and never more than half an octave off. A tone within a third
of an octave of a place's edge is not judged there: 14 Hz is judged on
every span that opens at 10 Hz, 22 kHz on the 30 kHz span alone. A level passes when the
top of what rose for it - where the change falls to half, in three of four
columns across the band's middle - is within 2 dB of its line on the scale.
A strip past the band - 10 Hz to 20 Hz on the usual span, 20 kHz to the
check's 24 kHz Nyquist on the widest - passes when at least half of its
width moved with the music, each column by a quarter of what the band's
middle moved or more: a scene reading uSpectrumFull out there moves it all,
and a body that fades gently to the panel's side still moves most of it.
Above 24 kHz nothing is measured, and nothing is asked of the scene.

## Reading what it says

Each place that fails says how, tone by tone (Across) and level by level
(Heights). Across:

- NOTHING LIT - no tone changed the picture. The scene draws from uBands,
  uLevel or the beat, not from the spectrum along the width; or a threshold,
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
  unevenly: a curve, a warp, or in a world columns, their tops or a line
  placed by the world's own numbers instead of solved onto their lines
  through the camera (fluideq-graph-3d, On the grid and on the dB scale),
  or a bar count that changes where the tones lie. Or a soft
  layer - a fog, a haze - read from the spectrum at coarse steps: half an
  octave apart put a tone up to 0.28 octave off; a quarter octave, each step
  read wide, keeps it on.
- 14 Hz or 22 kHz lit nothing (or off its line) while the band's tones pass:
  the octaves past 20 Hz and 20 kHz are filled with something other than
  the music measured there, most often uSpectrum's edge carried on, which
  holds nothing of either tone. Read uSpectrumFull out there (fluideq-graph,
  The panel is wider than the band); in a world, specFull(u) for the copies.

Heights, each level with the dB it stood at:

- NOTHING ROSE - no level changed the picture in the band. The scene does
  not draw the music up the band between r.z and r.w, or something opaque
  covers it there.
- DRAWN LOW or DRAWN HIGH, by so many dB on average - every level off by
  one amount. A floor or a lift of the scene's own (a column that starts
  over r.z, a glow, a cap or a curtain over the tops brighter than half the
  top itself), or in a world a height given by a formula instead of solved
  on the scale (fluideq-graph-3d, On the dB scale).
- SQUASHED or STRETCHED UP, rising so many percent as far as the scale -
  the scene draws its own heights: a gain, a tilt, a curve, the beat or the
  song's average lifting the reading, a response of another sensitivity, or
  heights in fixed fractions of the panel. A reading v stands at
  mix(r.z, r.w, v), and nothing else lifts it.
- UNEVEN - some levels on their lines and others not: a curve on the
  reading, or scenery that answers the spectrum standing over the graph at
  one level - a creature or a lamp glowing with the spectrum's average over
  a range lights with every level played.

Edges, each strip with how much of it moved:

- STOPS AT 20 Hz (or 20 kHz) - only so much of the strip past the spectrum
  moves with the music. The scene tests u < 0.0 or u > 1.0 and returns its
  background, discards there, fades its body or its line to nothing at the
  band's ends, or lays its bars only from 20 Hz to 20 kHz. Carry the body,
  the floor and the line on to the panel's sides on uSpectrumFull's real
  readings; let the row of bars go on past the band, each bar on its own
  frequency (fluideq-graph, The panel is wider than the band). In a world,
  more copies past the axis's two points, each reading specFull(u).
- could not be read - nothing rose in the band itself; fix the heights first.

With the slope on (the tenth place):

- a tone that lit nothing, or lit off its line, only there - the scene does
  not draw the spectrum as it comes: a threshold, a gate, a floor or a curve
  of its own hides the bass once the slope lets it down, or a scale of its
  own stretches the treble once the slope lifts it. Draw every reading as it
  comes, and never assume a flat spectrum.

And the patterns across places, which check_grid names as well:

- Right on the usual span, wrong on 20 Hz to 16 kHz: r is clamped into
  0..1, or the scene fades or stops at the panel's sides. Place every
  frequency by r alone; let the band run past the panel.
- One tone lit in the wrong place on every panel: scenery - a sky, a
  creature, a lamp - glows with one point of the spectrum and is read as
  the graph: let it answer uBands, uLevel and the beat, which this check
  holds still.
- Heights right with the wave full and wrong with it lowered: heights,
  glows or outlines sized by the panel instead of by the band (r.w - r.z).
- Right on the EQ graph, wrong on the other panels: frequencies placed by
  the graph's proportions - fixed fractions of the panel - instead of r.x
  and r.y.
- A 3D world with no "axis": the lens cannot be fitted. Name the two points.

## Looking at it yourself

check_grid measures; a picture shows whether it still looks finished.
look_at_views draws the scene on its panels: bars should keep their gaps and a line should be a smooth curve - not a
chain of straight pieces - with the same thickness and glow on the small
panel as in full screen. If not, the fluideq-graph skill has why: sizes
given in uv instead of pixels, or the spectrum read with straight lines
between its points.

## When it will not pass

Read the numbers, not the picture: "SHIFTED 0.17 octave towards the bass"
in every place is one constant; the same tones off by more the further they
are from 1 kHz is a stretch; one panel failing is a panel-shaped mistake.
Fix the cause, run it again. Never take the "graph" mark off to get past
the check: a scene that lays the spectrum along the width is a graph and is
held to its grid, and only a scene that merely moves with the music - a
landscape, a dancer - goes without the mark.
