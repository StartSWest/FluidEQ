---
name: fluideq-analyzers
description: How the real analyzers are built, so a FluidEQ scene looks like the thing and not a drawing of it - bars and columns, waves and lines, LED meters, needles, an oscilloscope, and peaks that hold. Load when a picked idea is one of these instruments, when a message begins with a line naming this skill, and whenever the member says "bars", "columns", "LED", "meter", "VU", "needle", "gauge", "oscilloscope", "scope", "trace" or "peak hold".
---

# The analyzers

Each part is one instrument as it is really made: what it is, what gives it
away when it is wrong, and the piece of GLSL that is hardest to get right.
Where every bar and line stands on the grid is the fluideq-graph skill's, and
what the thing is made of is fluideq-materials'. Adapt; never paste whole.

```glsl
// A soft bump, 1 at its middle and near 0 a width away.
float bump(float x, float middle, float wide) {
  float d = (x - middle) / wide;
  return exp(-d * d);
}
// How far a point is from a box with soft corners, in the units of p:
// under 0 inside it.
float boxEdge(vec2 p, vec2 reach, float corner) {
  vec2 q = abs(p) - reach + corner;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - corner;
}
```

## columns - Bars and columns

A column is an object standing on a floor. It is wrong when it is a flat
rectangle of one colour.

- Round or bevelled: shade it ACROSS (fluideq-materials), never only up it.
- It stands on something. Give the floor a dark contact line where the column
  meets it and the column again below, a fifth as bright, fading over a
  quarter of its height and softer the further down it goes.
- Its top is the reading, and is the sharpest and brightest edge in the
  picture: a rim two or three pixels high.
- At the panel's smallest size there are still at least 16 pixels to a
  column, and a gap of at least 2 (fluideq-graph splits them as it grows).

## waves - Waves and lines

A wave is a surface or a thread. It is wrong when it is a thin line over
nothing.

- Decide which. A THREAD is round: light it across its own width, 3 to 10
  pixels, with its glow falling off twice, once close and once wide. A
  SURFACE has a body under it: brightest just under its edge, gone by the
  floor.
- Behind it, where it was: the same line from uSpectrumFullSlow, dimmer and
  cooler. That is what makes it move rather than blink.
- Measure its width across the curve, not straight up (fluideq-graph).
- Colour runs the way the member chooses, along it or up it
  (fluideq-colours): always give a wave that control.

## leds - LED meters

A rack of lit segments behind glass. It is wrong when the unlit ones cannot
be seen.

- Twenty rows from r.z to r.w: a segment every 2 dB, so the rows stand on the
  scale beside the graph. A segment is lit when the level reaches its middle.
- An unlit segment is its own colour at about a twentieth, on a well almost
  black. A lit one is brightest in the middle, and whitest there.
- Each lit segment spills a little of its colour on its neighbours and on the
  panel: that glow, faint, is what makes it light and not paint.
- Two or three colours by HEIGHT (green, amber, red, or the scene's own), in
  steps that fall between rows, never blended.
- A pane of glass over the whole rack: one pale diagonal band, a twentieth as
  bright as a lit segment, and a metal edge round it.

```glsl
// One segment. at: the pixel from the segment's middle; cell: the room each
// segment has, both in pixels. lit 0 or 1.
vec3 ledSegment(vec2 at, vec2 cell, vec3 tint, float lit, vec3 well) {
  vec2 reach = cell * vec2(0.38, 0.32);
  float edge = boxEdge(at, reach, min(reach.x, reach.y) * 0.35);
  float body = 1.0 - smoothstep(-0.7, 0.7, edge);
  vec2 f = at / reach;
  vec3 on = tint * (0.8 + 0.3 * bump(f.y, 0.0, 0.8))
          + vec3(0.5) * exp(-1.4 * dot(f, f));
  vec3 c = mix(well, mix(tint * 0.05 + well, on, lit), body);
  return c + tint * lit * 0.18 * exp(-max(edge, 0.0) / (0.35 * cell.y)) * (1.0 - body);
}
```

## needles - Needles

A wall of analogue meters, one for each part of the sound. Not a graph
scene: it has no frequency axis, so never mark it "graph": true.

- Four to eight of them, each on its own stretch of the spectrum, two
  octaves or one. The level it shows is the loudest of five reads across its
  stretch of uSpectrumFullSlow: a needle has weight, and the slow spectrum
  moves as one does.
- The scale sweeps about 47 degrees each side of straight up, its last third
  in the second colour. Long marks with short ones between, and no numbers:
  drawn numbers are never sharp.
- The needle turns about a hub BELOW the face's bottom edge, throws a soft
  shadow a little down and right of itself, and is the thinnest, darkest
  thing there.
- The face is lit from below or within, warmest near the hub, and darkens to
  its edges. Glass over it; a metal or wooden surround.

```glsl
// The dark of a needle and its marks on a face, 0 to 1. p: from the hub, in
// face heights, y up. level 0 to 1.
float needleInk(vec2 p, float level, float pixel) {
  float far = length(p);
  float turn = atan(p.x, p.y);
  const float SWEEP = 0.82;
  float at = mix(-SWEEP, SWEEP, clamp(level, 0.0, 1.0));
  float needle = (1.0 - smoothstep(0.004, 0.004 + pixel, abs(sin(turn - at)) * far))
               * step(0.0, cos(turn - at)) * step(far, 0.60);
  float inside = step(abs(turn), SWEEP + 0.01);
  float arc = (1.0 - smoothstep(0.002, 0.002 + pixel, abs(far - 0.55))) * inside;
  float tick = abs(fract((turn + SWEEP) / 0.164 + 0.5) - 0.5) * 0.164 * far;
  float marks = (1.0 - smoothstep(0.002, 0.002 + pixel, tick))
              * step(0.55, far) * step(far, 0.61) * inside;
  return max(needle, max(arc, marks));
}
```

## scope - Oscilloscope

A trace burnt into an old screen.

- One colour, the phosphor's. The trace is white-hot in the middle and its
  colour a pixel out; a wide, faint bloom lies round it.
- It leaves a trail: the same trace from uSpectrumFullSlow under it at a
  third, then a fill to the floor at a tenth.
- Scan lines at a twentieth, a vignette, the glass bulging a little
  (p *= 1.0 + 0.05 * dot(p, p), on the glass and the bezel, never on the trace
  of a graph scene: it has to stay on the grid).
- A trace of the sound itself rather than its spectrum is uWaveform, drawn
  both ways from the middle. That one is no graph.

## peaks - Peaks that hold

What was loudest, staying a moment.

- In scene.frag a cap rides the bar and sinks after it: draw it at
  max(level, the same read of uSpectrumFullSlow), two or three pixels high, a
  gap under it.
- Peaks that WAIT and then fall need something that remembers: a 3D world's
  decay() (fluideq-graph-3d). Say so before you build one for that alone.
- A peak is the brightest, smallest thing in its column, and never the
  colour of the column's top.
