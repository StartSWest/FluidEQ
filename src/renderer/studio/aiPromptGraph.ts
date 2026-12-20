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
 * a 3D row of columns fitted by eye with the camera, and - told never to draw
 * under 20 Hz - "Afterglow Wave" stopping at 20 Hz with the octave of plot
 * under it empty (Ivan, 2026-12-09: "is the agent taking into consideration
 * all freq ranges and slopes?"). Told then to carry the edge's value on, the
 * agent said so to Ivan the same day, and he asked for the real spectrum
 * there instead ("is the what to listen broken not providing the full 10 Hz
 * to 30k spectrum for all graph modes? fix it"): THE WHOLE SPECTRUM is
 * `uSpectrumFull` (`common/sceneSpectrumFull.ts`), and check_grid's tones
 * past both ends fail an edge filled by invention.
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
- moves r with the span chosen on the graph's View menu (10 Hz to 20 kHz by
  default, 10 Hz to 30 kHz at its widest, 20 Hz to 16 kHz at its narrowest),
  so r.y can lie past 1, the band reaching past the panel. Draw by r alone:
  never clamp r into the panel, never assume r.x >= 0 or r.y <= 1, and never
  fade or stop the spectrum at the panel's sides.
- holds the viewer's camera to looking up and down (where "camera" allows
  it): turning sideways or zooming would move every frequency off its line.
THE RULE. r.x is 20 Hz and r.y 20 kHz, evenly in octaves: frequency hz is at
    float u = log(hz / 20.0) / log(1000.0);   // and uv.x = mix(r.x, r.y, u)
and uSpectrum holds 20 Hz-20 kHz there. A bar, a column or a point of the
line stands with its CENTRE at its frequency's uv.x. Never spread bars over
the panel instead, never add margins of your own at the sides, never
stretch, curve or warp the frequency axis.
THE WHOLE SPECTRUM. The plot runs past r.x and r.y (by default an octave
under 20 Hz), and uSpectrumFull carries the real music out there. Read the
whole width from it, the band too, with d = uSpectrumFullData:
    float hz = 20.0 * pow(1000.0, (x - r.x) / (r.y - r.x));   // x across
    float v = texture(uSpectrumFull, vec2(max(log2(hz / 10.0) / 12.0, d.x), 0.5)).r;
Never fill past r.x or r.y with uSpectrum's edge value carried on. Above
d.y nothing was measured (Nyquist: 24 kHz at 48 kHz, 22.05 at 44.1) and
it reads 0: there the music rests on its floor, the scenery runs on to the
panel's side - never hold the last value, never a bare strip. Eased, it is
uSpectrumFullSlow.
THE SLOPE. The graph's analyser slope (View menu, up to 6 dB an octave about
1 kHz) tips the spectrum the scene hears: never assume it flat or the bass
loudest, and add no threshold or floor that hides the quieter end.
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
and r.y wherever the camera stands. The camera is the world's own: FluidEQ
never moves or turns it, so frame the world as it should look. Between the
two ends a frequency lands on its line only where it is placed through the
camera, because a camera looking down or swaying draws what stands higher,
nearer or further spread out or drawn in. So anything that must read as a
frequency - a bar, its top, a point of a ridge, a marker, a label - solves
its x through uniform mat4 uWorldGraphCamera at its own height and depth,
and its height on the scale the same way, never by eye: fluideq-graph-3d has
both recipes. A hook that reads them declares uniform vec4 uSpectrumRect;
and uniform mat4 uWorldGraphCamera; itself (FluidEQ hands both to every
material and declares neither). On a FluidEQ that hands no camera the matrix
is all zeros, and the recipes keep the world's own placement, which
should still look right. Scenery that is not a frequency (a balloon, a
tree, the ground) stands where you put it.
CHECK IT. ${reach === 'none' ? "If you have FluidEQ's check_grid tool, use it: it" : 'check_grid'} plays pure tones at ${GRID_CHECK_TONES.map(hz).join(', ')} one at a
time, finds where the scene lights up for each, and says how far that is from
the grid's line, on the graph's panels and spans - "shifted" or
"stretched" when the whole layout is off, and by how many octaves. Then it
plays the whole spectrum at ${GRID_CHECK_LEVELS.map((db) => `${db} dB`).join(', ')}, with the wave full and lowered,
and says how high the scene rose against the scale - "low", "high",
"squashed" - and how much of the plot past 20 Hz and 20 kHz moved ("stops at
20 Hz"); and plays the tones again with the slope on. Its 14 Hz and 22 kHz
tones are in uSpectrumFull alone: an edge carried on lights nothing there. Run it after anything that moves where or how high the spectrum
is drawn, fix what it reports, and run it again until it passes: FluidEQ
will not publish a graph scene that does not.

`;

export default graphSection;
