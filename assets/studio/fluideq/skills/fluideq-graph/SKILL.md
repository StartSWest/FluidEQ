---
name: fluideq-graph
description: Bars, a line, a filled curve, a glowing ridge, held peaks - a graph scene in scene.frag on FluidEQ's real frequencies, standing on the EQ grid and sharp at every size. Load before you build or change one, whenever the member says graph, spectrum, analyser, bars, EQ, curve, peaks or frequencies, and whenever an idea gives no direction. A graph as a 3D world is fluideq-graph-3d.
---

# A graph scene that is worth showing

FluidEQ is an equalizer, and its scenes play inside the EQ graph: the
listener's own EQ curve, its band handles and the grid's lines and names are
drawn on top of the scene. A graph scene is the spectrum itself, drawn so
well that the grid reads it: every frequency over its own grid line, at every
span of the graph's View menu and on every panel, from the Compact player to
full screen. The rule and the "graph": true mark are in A GRAPH SCENE; this
is how to make one that looks finished.

## The axis, in pixels

Everything about a graph scene is measured along one axis. Keep these as
consts at the top of the file and build from them:

    const float OCTAVES = 9.965784;   // log2(1000): 20 Hz to 20 kHz
    const float LOG2_50 = 5.643856;   // log2(50): octaves from 20 Hz to 1 kHz

    // Where along the spectrum this pixel is: 0 at 20 Hz, 1 at 20 kHz.
    float uAt(float x, vec4 r) { return (x - r.x) / (r.y - r.x); }

    // How many pixels one octave covers now. It grows with the panel and the
    // span, and it is what every size of yours is measured against.
    float pxPerOctave(vec4 r) { return abs(r.y - r.x) * uResolution.x / OCTAVES; }

- Give every width that is not a frequency - a gap, a line's thickness, a
  glow's reach, a cap's height - in pixels (uResolution), never in uv: in uv
  a 2-pixel line on the Compact player is 8 in full screen, and a hairline
  on a small panel.
- Give every width that IS a frequency - a bar, a smoothing window - in
  octaves. Then a wider panel or span widens the bars exactly as the grid's
  lines spread apart, and every bar stays on its line.
- Never place a frequency by the panel: r.x and r.y move with the span and
  the panel, and on the 20 Hz to 16 kHz span r.y lies past the panel's
  right side.

## The panel is wider than the spectrum

uSpectrum holds 20 Hz to 20 kHz (r.x to r.y), and that is all of the music
FluidEQ hears. The graph draws wider: its View menu runs 10 Hz to 20 kHz by
default - an octave of plot under 20 Hz - and 10 Hz to 30 kHz at its widest,
with plot past 20 kHz as well. So on the span most listeners keep, r.x sits
well inside the panel, and whatever the scene leaves empty left of it is an
empty strip at the start of their graph.

- Draw the whole panel. Past r.x and r.y the scene carries on: the line runs
  on level with its last reading (read the spectrum at clamp(u, 0.0, 1.0) -
  specCurve already does) or eases down gently towards the panel's side; the
  fill, the floor and the reflection carry on under it; the row of bars
  carries on, each bar out there reading the edge's value, a little lower
  the further out if you like.
- Never stop at 20 Hz or 20 kHz: no test of u < 0.0 or u > 1.0 that returns
  the background, no discard, no fade to nothing at the band's ends. A scene
  that ends at r.x ends in the middle of the listener's graph, and check_grid
  fails it (STOPS AT 20 Hz).
- Out there the bars keep their rhythm: the third-octave centres go on past
  the band (16, 12.5, 10 Hz under it; 25, 31.5 kHz over it).

## Reading the spectrum well

uSpectrum holds 512 readings, evenly in octaves from 20 Hz to 20 kHz -
reading i at u = i / 511 - made from the analyser's 320 points, about 32 an
octave. texture() joins them with straight lines. On a small panel that is
fine; on a full-screen graph 3600 pixels wide one octave is about 330
pixels, the analyser's points stand 10 pixels apart, and every one of them
shows as a corner. Read it as a curve:

    // The spectrum at u as a smooth curve through the four readings round it
    // (Catmull-Rom). Use it wherever the reading is drawn as a line or a top.
    float specCurve(sampler2D s, float u) {
      float x = clamp(u, 0.0, 1.0) * 511.0;
      int i = int(floor(x));
      float t = x - float(i);
      float a = texelFetch(s, ivec2(max(i - 1, 0), 0), 0).r;
      float b = texelFetch(s, ivec2(i, 0), 0).r;
      float c = texelFetch(s, ivec2(min(i + 1, 511), 0), 0).r;
      float d = texelFetch(s, ivec2(min(i + 2, 511), 0), 0).r;
      return clamp(b + 0.5 * t * (c - a + t * (2.0 * a - 5.0 * b + 4.0 * c - d
        + t * (3.0 * (b - c) + d - a))), 0.0, 1.0);
    }

A raw analyser line is a comb of narrow spikes that reads as noise across a
room. A line that reads as music is smoothed over a fraction of an octave -
a sixth for a lively line, a third for a calm one - with five reads weighted
1, 4, 6, 4, 1:

    float specSmooth(sampler2D s, float u, float octaves) {
      float w = 0.5 * octaves / OCTAVES;
      return 0.375 * specCurve(s, u)
        + 0.25 * (specCurve(s, u - w) + specCurve(s, u + w))
        + 0.0625 * (specCurve(s, u - 2.0 * w) + specCurve(s, u + 2.0 * w));
    }

- The graph's analyser slope (its View menu: 0, 1.5, 3, 4.5 or 6 dB an
  octave, about 1 kHz) tips what the scene hears too: at 4.5 the bass comes
  in about 19 dB lower at 50 Hz and the treble higher, and the whole
  spectrum comes down at once when the treble would pass the top. Never
  assume a flat spectrum, a loud bass or a quiet treble: no threshold or
  floor of your own that hides the quieter end, no gain or tilt that
  "corrects" it. check_grid plays its tones again with the slope on.
- uSpectrum is the music now; uSpectrumSlow the same, risen in 180 ms and
  fallen in 420. A line or a bar follows uSpectrum. Every area that changes
  brightness - a fill, a glow, a floor's reflection - follows uSpectrumSlow,
  or it flickers (RULES: nothing flashes).
- 0..1 of the reading spans 40 dB under the music's peak, and so does the
  dB scale FluidEQ draws beside the graph, between r.z and r.w: a reading v
  stands at mix(r.z, r.w, v), exactly (HEIGHTS, below). A record's treble
  lies 20 to 40 dB under its bass, and the scale says so - unless the slope
  tips it up: draw it as it comes. A tilt, a gain or a curve of the scene's own lifts the reading off
  its line on the scale, and check_grid's heights fail it.

- Colour belongs to the frequency, never to the pixel: take a bar's or the
  line's hue from its u, so the bass keeps its colour on every panel and
  span. Brightness and warmth may follow the level.

## Bars that split as the panel grows

Bars a third of an octave wide have their centres at 1000 x 2^(j / 3) Hz,
and among them are 50, 100, 200, 500 Hz and 1, 2, 5, 10 kHz to a hundredth of
an octave - the grid's own lines. Halve them (6 an octave, then 12, 24) and
the centres of the wider bars are still among the narrower ones', so bars can
split in two as the panel grows and never leave their lines. Pick
the count from the pixels an octave covers, keep every bar at least about 16
pixels wide, and fade from one count to the next so nothing pops:

    // One bar set: 1 inside this pixel's bar, its level in .y.
    vec2 barAt(vec2 uv, vec4 r, float perOctave) {
      float octave = uAt(uv.x, r) * OCTAVES - LOG2_50;    // octaves from 1 kHz
      float j = floor(octave * perOctave + 0.5);          // this pixel's bar
      float centre = (LOG2_50 + j / perOctave) / OCTAVES; // its frequency, as u
      float halfWide = 0.5 / (perOctave * OCTAVES);       // half its width, in u
      // Past 20 Hz and 20 kHz the row carries on, each bar on the edge's value.
      float read = clamp(centre, halfWide, 1.0 - halfWide);
      float level = max(specCurve(uSpectrum, read),
        max(texture(uSpectrum, vec2(read - 0.6 * halfWide, 0.5)).r,
            texture(uSpectrum, vec2(read + 0.6 * halfWide, 0.5)).r));
      float barPx = pxPerOctave(r) / perOctave;
      float edgePx = (0.5 - abs(octave * perOctave - j)) * barPx;
      float gapPx = max(2.0, barPx * 0.16);
      float inside = smoothstep(0.5 * gapPx - 0.5, 0.5 * gapPx + 0.5, edgePx);
      float t = (uv.y - r.z) / (r.w - r.z);               // 0 at the floor, 1 at the top
      float tall = step(0.0, t) * smoothstep(0.0, 1.5 / (abs(r.w - r.z) * uResolution.y), level - t);
      return vec2(inside * tall, level);
    }

    // In sceneColour: the count for this width, and the next one fading in.
    float steps = clamp(log2(pxPerOctave(r) / (3.0 * 16.0)), 0.0, 3.0);
    float near = floor(steps);
    vec2 a = barAt(uv, r, 3.0 * exp2(near));
    vec2 b = barAt(uv, r, 3.0 * exp2(min(near + 1.0, 3.0)));
    float k = smoothstep(0.7, 1.0, fract(steps)) * step(near, 2.5);
    vec2 bar = mix(a, b, k);

A bar's level is the loudest of three reads across it - one at the middle
alone misses a tone between two bars. Its top can be rounded, lit along its
rim, or carry a cap: draw the cap 2 to 3 pixels high at max(level, the same
read from uSpectrumSlow), and it rides on the bar as it rises and floats
down after it on the slow spectrum's fall - a peak that lingers, without
the memory a flat shader does not have. Real held peaks that wait and then
fall need a 3D world's decay() (fluideq-graph-3d).

## A line, and the light under it

A line is sharp when its width is measured across the curve, not straight
up: where the curve climbs steeply a vertical distance makes it look thin
and broken. With the curve's height in pixels, its slope comes free from
dFdx:

    float curvePx = mix(r.z, r.w, v) * uResolution.y;   // v from specSmooth
    float slope = dFdx(curvePx);                        // pixels up per pixel across
    float d = abs(uv.y * uResolution.y - curvePx) / sqrt(1.0 + slope * slope);
    float core = 1.0 - smoothstep(0.5 * widthPx - 0.75, 0.5 * widthPx + 0.75, d);
    float glow = exp(-d / glowPx) * 0.35;               // no bloom here: glow is drawn

- A flat shader has no bloom pass: a line glows because you draw the glow,
  a soft falloff from its distance d, in the line's own hue and a little
  whiter at the core. Keep the glow narrow (8 to 20 pixels) and the core
  thin (1.5 to 3): the EQ curve is drawn over it and must stay the
  brightest line on the graph.
- Under the line, a fill: transparent at the floor, rising to a third of
  the line's colour just under it, following uSpectrumSlow so it breathes
  rather than blinks. A second line from uSpectrumSlow, dimmer, behind the
  first gives the graph depth and a sense of the recent past.
- A reflection under the floor (the fill mirrored, a fifth as bright,
  fading over 20% of the band's height) grounds a graph that would
  otherwise float.

## Under the curve and the grid

- The listener's EQ curve, its handles and the grid's names are drawn over
  the scene in the window's colours. Keep the brightest parts of the scene
  thin and the large areas dark and calm (by day, light and calm), so the
  curve stays the first thing the eye finds. Never a white or near-white
  area under the curve at night.
- Never draw your own grid, frequency names or dB numbers: FluidEQ draws
  them, on the right frequencies, in the listener's language. Two grids
  never line up.
- HEIGHTS. The bars and the line rise from r.z toward r.w, and those are
  the dB scale beside the graph: r.z 40 dB under the music's peak, r.w the
  peak. The listener's wave sliders move, shrink and flip them (r.w below
  r.z hangs them from the top), and the scene follows by reading
  t = (uv.y - r.z) / (r.w - r.z) as above, so a bar's top, a cap's top and
  the line stand exactly on their level's line. Size a glow, an outline or
  a cap by pixels or by the band (r.w - r.z), never by the panel, or a
  lowered wave stands it off the scale; and keep a "response" at
  sensitivity 1 and threshold 0. A glow over the top is fine as long as it
  is under half the top's own brightness: check_grid reads the top where
  the light falls to half (Alpine's aurora, its curtain brightest just over
  its hem, had to stand its hem 2 dB under the level).
- A background that is the place the graph stands in - a dark studio glass,
  a horizon, a field of soft light that follows the bass - makes a graph a
  scene. Keep it at least five times dimmer than the bars, and let it run on
  past the panel like any scene's. It answers the music as a whole - uBands,
  uLevel, the beat, which check_grid holds still - never the spectrum: a
  light that follows one frequency is read as the graph lit in the wrong
  place, and one that follows the spectrum's average over a
  range lights with every level check_grid plays, and where it stands over
  the graph it is read as the graph standing high.
- Anything soft laid along the width from the spectrum - a fog, a haze, a
  glow on the floor - reads it at steps a quarter of an octave apart or
  closer, each read wide (specSmooth over the step). A fog read at twenty
  steps half an octave apart put a tone up to 0.28 octave off its line.
- By day (Daylight 100) the graph sits in a light window: dark, saturated
  bars and lines on a light, airy floor read best, and the glow becomes a
  soft shadow of the same hue. Make both, and dusk between them.

## What it costs

One pixel draws one bar or one stretch of line: work out which from u and
read the spectrum there, never loop over all the bars. The bars above are
two bar sets of six reads each; the smoothed line is twenty texelFetch
reads. Both stay well under a millisecond a frame. A loop over every bar,
each reading the spectrum, is the first thing that makes a graph slow.
