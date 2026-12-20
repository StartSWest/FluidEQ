---
name: fluideq-graph-3d
description: A graph scene as a 3D world - solid columns, glass towers, a line of light, held peaks, a polished floor reflecting it, bloom - with the world's axis on FluidEQ's grid and every frequency solved onto its line through the camera, so it stands over its line on every panel and span. Load with the world format before you write a graph world, and whenever the member asks for a 3D spectrum, 3D bars, columns, towers or a graph with depth.
---

# A graph that stands in a world

A graph world is a real place - a dark studio floor, a glass hall, a field
at night - with the spectrum standing in it as solid things, lit, reflected
and glowing. It is held to the same rule as a flat graph (A GRAPH SCENE):
every frequency over the grid's line for it, on every panel and at every
span. FluidEQ makes that possible with the world's "axis" and the camera it
hands every material, and this skill is how to build on them.

## The axis, and the camera that stays yours

    "axis": { "from": [-8, 0, 0], "to": [8, 0, 0] }

is where 20 Hz and 20 kHz stand in the world. FluidEQ fits the lens to those
two points every frame - a magnification and a shift of the picture, never a
move of the camera - so the two ends land on their grid lines wherever the
camera stands. The camera is the world's own: FluidEQ never turns, raises or
moves it, so frame the world as it should look. What follows from it:

- Run the axis along the world's x, level, across the middle of what the
  camera sees, and keep the camera in front of it: an axis seen end on, or
  an end behind the camera, leaves nothing to fit.
- Between the two ends, the camera's perspective draws whatever stands
  higher, lower, nearer or further than the axis spread out or drawn in: a
  column rising straight up from its place on the axis leans off its grid
  line as it rises when the camera looks down, and a second row behind the
  first, laid with the same numbers, is off the grid. So everything that
  carries a frequency - a column, its top, a held peak, a line of light, a
  label on the floor - solves where it stands in its vertex file, through
  the camera, at its own height and depth (On the grid and on the dB scale,
  below). Depth otherwise belongs to what carries no frequency: the floor,
  the hall, the sky, the haze, the scenery, which stand where you put them.
- A slow sway, push or rise of the camera is yours to keep: the lens fit
  and the solves follow it every frame. A pack.json "camera" may let the
  viewer tilt a little (viewPitch); FluidEQ keeps the viewer from turning a
  graph world sideways or zooming it.
- Where FluidEQ hands no camera (an older one), every solve keeps the
  world's own placement, and that is what it draws: lay the row along the
  axis at its depth so that placement is already a good picture.

## On the grid and on the dB scale

A frequency u (0 at 20 Hz, 1 at 20 kHz) stands on the panel's line
mix(r.x, r.y, u), and a level v from the spectrum (0 at -40 dB, 1 at the
peak) on the line mix(r.z, r.w, v): the band's floor and ceiling are the dB
scale beside the graph, and they move and shrink with the wave's height and
position on the View menu (A GRAPH SCENE, HEIGHTS). In a world both are
solved, never guessed with a formula: FluidEQ hands every material the
camera it draws the frame with, after the fit, as uWorldGraphCamera, and
c = uWorldGraphCamera * vec4(p, 1.0) puts a point p at
c.xy / c.w = 2.0 * panelUv - 1.0. Each of c.x / c.w and c.y / c.w is a ratio
of two lines in the point's x and height, so they solve in one step:

    uniform vec4 uSpectrumRect;
    uniform mat4 uWorldGraphCamera;

    // The height at which a point at (x, z) is drawn on level's line on the
    // scale, or before where FluidEQ hands no camera (an older one).
    float levelHeight(vec2 xz, float level, float before) {
      float t = 2.0 * mix(uSpectrumRect.z, uSpectrumRect.w, level) - 1.0;
      vec4 c0 = uWorldGraphCamera * vec4(xz.x, 0.0, xz.y, 1.0);
      vec4 c1 = uWorldGraphCamera[1];
      float slope = c1.y - t * c1.w;
      return abs(slope) < 1e-6 ? before : (t * c0.w - c0.y) / slope;
    }

    // The x at which a point at height y and depth z is drawn on frequency
    // u's grid line, or before where FluidEQ hands no camera.
    float lineX(float y, float z, float u, float before) {
      float t = 2.0 * mix(uSpectrumRect.x, uSpectrumRect.y, u) - 1.0;
      vec4 c0 = uWorldGraphCamera * vec4(0.0, y, z, 1.0);
      vec4 cx = uWorldGraphCamera[0];
      float slope = cx.x - t * cx.w;
      return abs(slope) < 1e-6 ? before : (t * c0.w - c0.x) / slope;
    }

    // The point at depth z drawn on frequency u's line AND level's line - a
    // column's top, a peak, a point of a line of light: both lines at once,
    // two equations in x and y. before is (x, y) where there is no camera.
    vec2 graphPoint(float u, float level, float z, vec2 before) {
      float tx = 2.0 * mix(uSpectrumRect.x, uSpectrumRect.y, u) - 1.0;
      float ty = 2.0 * mix(uSpectrumRect.z, uSpectrumRect.w, level) - 1.0;
      vec4 c0 = uWorldGraphCamera * vec4(0.0, 0.0, z, 1.0);
      vec4 cx = uWorldGraphCamera[0];
      vec4 cy = uWorldGraphCamera[1];
      float a = cx.x - tx * cx.w, b = cy.x - tx * cy.w, e = tx * c0.w - c0.x;
      float c = cx.y - ty * cx.w, d = cy.y - ty * cy.w, f = ty * c0.w - c0.y;
      float det = a * d - b * c;
      return abs(det) < 1e-9 ? before : vec2(e * d - b * f, a * f - e * c) / det;
    }

- Declare both uniforms in the hook: FluidEQ hands them to every material
  and declares neither. An older FluidEQ hands zeros: the slope and the
  determinant are 0 and the world's own placement (the last argument)
  stands.
- A column stands on its line from foot to top: its foot is at
  lineX(0.0, z, u, x), its top at graphPoint, and because the solved x
  moves in a straight line with the height, mix(foot, top, along) keeps the
  whole spine on the line. Solve each thing at its own depth: a row behind
  the axis given the axis's numbers stands off its lines.
- The flat spectrum reads 0 at -40 dB, so a silent row stands on r.z: put
  the band's floor where the row's foot is on screen with "spectrumRange"
  in pack.json (look at the picture with the music off), and let a column
  never shrink under a sliver.
- Nothing lifts a height off its line: no gain, tilt, curve, beat or random
  height of its own. A "response" stays at sensitivity 1 and threshold 0.
  The graph's analyser slope tips the spectrum the world hears (its View
  menu, up to 6 dB an octave about 1 kHz): draw every reading as it comes,
  and never assume the bass is the loud end.

## The row runs on past the axis

The axis's two points are 20 Hz and 20 kHz, the ends of uSpectrum and of
spec(u), and the graph draws wider: 10 Hz to 20 kHz on its usual span, 10 Hz
to 30 kHz at its widest. Whatever carries the music stops at the axis's ends
only if you stop it there, and then the listener's graph starts with an
empty strip. Carry it on: more columns past both points, a line that runs on
to the panel's sides, each reading its own frequency's real music from the
whole spectrum - specFull(u) in a formula, uSpectrumFull in GLSL, both at
u = log2(hz / 10) / 12, 10 Hz to 40.96 kHz. Past uSpectrumFullData.y (in a
formula, past Nyquist: 24 kHz on a 48 kHz output) nothing was measured and
it reads 0, so a column there rests on the floor. Never the end band carried
on: check_grid plays 14 Hz and 22 kHz, which only the whole spectrum
carries, and fails a world whose row stops at the axis (STOPS AT 20 Hz). An
older FluidEQ cannot read specFull and plays the world's shader instead.

## A row of columns on the grid's frequencies

Columns a third of an octave wide, at the standard centres, put a column
under 50 Hz, 100 Hz, 1 kHz and every other line of the grid: 29 from 25 Hz
to 16 kHz stand inside the band, and four under it (10, 12.5, 16 and 20 Hz)
and three over it (20, 25 and 31.5 kHz) carry the row on to the plot's ends,
each on the music measured at its own frequency. Their centres are evenly spaced in octaves, so a "line"
layout lays them exactly - but a line layout puts its first and last copies
AT "from" and "to", so it runs from the first centre to the last, never from
axis end to axis end. On an axis from x = A to x = B, the 36 centres run
from A + (B - A) x -0.1026322 to A + (B - A) x 1.0680400, and copy u (0..1
along the set) is the frequency -0.1026322 + 1.170672 x u along the
spectrum - and the frequency -0.0019009 + 0.9722222 x u on the whole
spectrum's axis, which is what each copy reads. For the axis above - the
fields and the layout are what a row needs; the colours, the glassy finish
and the mirror floor are only this example's look, never the scene's: choose
those from its own concept (fluideq-colours):

    "materials": {
      "column": { "kind": "physical", "colour": "#0e1626", "roughness": 0.18,
                  "clearcoat": 1, "emissive": "#000000",
                  "vertexFile": "column.vert", "fragmentFile": "column.frag" },
      "peak":   { "kind": "glow", "colour": "#d6f1ff", "emissiveIntensity": 2.4,
                  "vertexFile": "peak.vert" },
      "floor":  { "kind": "standard", "colour": "#04060b", "roughness": 0.45,
                  "metalness": 0.2, "mirror": 0.5, "mirrorBlur": 0.35 }
    },
    "nodes": [
      { "type": "mesh", "name": "Floor", "material": "floor",
        "geometry": { "kind": "plane", "size": [160, 80] },
        "rotation": [-1.5708, 0, 0], "receiveShadow": true },
      { "type": "instances", "name": "Columns", "material": "column",
        "geometry": { "kind": "box", "size": [0.42, 1, 0.42] },
        "layout": { "kind": "line", "count": 36,
                    "from": [-9.64212, 0, 0], "to": [9.08864, 0, 0] },
        "instance": {
          "position": ["x", "decay(max(specFull(-0.0019009 + 0.9722222 * u - 0.0083), max(specFull(-0.0019009 + 0.9722222 * u), specFull(-0.0019009 + 0.9722222 * u + 0.0083))), 0.12)", "z"],
          "colour": { "hsl": ["0.6 - 0.42 * u", 0.85, 0.55] } } },
      { "type": "instances", "name": "Peaks", "material": "peak",
        "geometry": { "kind": "box", "size": [0.42, 0.05, 0.42] },
        "layout": { "kind": "line", "count": 36,
                    "from": [-9.64212, 0, 0], "to": [9.08864, 0, 0] },
        "instance": {
          "position": ["x", "decay(max(specFull(-0.0019009 + 0.9722222 * u - 0.0083), max(specFull(-0.0019009 + 0.9722222 * u), specFull(-0.0019009 + 0.9722222 * u + 0.0083))), 0.8)", "z"] } }
    ]

Each copy is lifted by its level, 0..1, which only a formula can keep (its
decay is per copy), and its vertex file reads that level back from where
the copy stands and builds the column from the floor to the level's line,
on its frequency's line all the way up (the recipes are the ones above):

    // column.vert: from the floor to its level's line, on its grid line.
    vec3 worldDisplace(vec3 position, vec3 normal, WorldVertex v) {
      // Only the columns wear this material, and they are instances.
      vec4 origin = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float level = origin.y;
      float u = -0.1026322 + 0.0334478 * floor(v.instance.z + 0.5);
      vec2 top = graphPoint(u, level, origin.z, vec2(origin.x, 0.04 + 5.5 * level));
      float height = max(top.y, 0.04);
      float along = position.y + 0.5;                      // 0 at its foot, 1 at its top
      float foot = lineX(0.0, origin.z, u, origin.x);
      float x = mix(foot, top.x, along) + position.x;
      return vec3(x - origin.x, along * height - origin.y, position.z);
    }

    // peak.vert: the held peak's top on the line of the level it holds.
    vec3 worldDisplace(vec3 position, vec3 normal, WorldVertex v) {
      vec4 origin = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float held = origin.y;
      float u = -0.1026322 + 0.0334478 * floor(v.instance.z + 0.5);
      vec2 rest = graphPoint(u, held, origin.z, vec2(origin.x, 0.12 + 5.5 * held));
      return position + vec3(rest.x - origin.x, rest.y - 0.025 - origin.y, 0.0);
    }

- A column's level is the loudest of three reads across its third of an
  octave (0.0083 either side of its centre on the whole spectrum's axis, a
  tenth of an octave): one read at the centre alone misses a tone between
  two columns.
- decay(x, s) jumps up with the music and falls back with a half-life of s
  seconds, per copy: 0.12 is an analyser's quick fall, and the same read at
  0.8 is a held peak that floats down after its column. Each formula keeps a
  memory of its own, and both read the same music, so a held peak's top
  meets its column's top while the music holds.
- The node stands at the world's origin and the copies at no scale of their
  own: the hook's numbers are then the world's. The last arguments are the
  places this recipe had before the solves, for a FluidEQ that hands no
  camera. v.instance.z is the copy's number, as in the fragment file below.
- Columns may be any width up to the third of an octave they own (0.535
  here, 0.42 leaves a gap); thinner reads as glass, wider as a wall.

## Light that follows the music, per column

A material's fragment file knows which copy it is drawing, so each column
glows from its own frequency - brightest at its top, by the slow spectrum
so it never flickers - with the copy's own colour as its light:

    // column.frag
    void worldSurface(inout vec4 colour, inout vec3 emissive, WorldSurface s) {
      float copy = floor(s.instance.z + 0.5);             // round: it arrives a hair off
      float centre = -0.1026322 + 0.0334478 * copy;        // this column's frequency, as u
      // The whole spectrum, eased: every column on its own music.
      float level = texture(uSpectrumFullSlow, vec2((1.0 + 9.965784 * centre) / 12.0, 0.5)).r;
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
thin tube at the axis's depth, laid along the row by its vertex file so each
point stands on its frequency's line and its level's line (a ribbon's points
are formulas, which cannot solve them):

    "line": { "kind": "glow", "colour": "#9fe8ff", "emissiveIntensity": 2,
              "vertexFile": "line.vert" }

    { "type": "mesh", "name": "Line", "material": "line",
      "geometry": { "kind": "cylinder", "radius": 0.025, "tube": 0.025,
                    "size": [1, 1, 1], "segments": [6, 256], "open": true } }

    // line.vert: the cylinder's length is the row, 10 Hz to 31.5 kHz, each
    // point on its own frequency's eased music; past what was measured it
    // reads 0.
    float fullAt(float t) {
      float f = max((1.0 + 9.965784 * t) / 12.0, uSpectrumFullData.x);
      return textureLod(uSpectrumFullSlow, vec2(f, 0.5), 0.0).r;
    }
    vec3 linePoint(float t) {
      float x = mix(-8.0, 8.0, t);
      float level = clamp(fullAt(t), 0.0, 1.0);
      vec2 p = graphPoint(t, level, 0.0, vec2(x, 0.06 + 5.5 * level));
      return vec3(p, 0.0);
    }
    vec3 worldDisplace(vec3 position, vec3 normal, WorldVertex v) {
      float t = mix(-0.1026322, 1.0680400, clamp(position.y + 0.5, 0.0, 1.0));
      vec3 here = linePoint(t);
      vec3 along = normalize(linePoint(t + 0.004) - linePoint(t - 0.004));
      vec3 side = normalize(cross(along, vec3(0.0, 1.0, 0.0)));
      return here + cross(side, along) * position.x + side * position.z;
    }

Read uSpectrumFullSlow, the eased whole spectrum, for a line: the quick one
along 256 rings is a comb that shimmers. The line runs from
10 Hz to 31.5 kHz (t from -0.1026322 to 1.0680400), on past the axis's ends
to the plot's sides on the music measured there, down to the floor past
Nyquist.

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
  tones and its levels. Never the spectrum: not one point of it - a
  jellyfish or a lamp glowing with texture(uSpectrumSlow, vec2(0.45, 0.5)),
  which check_grid reads as the graph lit in the wrong place - and not its
  average over a range either, which lights with every level played:
  Jellyfish's jellies glowed with the midrange's average, swam over the
  meadow, and read as the meadow standing 4 dB high. uBands.y is that
  midrange. A column glows from its own frequency, at its own place, and
  from nothing else.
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

Two rows of 36 copies, each with a few formulas, a 512-segment ribbon and a
mirror cost well under the frame's budget. The mirror draws the world twice
and glass (transmission) draws it again behind itself: columns that only
look like glass - clearcoat, a dark body and an emissive rim - cost nothing
more. A row of copies laid out by number in a vertex file, as the world
format describes, is how to go past a few hundred.

## A ridge or a waterfall

A terrain node lays the spectrum's recent past over depth, the newest row at
its far edge. Its rows are built by FluidEQ, not by a vertex file of yours,
so none of them is solved: only the row at the axis's depth is on the grid,
and every row in front of it is drawn spread out by its distance. Such a
scene can pass only when its depth is small against the camera's distance
from it: build it, then let check_grid say, and prefer columns or a line
when it does not.
