---
name: fluideq-graph-3d
description: A graph scene as a 3D world - solid columns, glass towers, a line of light, held peaks, a polished floor reflecting it, bloom - with the world's axis on FluidEQ's grid, so every frequency stands over its line at every zoom. Load with the world format before you write a graph world, and whenever the member asks for a 3D spectrum, 3D bars, columns, towers or a graph with depth.
---

# A graph that stands in a world

A graph world is a real place - a dark studio floor, a glass hall, a field
at night - with the spectrum standing in it as solid things, lit, reflected
and glowing. It is held to the same rule as a flat graph (A GRAPH SCENE):
every frequency over the grid's line for it, at every span and as close as
the listener looks. FluidEQ makes that possible with the world's "axis",
and this skill is how to build on it.

## The axis, and the one depth that is on the grid

    "axis": { "from": [-8, 0, 0], "to": [8, 0, 0] }

is where 20 Hz and 20 kHz stand in the world. FluidEQ fits the lens to those
two points every frame, so the frequencies between them, evenly in octaves,
land on their grid lines wherever the camera stands and however close the
listener looks. What follows from it:

- Everything that carries a frequency stands at the axis's depth, along the
  axis: the columns, their peaks, the line of light. Something nearer the
  camera than the axis is drawn spread out from the middle, something
  further drawn in, by its distance - a second row behind the first, laid
  with the same numbers, is off the grid. Something that carries a
  frequency further back stands on the line from the camera through its
  frequency's place on the row: x = camX + (xRow - camX) x depth / rowDepth,
  where depth is camZ - its z and rowDepth is camZ - the axis's z, and it is
  wider by the same depth / rowDepth to cover the same third of an octave.
  Name the camera's place in "vars" and use those names in the camera and in
  that formula alike, so a slow push keeps it on its lines. Depth otherwise
  belongs to what carries no frequency: the floor, the hall, the sky, the
  haze.
- Run the axis along the world's x, level, with the camera's x at the
  axis's middle and its target in front of it ([0, y, 0] for the axis
  above). FluidEQ stands a graph world's camera upright where it is, facing
  the axis square and level: its look down becomes a shift of the lens, so
  the row stays at the height on screen the camera framed it at, and its
  roll is dropped. Whatever rises from the row or hangs under it then rises
  straight up its frequency's grid line, so look down on the row as much as
  the picture wants. A camera turned more than a third of a turn away from
  facing the axis is left as it is, tilt, roll and all: face the axis.
- Looking closer spreads the world across and keeps its height, as the
  grid's level scale stays: the row's columns widen as the grid's lines
  spread apart and stand as tall as before. Scenery widening with them is
  often right - a hall that opens up as the listener leans in. Scenery
  whose shape must hold - a balloon, a tree, a statue - narrows itself in
  its material's worldDisplace by dividing its x and z by
  max(1.0, uSpectrumRect.y - uSpectrumRect.x), which is 1 in every view of
  the whole graph; its place still spreads with the rest. The hook declares
  `uniform vec4 uSpectrumRect;` itself: FluidEQ hands the value to every
  material but leaves it out of the contract, because hooks have always
  declared it. Declared, it compiles on every FluidEQ, and one from before
  the closer look never runs the band past the panel, so nothing narrows
  there.
- Never orbit or sway the camera: FluidEQ faces it back to the axis, and
  only its moving place is left, which moves everything off the row's depth
  across its lines. A slow push in and out, or a slow rise, is free: the
  lens fit undoes the distance. A pack.json "camera" may let the viewer
  tilt a little (viewPitch); a camera formula that reads it, and any vars
  worked out from that camera, read it alike.

## A row of columns on the grid's frequencies

Columns a third of an octave wide, at the standard centres from 25 Hz to
16 kHz, put a column under 50 Hz, 100 Hz, 1 kHz and every other line of the
grid. Their centres are evenly spaced in octaves, so a "line" layout lays
them exactly - but a line layout puts its first and last copies AT "from"
and "to", so it runs from the first centre to the last, never from axis end
to axis end. On an axis from x = A to x = B, the 29 centres run from
A + (B - A) x 0.0311651 to A + (B - A) x 0.967703, and copy u (0..1 along
the set) is the frequency 0.0311651 + 0.936538 x u along the spectrum. For
the axis above:

    "materials": {
      "column": { "kind": "physical", "colour": "#0e1626", "roughness": 0.18,
                  "clearcoat": 1, "emissive": "#000000",
                  "fragmentFile": "column.frag" },
      "peak":   { "kind": "glow", "colour": "#d6f1ff", "emissiveIntensity": 2.4 },
      "floor":  { "kind": "standard", "colour": "#04060b", "roughness": 0.45,
                  "metalness": 0.2, "mirror": 0.5, "mirrorBlur": 0.35 }
    },
    "nodes": [
      { "type": "mesh", "name": "Floor", "material": "floor",
        "geometry": { "kind": "plane", "size": [160, 80] },
        "rotation": [-1.5708, 0, 0], "receiveShadow": true },
      { "type": "instances", "name": "Columns", "material": "column",
        "geometry": { "kind": "box", "size": [1, 1, 1] },
        "layout": { "kind": "line", "count": 29,
                    "from": [-7.50136, 0, 0], "to": [7.48325, 0, 0] },
        "instance": {
          "position": ["x", "0.5 * (0.04 + 5.5 * decay(max(spec(0.0311651 + 0.936538 * u - 0.01), max(spec(0.0311651 + 0.936538 * u), spec(0.0311651 + 0.936538 * u + 0.01))), 0.12))", "z"],
          "scale": [0.42, "0.04 + 5.5 * decay(max(spec(0.0311651 + 0.936538 * u - 0.01), max(spec(0.0311651 + 0.936538 * u), spec(0.0311651 + 0.936538 * u + 0.01))), 0.12)", 0.42],
          "colour": { "hsl": ["0.6 - 0.42 * u", 0.85, 0.55] } } },
      { "type": "instances", "name": "Peaks", "material": "peak",
        "geometry": { "kind": "box", "size": [1, 1, 1] },
        "layout": { "kind": "line", "count": 29,
                    "from": [-7.50136, 0, 0], "to": [7.48325, 0, 0] },
        "instance": {
          "position": ["x", "0.12 + 5.5 * decay(max(spec(0.0311651 + 0.936538 * u - 0.01), max(spec(0.0311651 + 0.936538 * u), spec(0.0311651 + 0.936538 * u + 0.01))), 0.8)", "z"],
          "scale": [0.42, 0.05, 0.42] } }
    ]

- A column's level is the loudest of three reads across its third of an
  octave (0.01 either side of its centre, in u): one read at the centre
  alone misses a tone between two columns.
- decay(x, s) jumps up with the music and falls back with a half-life of s
  seconds, per copy: 0.12 is an analyser's quick fall, and the same read at
  0.8 is a held peak that floats down after its column. A box's centre is its
  middle, so it stands on the floor at half its height. Each formula keeps a
  memory of its own, and the two columns' formulas read the same music, so
  the height and the place always agree.
- Columns may be any width up to the third of an octave they own (0.535
  here, 0.42 leaves a gap); thinner reads as glass, wider as a wall.

## Light that follows the music, per column

A material's fragment file knows which copy it is drawing, so each column
glows from its own frequency - brightest at its top, by the slow spectrum
so it never flickers - with the copy's own colour as its light:

    // column.frag
    void worldSurface(inout vec4 colour, inout vec3 emissive, WorldSurface s) {
      float copy = floor(s.instance.z + 0.5);             // round: it arrives a hair off
      float centre = 0.0311651 + 0.0334478 * copy;        // this column's frequency, as u
      float level = texture(uSpectrumSlow, vec2(centre, 0.5)).r;
      float up = clamp(s.local.y + 0.5, 0.0, 1.0);        // 0 at its foot, 1 at its top
      float rim = smoothstep(0.42, 0.5, max(abs(s.local.x), abs(s.local.z)));
      emissive = s.tint * (0.08 + level * (0.35 + 1.4 * up * up) + 0.5 * rim * level);
      colour.rgb = mix(colour.rgb, s.tint * 0.25, 0.5);
    }

(0.0334478 is a third of an octave along the spectrum; a different count or
range of columns changes both numbers.) Keep the emissive under 1 except at
the loudest tops, and the bloom's threshold about 1: then only the peaks and
the tops of loud columns bloom, and the row stays readable under the EQ
curve. Past 1 everywhere, the whole row is one blur.

## A line of light

A glowing line along the axis - alone, or over the columns' tops - is a
ribbon at the axis's depth. It faces the camera, which is right for light:

    { "type": "ribbon", "name": "Line", "segments": 512,
      "point": ["-8 + 16 * u", "0.06 + 5.5 * slow(u)", 0],
      "width": 0.05, "colour": "#9fe8ff" }

Read slow(u), the eased spectrum, for a line: spec(u) along 512 segments is
a comb that shimmers. A line drawn from 20 Hz to 20 kHz exactly is the one
ribbon that never reaches past the grid's ends.

## The place round it

- The floor: a large plane with "mirror" 0.3 to 0.6 and a little
  "mirrorBlur", so every column stands on its reflection - the single thing
  that most makes a row of boxes read as a place. Make it far larger than
  the picture: under the Compact player and round the Backdrop the world runs
  on past the panel.
- Light: a "hemisphere" light from the sky and the floor, one "directional"
  key from above and to one side so the columns have a lit and a dark face,
  and the glow of the columns themselves. Shadows on the floor are a nice
  touch, but the mirror already grounds them: one shadow-casting light at
  most.
- "bloom": { "strength": 0.5 to 0.8, "radius": 0.5 to 0.7, "threshold": 1 },
  "toneMapping": "aces", and a little "vignette" (0.3).
- Everything that is not the row answers the music as a whole: uBands,
  uLevel and the beat, which check_grid holds still while it plays its
  tones, or uSpectrumSlow averaged over the whole range it stands for.
  Never one point of the spectrum - a jellyfish or a lamp glowing with
  texture(uSpectrumSlow, vec2(0.45, 0.5)): looking closer, check_grid reads
  that light as the graph lit in the wrong place. A column glows from its
  own frequency, at its own place, and from nothing else.
- The sky (scene.frag) is the hall or the night behind the row: a deep
  gradient, a soft glow low on the horizon that swells with the bass
  (uBands.x). It never draws the columns as well while the world plays
  (they would show through as ghosts): draw a flat graph there only while
  uParam_world < 0.5 (A 3D WORLD), so an older FluidEQ, or a machine that
  cannot build the world, still shows a graph.

## Day and night

By night the floor and the hall are near black and the columns are their
own light. By day (p.daylight toward 100) the hemisphere light and the
exposure come up, the floor turns a light polished grey, the columns' own
light softens and their colour carries them. Swing the key light's colour
and strength with p.daylight; never leave the night lit (the Night check
must pass).

## What it costs

Two rows of 29 copies, each with a few formulas, a 512-segment ribbon and a
mirror cost well under the frame's budget. The mirror draws the world twice
and glass (transmission) draws it again behind itself: columns that only
look like glass - clearcoat, a dark body and an emissive rim - cost nothing
more. A row of copies laid out by number in a vertex file, as the world
format describes, is how to go past a few hundred.

## A ridge or a waterfall

A terrain node lays the spectrum's recent past over depth, the newest row at
its far edge. Only the row at the axis's depth is on the grid; every row in
front of it is drawn spread out by its distance. Such a scene can pass only
when its depth is small against the camera's distance from it: build it,
then let check_grid say, and prefer columns or a line when it does not.
