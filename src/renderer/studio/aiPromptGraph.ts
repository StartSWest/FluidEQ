import { GRID_CHECK_TONES } from 'common/sceneGridCheck';
import { GRID_CHECK_LEVELS } from 'common/sceneGridHeights';
import type { TPromptReach } from './aiPromptLook';

const hz = (value: number) =>
  value >= 1000 ? `${value / 1000} kHz` : `${value} Hz`;

/**
 * The part of the Studio's AI prompt (`aiPrompt.ts`) for a scene that draws
 * each frequency over the EQ graph's grid line for it (`common/sceneGraph.ts`):
 * the mark, the rule, what FluidEQ does with such a scene, a 3D world's axis,
 * and check_grid, which measures it.
 *
 * Written from what went wrong on the first graph scenes members made: a wave
 * stretched over the whole panel (the band is the spectrum's, and the plot
 * runs past it), bars spread evenly over the panel rather than over the band,
 * and a 3D row of columns fitted by eye with the camera.
 *
 * English, like the rest of the prompt: it is read by a model.
 */
const graphSection = (
  reach: TPromptReach,
) => `A GRAPH SCENE (pack.json "graph": true)
Some scenes are a graph: bars, columns, a line or a ridge laid out along the
spectrum, each frequency at its own place across the width. Over the EQ graph
FluidEQ draws its grid on top of the scene, with a line and a name at 50 Hz,
100 Hz, 1 kHz and the rest, so in such a scene every frequency has to stand
exactly over the grid's line for it, or the grid measures the wrong thing.
A picture that only moves with the music - a landscape, a dancer, a sky - is
not a graph, and is never marked one.
Mark it "graph": true in pack.json, and FluidEQ:
- lets the listener look closer at the frequencies (Ctrl and the wheel over
  the graph) and moves r with the grid: r.x and r.y then lie far outside
  0..1, the band reaching past the panel. Draw by r alone: never clamp r into
  the panel, never assume r.x >= 0 or r.y <= 1, and never fade or stop the
  spectrum at the panel's sides - what lies outside is simply not seen.
- holds the viewer's camera to looking up and down (where "camera" allows
  it): turning sideways or zooming would move every frequency off its line.
THE RULE. The spectrum runs from 20 Hz at its left end (u = 0) to 20 kHz at
its right end (u = 1), evenly in octaves. Frequency hz is at
    float u = log(hz / 20.0) / log(1000.0);   // and uv.x = mix(r.x, r.y, u)
and texture(uSpectrum, vec2(u, 0.5)) is the level there. A bar, a column or
a point of the line stands with its CENTRE at its frequency's uv.x: for n
bars across the spectrum, bar i is centred at mix(r.x, r.y, (i + 0.5) / n)
and reads the spectrum at (i + 0.5) / n. Never spread bars over the panel
instead of the band, never add margins of your own at the sides, never
stretch, curve or warp the frequency axis, and never draw a frequency below
20 Hz or above 20 kHz: there is no sound there to draw.
HEIGHTS. r.z and r.w are also the dB scale beside the graph - r.z 40 dB under
the peak, r.w the peak - and move and shrink with the wave on my View menu.
The spectrum is on that scale, so the top of whatever stands for a level v
goes exactly at y = mix(r.z, r.w, v), with nothing of its own lifting it: a
"response" of sensitivity 1 and threshold 0. "spectrumRange" moves band and
scale together.
A 3D WORLD that is a graph gives world.json an "axis" (see A 3D WORLD):
    "axis": { "from": [-8, -1, 0], "to": [8, -1, 0] }
the points in the world where 20 Hz and 20 kHz stand on its row of bars.
FluidEQ fits the lens to those two points every frame, so they land on r.x
and r.y whatever the camera does and however close the listener looks. Lay
the row straight between them, evenly in octaves (a copy's u along the row is
its frequency: spec(u)), at one depth: a curved row puts every frequency
between the two ends off its line however exact the ends are. FluidEQ stands
the camera upright facing the row square, the look down kept as a shift of
the lens, so whatever rises from the row or hangs under it stays over its
frequency. What stands nearer or further than the row is drawn spread out or
drawn in by its distance: put anything that must read as a frequency (a
second row, labels) on the row's own depth, or on the line from the camera
through its frequency's point on the row. Looking closer spreads the whole
world across and keeps its height, so the row's bars widen like the grid's
spacing; scenery that should keep its shape (a balloon, a tree) divides its
x and z by max(1.0, uSpectrumRect.y - uSpectrumRect.x) in its worldDisplace,
declaring uniform vec4 uSpectrumRect; in that hook itself (FluidEQ hands it
to every material but does not declare it, so declaring it is what lets the
hook read it, on every FluidEQ). Its heights on the scale are solved
through uniform mat4 uWorldGraphCamera, never guessed: fluideq-graph-3d has
the recipe.
CHECK IT. ${reach === 'none' ? "If you have FluidEQ's check_grid tool, use it: it" : 'check_grid'} plays pure tones at ${GRID_CHECK_TONES.map(hz).join(', ')} one at a
time, finds where the scene lights up for each, and says how far that is from
the grid's line, at the graph's shapes and looking closer - "shifted" or
"stretched" when the whole layout is off, and by how many octaves. Then it
plays the whole spectrum at ${GRID_CHECK_LEVELS.map((db) => `${db} dB`).join(', ')}, with the wave full and lowered,
and says how high the scene rose against the scale - "low", "high",
"squashed". Run it after anything that moves where or how high the spectrum
is drawn, fix what it reports, and run it again until it passes: FluidEQ
will not publish a graph scene that does not.

`;

export default graphSection;
