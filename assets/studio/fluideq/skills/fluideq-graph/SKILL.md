---
name: fluideq-graph
description: Bars, a line, a filled curve, a glowing ridge, held peaks - a graph scene in scene.frag on FluidEQ's real frequencies, standing on the EQ grid and sharp at every size. Load before you build or change one, whenever the member says graph, spectrum, analyser, bars, EQ, curve, peaks or frequencies, and whenever an idea gives no direction. A graph as a 3D world is fluideq-graph-3d.
---

# A graph scene that is worth showing

What follows is how a graph scene stands on the grid and stays sharp: the
axis, the readings, the heights, the cost. It is not a look. What the
spectrum is made of - a string, a curtain of light, lamps behind glass, a
liquid, smoke, a machine - and the world it stands in come from the scene's
own concept, chosen fresh each time (fluideq-colours for its colours). The
bars and the line below are the two shapes whose arithmetic every graph
shares; a scene may be either, or something else that reads the same axis.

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
    const float LOG2_100 = 6.643856;  // log2(100): octaves from 10 Hz to 1 kHz

    // Where along the band this pixel is: 0 at 20 Hz (r.x), 1 at 20 kHz (r.y).
    float uAt(float x, vec4 r) { return (x - r.x) / (r.y - r.x); }

    // The same place on uSpectrumFull's own axis, 0 at 10 Hz and 1/12 an
    // octave: u = log2(hz / 10.0) / 12.0 (20 Hz is an octave over 10 Hz).
    float fullAt(float x, vec4 r) { return (1.0 + uAt(x, r) * OCTAVES) / 12.0; }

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

## The panel is wider than the band, and so is the music

uSpectrum holds only 20 Hz to 20 kHz (r.x to r.y). The graph draws wider:
its View menu runs 10 Hz to 20 kHz by default - an octave of plot under
20 Hz - and 10 Hz to 30 kHz at its widest. uSpectrumFull carries the music
across all of it: 10 Hz at u = 0 to 40.96 kHz at u = 1, twelve octaves,
64 readings to an octave, on uSpectrum's own scale (0 at -40 dB, 1 at the
peak, the slope applied). Read the whole width from it, the band too, so
the line has no seam at r.x or r.y.

- uSpectrumFullData.x and .y are where the measured readings start and stop.
  Both textures share them. Below 20 kHz everything a listener plays is
  measured; above it the
  measurement stops at Nyquist - 22.05 kHz on a 44.1 kHz output, 24 kHz on
  a 48 kHz one, 30 kHz (the graph's top) only from 96 kHz - and past .y it
  reads 0: nothing, never silence made up. A FluidEQ fed only 20 Hz to
  20 kHz says so in .x and .y the same way.
- Draw the whole panel. Past r.x the line and the bars carry the real
  10-20 Hz music; past .y the music rests on its floor (the line on r.z, a
  bar a sliver) while the fill's floor, the reflection and the scenery run
  on to the panel's side. Never hold the last reading on past .y, and never
  carry uSpectrum's edge value on past r.x or r.y: check_grid plays tones at
  14 Hz and 22 kHz that only uSpectrumFull carries, and a carried-on edge
  lights nothing for them.
- Never stop at 20 Hz or 20 kHz: no test of u < 0.0 or u > 1.0 that returns
  the background, no discard, no fade to nothing at the band's ends. A scene
  that ends at r.x ends in the middle of the listener's graph, and check_grid
  fails it (STOPS AT 20 Hz).
- Out there the bars keep their rhythm: the third-octave centres go on past
  the band (16, 12.5, 10 Hz under it; 25, 31.5 kHz over it).

## Reading the spectrum well

uSpectrumFull holds 768 readings, 64 to an octave, each at the centre of its
texel: reading i is the frequency at u = (i + 0.5) / 768, made from the
graph's own analyser, a reading every twelfth of an octave. texture() joins
them with straight lines. On a small panel that is fine; on a full-screen
graph 3600 pixels wide one octave is about 330 pixels, and every joint shows
as a corner. Read it as a curve:

    // The whole spectrum at u (fullAt) as a smooth curve through the four
    // readings round it (Catmull-Rom), never under the first measured one.
    // Use it wherever the reading is drawn as a line or a top.
    float specCurve(float u) {
      float x = max(u, uSpectrumFullData.x) * 768.0 - 0.5;
      int i = clamp(int(floor(x)), 0, 767);
      float t = clamp(x - float(i), 0.0, 1.0);
      float a = texelFetch(uSpectrumFull, ivec2(max(i - 1, 0), 0), 0).r;
      float b = texelFetch(uSpectrumFull, ivec2(i, 0), 0).r;
      float c = texelFetch(uSpectrumFull, ivec2(min(i + 1, 767), 0), 0).r;
      float d = texelFetch(uSpectrumFull, ivec2(min(i + 2, 767), 0), 0).r;
      return clamp(b + 0.5 * t * (c - a + t * (2.0 * a - 5.0 * b + 4.0 * c - d
        + t * (3.0 * (b - c) + d - a))), 0.0, 1.0);
    }

A raw analyser line is a comb of narrow spikes that reads as noise across a
room. A line that reads as music is smoothed over a fraction of an octave -
a sixth for a lively line, a third for a calm one - with five reads weighted
1, 4, 6, 4, 1:

    float specSmooth(float u, float octaves) {
      float w = 0.5 * octaves / 12.0;
      return 0.375 * specCurve(u)
        + 0.25 * (specCurve(u - w) + specCurve(u + w))
        + 0.0625 * (specCurve(u - 2.0 * w) + specCurve(u + 2.0 * w));
    }

- The graph's analyser slope (its View menu: 0, 1.5, 3, 4.5 or 6 dB an
  octave, about 1 kHz) tips what the scene hears too: at 4.5 the bass comes
  in about 19 dB lower at 50 Hz and the treble higher, and the whole
  spectrum comes down at once when the treble would pass the top. Never
  assume a flat spectrum, a loud bass or a quiet treble: no threshold or
  floor of your own that hides the quieter end, no gain or tilt that
  "corrects" it. check_grid plays its tones again with the slope on.
- uSpectrumFull is the music now; uSpectrumFullSlow the same, risen in
  180 ms and fallen in 420 (uSpectrumSlow is that for 20 Hz to 20 kHz
  alone). A line or a bar follows uSpectrumFull. Every area that changes
  brightness - a fill, a glow, a floor's reflection - follows
  uSpectrumFullSlow, or it flickers (RULES: nothing flashes).
- 0..1 of the reading spans 40 dB under the music's peak, and so does the
  dB scale FluidEQ draws beside the graph, between r.z and r.w: a reading v
  stands at mix(r.z, r.w, v), exactly (HEIGHTS, below). A record's treble
  lies 20 to 40 dB under its bass, and the scale says so - unless the slope
  tips it up: draw it as it comes. A tilt, a gain or a curve of the scene's own lifts the reading off
  its line on the scale, and check_grid's heights fail it.

- Colour belongs to the frequency or to the height on the scale, whichever
  the member picks (fluideq-colours has the control), and never to the
  panel: from its u the bass keeps its colour on every panel and span, and
  from t it keeps it at every wave height. Brightness may follow the level.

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
      float octave = fullAt(uv.x, r) * 12.0 - LOG2_100;   // octaves from 1 kHz
      float j = floor(octave * perOctave + 0.5);          // this pixel's bar
      float centre = (LOG2_100 + j / perOctave) / 12.0;   // its frequency, as u
      float halfWide = 0.5 / (perOctave * 12.0);          // half its width, in u
      // Every bar on its own music, 10 Hz to the top; past what was measured
      // the reads are 0 and the bar rests on the floor.
      float level = max(specCurve(centre),
        max(specCurve(centre - 0.6 * halfWide),
            specCurve(centre + 0.6 * halfWide)));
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
read from uSpectrumFullSlow), and it rides on the bar as it rises and floats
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
- What surrounds the line belongs to the concept, not to a kit. A fill
  under it, a dimmer trail of the slow spectrum behind it, a reflection
  under the floor are each one possible choice, and a scene that brings all
  three every time looks like every other scene. Whatever you choose, an
  area under or round the line follows uSpectrumSlow so it breathes rather
  than blinks, and stays well under the line's own brightness.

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
- A background that is the world the graph's concept lives in makes a
  graph a scene - whatever that world is for this idea, never a horizon
  and a sky by habit. Keep it at least five times dimmer than the bars, and
  let it run on past the panel like any scene's. It answers the music as a whole - uBands,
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
two bar sets of twelve reads each; the smoothed line is twenty texelFetch
reads. Both stay well under a millisecond a frame. A loop over every bar,
each reading the spectrum, is the first thing that makes a graph slow.
