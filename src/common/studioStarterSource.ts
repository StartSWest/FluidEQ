/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import textDigest from './textDigest';

/**
 * The scene "New project" writes to scene.frag (its pack.json is
 * `main/memberScenes/starterScene.ts`). Here rather than beside the manifest
 * because the Studio reads it too: while a project's scene is still this
 * text, it knows where the orb, the bars and the floor are, and labels them
 * on the stage (`StudioStarterLabels`).
 *
 * Short, and written as a lesson (Ivan, 2026-10-21: "lets load some pritty
 * basic project that moves with the music"): four numbered parts, each
 * answering one thing in the music, with a TRY line giving a first change
 * worth making. The hanami night that started every project before it was a
 * finished piece of 780 lines; it is the lighting page's demo now
 * (`main/lighting/lanternNightSource.ts`).
 *
 * A graph scene (`"graph": true` in its pack.json), because graph scenes are
 * what the Studio's AI is FluidEQ's expert in (Ivan, 2026-12-06): its
 * spectrum stands on the EQ graph's grid, each bar over its own frequency
 * on every panel and span, and it passes the grid check Publish holds
 * every graph scene to. So only part 3 reads the
 * spectrum: the sky and the orb listen to uBands, which the grid check holds
 * still, and a grid tone lights its own bar and nothing else. The spectrum
 * was a ring round the orb until then, which no graph could lay its
 * frequencies on.
 *
 * It is a template literal: no backtick, backslash or dollar-brace may
 * appear in it, and nothing outside plain ASCII, as in every member scene.
 * Its image's size and places (ART_SIZE, ORB_PICTURE, SWALLOW_SHEET) are the
 * starter's `pack.json` (`starterScene.ts`); change them together.
 * Its first line is how the AI prompt tells the starter from a member's own
 * scene (`aiPrompt.ts`): keep it.
 */
const STUDIO_STARTER_SOURCE = `// My first FluidEQ scene. Ask your AI to change anything in it.
//
// Pulse: a glowing orb rising over a dark floor, the music's spectrum
// standing on the horizon in front of it, and sparks rising in the air. It
// is short on purpose and written as a lesson: four numbered parts, each
// listening to one thing in the music. Read one, change one number, save,
// and watch the stage. The lines marked TRY are changes worth making first.
//
//   1. SKY      listens to the mids: it warms as voices and guitars fill in.
//   2. ORB      listens to the bass: it swells and its light reaches further.
//   3. SPECTRUM stands on the EQ graph: a bar for every part of the music,
//               each over its own frequency on the graph's grid, the
//               deepest bass on the left, and as tall as its dB scale
//               says. A drop makes the bars flare and turns their colours.
//   4. FLOOR    listens to the beat: a ripple runs out on every beat.
//   And the SPARKS in the air twinkle with the treble.
//
// Two more parts come from a picture instead of from code:
//   5. PICTURE  the orb's face is a picture: a moon until you choose a photo
//               of your own for it in the Studio's Pictures tab.
//   6. SWALLOW  an animation: eight drawings of one wing beat, shown in turn
//               as it flies over. The Studio's Animations tab plays it alone.
//
// The Studio's Labels button shows all of this live, over the stage.
//
// What the music gives every scene, each 0..1 unless it says otherwise:
//   uLevel         how loud it is now
//   uBands         x the bass, y the mids, z the treble
//   uSpectrumFull  the whole spectrum as a texture, from 10 Hz at x = 0 to
//                  40.96 kHz at x = 1, an octave every twelfth: the music
//                  wherever the graph can show it, 0 where nothing was
//                  measured (above the output's top note, its Nyquist)
//   uSpectrumFullSlow  the same, eased, for light that must never flicker
//   uSpectrumFullData  x and y: where the measured part starts and stops
//   uSpectrumRect  where the EQ graph puts its 20 Hz to 20 kHz on the
//                  panel: x is where 20 Hz stands and y where 20 kHz does,
//                  z the dB scale's floor and w its top (see 3)
//   uRhythm        x the beat: 0 on a beat, rising to 1 by the next one
//   uDrums         x kick, y snare, z hats: 1 at a hit, then falling away
//   uSong          z a drop landing (1, then falling); w how many so far
//   uTime          seconds, wrapping every hour
//   uArtwork       artwork.webp, the scene's pictures (see 5 and 6)
//
// The dials are in pack.json ("params"); each is uParam_ and its id here.
// The first, Daylight, is the time of day FluidEQ sets from the window's
// Brightness: 0 is night and 100 is day, and the whole scene follows it.
//
// uv runs 0..1 across the panel, origin bottom-left. Return the colour with
// alpha 1.0.

const float TAU = 6.2831853;
const float OCTAVES = 9.965784; // from 20 Hz to 20 kHz
const float BAR_PX = 44.0;      // the widest a bar grows before it splits
const int SPARK_LAYERS = 3;     // near, middle and far sparks

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

// An angle that turns a whole number of times an hour. uTime wraps every
// hour, so anything it moves has to be back where it started by then.
float cycle(float turnsPerHour) { return TAU * floor(turnsPerHour) * uTime / 3600.0; }

// ---- What the music is doing ------------------------------------------------

// u runs 0 at 20 Hz to 1 at 20 kHz, as uSpectrumRect places it; on the whole
// spectrum's own scale 20 Hz is a twelfth of the way along (an octave over
// 10 Hz). Never under the first measured reading.
float fullU(float u) { return max((1.0 + u * OCTAVES) / 12.0, uSpectrumFullData.x); }
float slowAt(float u) { return texture(uSpectrumFullSlow, vec2(fullU(u), 0.5)).r; }
float fastAt(float u) { return texture(uSpectrumFull, vec2(fullU(u), 0.5)).r; }

float gBass;    // the orb
float gMids;    // the sky
float gTreble;  // the sparks
float gPlaying; // 0 in silence, 1 with music playing
float gDay;     // 0 at night, 1 by day

// uBands reads about 0.55 while a part of the music plays as it has been
// playing, 1 when it is 10 dB louder than that, and 0 when it is not there.
// None of these read the spectrum: the spectrum is part 3's alone, so on the
// graph a bass note lights its own bar and nothing else.
void listen() {
  gBass = smoothstep(0.3, 0.95, uBands.x);
  gMids = smoothstep(0.3, 0.9, uBands.y);
  gTreble = smoothstep(0.35, 0.9, uBands.z);
  gPlaying = smoothstep(0.01, 0.08, uLevel);
  gDay = smoothstep(0.0, 1.0, clamp(uParam_daylight / 100.0, 0.0, 1.0));
}

// ---- Where everything is ----------------------------------------------------
// Lengths are in panel heights and x runs 0..aspect, so circles stay round
// on any panel shape.

float gAspect;
float gPx;       // one pixel
float gHorizon;  // where the floor meets the sky
vec2 gCentre;    // the orb's middle
float gRadius;   // the orb at rest

void place() {
  gAspect = uResolution.x / max(1.0, uResolution.y);
  gPx = 1.0 / max(1.0, uResolution.y);
  // The floor of the graph's dB scale: the bars stand on it (see 3).
  // pack.json's "spectrumRange" puts it near 0.26 of the panel.
  gHorizon = clamp(uSpectrumRect.z, 0.06, 0.8);
  gCentre = vec2(gAspect * 0.5, 0.6);
  // A tall, narrow panel gets a smaller orb, so it still fits.
  gRadius = min(0.11, gAspect * 0.14);
}

// ---- 1. SKY: listens to the mids --------------------------------------------
// gMids is near 0 in a quiet passage and near 1 when the song is full.

// Night is black: these are the whole sky at Daylight 0 in silence. Keep them
// near zero, or the night turns into a purple wash.
const vec3 NIGHT_HIGH = vec3(0.0, 0.004, 0.016);
const vec3 NIGHT_LOW = vec3(0.02, 0.012, 0.045);
const vec3 DUSK = vec3(0.45, 0.12, 0.32);
// TRY: change DUSK to vec3(0.05, 0.38, 0.3) for a green aurora.

vec3 sky(vec2 p) {
  float h = clamp((p.y - gHorizon) / (1.0 - gHorizon), 0.0, 1.0);
  vec3 c = mix(NIGHT_LOW, NIGHT_HIGH, smoothstep(0.0, 0.8, h));
  // The mids pour warm colour up from the horizon: next to none in silence,
  // so the music is what lights the night.
  c += DUSK * (0.02 + 0.73 * gMids) * exp(-h * 2.4);
  vec3 day = mix(vec3(0.82, 0.87, 0.94), vec3(0.34, 0.55, 0.86), smoothstep(0.0, 0.9, h));
  day += vec3(0.22, 0.1, 0.04) * gMids * exp(-h * 2.6);
  return mix(c, day, gDay);
}

// ---- The scene's pictures ---------------------------------------------------
// artwork.webp holds every picture the scene draws, each in its own place,
// in pixels from the image's top-left, as pack.json lists them ("pictures"
// for the ones you can change, "artworkRegions" for the scene's own art).

const vec2 ART_SIZE = vec2(512.0, 776.0);

// A spot in one place: q runs 0..1 across it, origin bottom-left.
vec2 inArt(vec4 place, vec2 q) {
  return (vec2(place.x, ART_SIZE.y - place.y - place.w) + q * place.zw) / ART_SIZE;
}

// ---- 2. ORB: listens to the bass --------------------------------------------
// gBass jumps with every kick and bass note, eased so the orb breathes
// instead of flickering. uParam_glow is the Glow dial.
// TRY: change 0.25 to 0.5 in orbRadius, and every kick hits twice as hard.

float orbRadius() { return gRadius * (1.0 + 0.25 * gBass + 0.012 * sin(cycle(1200.0))); }

vec3 orbTint() { return mix(vec3(1.0, 0.38, 0.62), vec3(1.0, 0.72, 0.42), gDay); }

// The light the orb throws around itself, added to whatever is behind.
vec3 orbLight(vec2 p) {
  float d = max(length(p - gCentre) - orbRadius(), 0.0);
  float reach = gRadius * (0.5 + 2.2 * uParam_glow) * (1.0 + 0.8 * gBass);
  float strength = (0.12 + 0.5 * gBass) * (0.35 + 0.9 * uParam_glow);
  return orbTint() * strength * exp(-d / reach) * (1.0 - 0.5 * gDay);
}

// ---- 5. PICTURE: the orb's face ---------------------------------------------
// The place called "orb" in pack.json's pictures: a moon until you choose a
// photo for it in the Studio's Pictures tab - your pet, a face, a place.
// FluidEQ crops your photo to fill the place; the orb lights it like a pearl
// and tints it with its own colour.
// TRY: change 0.25 in orbFace to 0.0 to see the picture untinted.

const vec4 ORB_PICTURE = vec4(0.0, 0.0, 512.0, 512.0);

// q runs -1..1 across the orb, and the photo fills the circle.
vec3 orbFace(vec2 q, float lit) {
  vec2 inside = q / max(1.0, length(q));
  vec3 photo = texture(uArtwork, inArt(ORB_PICTURE, inside * 0.5 + 0.5)).rgb;
  // Tinted at night; by day only a little, or a pale photo turns brown.
  vec3 tinted = photo * mix(vec3(1.0), orbTint(), 0.25 * (1.0 - 0.6 * gDay));
  return tinted * (0.75 + 0.55 * lit) + vec3(1.0, 0.96, 0.9) * pow(lit, 14.0) * 0.4;
}

vec3 orb(vec3 c, vec2 p) {
  float r = orbRadius();
  vec2 q = (p - gCentre) / r;
  float d = length(q);
  if (d > 1.05) {
    return c;
  }
  // Lit from the upper left, so it reads as a pearl and not a flat disc.
  vec3 normal = vec3(q, sqrt(max(0.0, 1.0 - d * d)));
  float lit = clamp(dot(normal, normalize(vec3(-0.45, 0.55, 0.8))), 0.0, 1.0);
  vec3 face = orbFace(q, lit);
  // Its edge glows in the orb's colour, so it is still the orb; paler by
  // day, when the gold made the picture look bronze.
  vec3 rim = mix(orbTint(), vec3(1.0, 0.95, 0.88), 0.55 * gDay);
  face = mix(face, rim, 0.6 * (1.0 - 0.35 * gDay) * pow(min(d, 1.0), 5.0));
  face *= 0.85 + 0.3 * gBass;
  return mix(c, face, smoothstep(1.0, 1.0 - 1.5 * gPx / r, d));
}

// ---- 3. SPECTRUM: stands on the EQ graph ------------------------------------
// A bar for every third of an octave, standing on the horizon. Each one is
// placed by uSpectrumRect, never by the panel: on the EQ graph a bar stands
// over its own frequency on the grid, on every panel and at every span of
// the View menu, and its top on the graph's dB scale - a reading of the
// spectrum goes straight between the scale's floor (uSpectrumRect.z, 40 dB
// under the music's peak) and its top (.w), with nothing of the scene's own
// lifting it, so a bar at -15 dB stands on the scale's -15 dB line.
// The graph runs past 20 Hz and 20 kHz - from 10 Hz on its usual span, to
// 30 kHz at its widest - so the row carries on to the panel's sides, each
// bar out there on the music measured at its own frequency, and resting as a
// sliver above what the output can carry (uSpectrumFullData.y). On a wide
// panel a bar that would grow wider than BAR_PX pixels splits in two, so
// full screen shows finer detail, never fat slabs. "graph": true in
// pack.json promises all of this, and the
// Studio's grid check measures it. uParam_bars is the Bar width dial. When a
// drop lands (uSong.z) the bars flare, and each drop turns their colours
// (uSong.w counts them).
// TRY: change 0.12 in barLayer to 0.3, and the bars close up into a wall.

// Where a frequency stands across the panel, in the units of p.x, for u
// from 0 at 20 Hz to 1 at 20 kHz; and the frequency under a point.
float xAt(float u) { return gAspect * mix(uSpectrumRect.x, uSpectrumRect.y, u); }
float uAt(float x) { return (x / gAspect - uSpectrumRect.x) / max(uSpectrumRect.y - uSpectrumRect.x, 0.0001); }

vec3 barColour(float f) {
  // Pink in the bass, gold in the middle, ice blue in the treble. Folded,
  // so turning the colours slides them along the bars without a jump.
  float t = 1.0 - abs(2.0 * fract(f * 0.5 + 0.25 * uSong.w) - 1.0);
  vec3 pink = vec3(1.0, 0.3, 0.58);
  vec3 gold = vec3(1.0, 0.72, 0.3);
  vec3 cyan = vec3(0.32, 0.86, 1.0);
  return t < 0.5 ? mix(pink, gold, t * 2.0) : mix(gold, cyan, t * 2.0 - 1.0);
}

// One set of bars, perOctave to an octave: rgb is what it lays over the
// picture, a how much of the pixel a bar covers.
vec4 barLayer(vec2 p, float perOctave) {
  float slots = OCTAVES * perOctave;
  // Shifted so a bar's middle stands exactly on 1 kHz, and so on 500 Hz,
  // 2 kHz and every octave from there: 1 kHz is 20 Hz doubled 5.64 times.
  float shift = fract(perOctave * 5.643856);
  float slot = floor(uAt(p.x) * slots - shift + 0.5);
  float centre = (slot + shift) / slots;
  // Every bar on its own frequency's music, past 20 Hz and 20 kHz too.
  float read = centre;
  // The loudest of three readings across the bar, so a note between two
  // readings still lifts it.
  float side = 0.3 / slots;
  float level = max(slowAt(read), max(slowAt(read - side), slowAt(read + side)));
  // The cap rides the quick spectrum: it jumps with every hit, and the bar
  // follows it eased.
  float peak = max(level, fastAt(read));
  // Up the band from the scale's floor; the listener's wave sliders can hang
  // it from the top, which turns "up" round.
  vec4 r = uSpectrumRect;
  float up = r.w >= r.z ? 1.0 : -1.0;
  float dy = (p.y - r.z) * up;
  float top = max(abs(r.w - r.z) * level, 0.006);
  float capAt = max(abs(r.w - r.z) * peak, 0.006);
  float width = (0.12 + 0.31 * uParam_bars) * (xAt(1.0) - xAt(0.0)) / slots;
  float dx = abs(p.x - xAt(centre)) - width;
  float body = max(dx, max(-dy, dy - top));
  // The cap is three pixels, its top on the quick reading's line: in
  // pixels and under the line, so it stands on the scale at every height of
  // the wave. A cap sized in panel heights over the line read 2 dB high
  // with the wave lowered to half.
  float capHalf = 1.5 * gPx;
  float cap = max(dx, abs(dy - capAt + capHalf) - capHalf);
  float edge = min(body, cap);
  float cover = smoothstep(gPx, -gPx, edge);
  vec3 tint = barColour(centre);
  // By day a quiet bar stays bright: dimmed, it went brown against the sky.
  // A drop flares them, never lifts them: a bar's top is its level's line.
  vec3 colour = tint * mix(0.55 + 0.75 * level, 0.85 + 0.25 * level, gDay) * (1.0 + 0.5 * uSong.z);
  // The cap whiter than its bar, so it reads as a cap resting on the top.
  colour = mix(colour, mix(tint, vec3(1.0), 0.55), smoothstep(gPx, -gPx, cap) * (1.0 - 0.4 * gDay));
  // A soft glow round each bar, brighter as it grows.
  vec3 glow = tint * exp(-max(edge, 0.0) / 0.01) * 0.22 * peak * (1.0 - 0.6 * gDay);
  return vec4(colour * cover + glow * (1.0 - cover), cover);
}

vec3 bars(vec3 c, vec2 p) {
  vec4 r = uSpectrumRect;
  if (p.y < min(r.z, r.w) - 0.03 || p.y > max(r.z, r.w) + 0.03) {
    return c;
  }
  // Three bars an octave on a small panel; six, twelve, then twenty-four as
  // the panel grows, each set fading in as the one before it grows too wide.
  float octavePx = uResolution.x * (uSpectrumRect.y - uSpectrumRect.x) / OCTAVES;
  float steps = clamp(log2(octavePx / (3.0 * BAR_PX)), 0.0, 3.0);
  float split = floor(steps);
  float fade = split < 3.0 ? smoothstep(0.7, 1.0, steps - split) : 0.0;
  vec4 bar = barLayer(p, 3.0 * exp2(split));
  if (fade > 0.0) {
    bar = mix(bar, barLayer(p, 6.0 * exp2(split)), fade);
  }
  return c * (1.0 - bar.a) + bar.rgb;
}

// ---- 4. FLOOR: listens to the beat ------------------------------------------
// uRhythm.x rises from 0 on a beat to 1 by the next, so a ring drawn that far
// out leaves the orb's foot on every beat. Each ring lives two beats, so the
// last beat's ring is still out there, further and fainter. uRhythm.w is how
// sure the beat is. uParam_ripples is the Ripples dial.
// TRY: use uRhythm.y (the bar) for uRhythm.x, and one wave goes out a bar.

// phase is a ring's age, 0 when it leaves the foot and 1 when it is gone.
float ripple(vec2 p, float phase) {
  vec2 foot = vec2(gCentre.x, gHorizon - 0.05);
  // Squashed, so the rings lie flat on the floor.
  float d = length((p - foot) * vec2(1.0, 4.5));
  float radius = phase * gAspect * 0.55;
  float width = gPx * 1.5 + 0.004 * phase;
  return exp(-abs(d - radius) / width) * (1.0 - phase);
}

vec3 floorColour(vec2 p) {
  float depth = clamp((gHorizon - p.y) / gHorizon, 0.0, 1.0);
  vec3 c = mix(vec3(0.014, 0.012, 0.03), vec3(0.003, 0.003, 0.008), depth);
  c = mix(c, mix(vec3(0.55, 0.6, 0.68), vec3(0.4, 0.45, 0.52), depth), gDay);
  // The orb, the bars and the orb's light, mirrored in the polished floor
  // and fading with distance from the horizon. A bar's reflection stands
  // under the bar, on the same frequency.
  vec2 mirrored = vec2(p.x, 2.0 * gHorizon - p.y);
  float shine = (1.0 - depth) * (1.0 - depth);
  c += orbLight(mirrored) * 0.45 * (1.0 - depth);
  c += orb(vec3(0.0), mirrored) * 0.22 * shine;
  c += bars(vec3(0.0), mirrored) * 0.3 * shine;
  c += DUSK * gMids * 0.12 * (1.0 - depth) * (1.0 - gDay);
  float sure = 0.35 + 0.65 * uRhythm.w;
  float waves = ripple(p, 0.5 * uRhythm.x) + ripple(p, 0.5 + 0.5 * uRhythm.x);
  float strength = uParam_ripples * sure * gPlaying * (0.7 + 0.6 * uDrums.x);
  c += mix(vec3(0.55, 0.65, 1.0), vec3(0.2, 0.3, 0.55), gDay) * waves * strength;
  // A thin line of light where the floor meets the sky.
  return c + orbTint() * exp(-(gHorizon - p.y) / 0.004) * 0.25 * (1.0 - 0.5 * gDay);
}

// ---- The sparks: listen to the treble ---------------------------------------
// Three layers of sparks drifting up, each a little smaller and further back.
// gTreble makes them twinkle. uParam_sparks is the Sparks dial: how many.

vec3 sparks(vec3 c, vec2 p) {
  float above = smoothstep(gHorizon, gHorizon + 0.1, p.y);
  if (above <= 0.0) {
    return c;
  }
  for (int layer = 0; layer < SPARK_LAYERS; layer++) {
    float fl = float(layer);
    float cell = 0.075 + 0.045 * fl;
    // Each layer rises a whole number of cells an hour: seamless at the wrap.
    vec2 g = p / cell - vec2(0.0, (300.0 + 180.0 * fl) * uTime / 3600.0);
    vec2 base = floor(g);
    float seed = hash(base + fl * 17.0);
    if (seed > uParam_sparks * 0.55) {
      continue;
    }
    vec2 at = base + 0.2 + 0.6 * vec2(hash(base + 3.1), hash(base + 7.7));
    at.x += 0.12 * sin(cycle(900.0 + 300.0 * floor(seed * 3.0)) + seed * TAU);
    float d = length(g - at) * cell;
    float size = gPx * (1.6 - 0.4 * fl) + 0.001;
    float twinkle = 0.3 + 0.7 * gTreble * (0.5 + 0.5 * sin(cycle(2400.0 + 1200.0 * floor(seed * 4.0)) + seed * 20.0));
    float light = smoothstep(size * 1.8, size * 0.4, d) + 0.35 * exp(-d / (size * 3.0));
    c += vec3(1.0, 0.86, 0.95) * light * twinkle * (0.85 - 0.2 * fl) * above * (1.0 - 0.65 * gDay);
  }
  return c;
}

// ---- 6. SWALLOW: an animation -----------------------------------------------
// One picture holds eight drawings of a single wing beat, four to a row: the
// place called "swallow" in pack.json's artworkRegions. Showing them in turn,
// ten a second, is the whole animation; the code only carries the bird
// across the sky. animations/swallow-flight.json is the same eight drawings
// for the Studio's Animations tab, where the swallow plays on its own.
// TRY: change 10.0 to 20.0 in swallow, and it beats its wings twice as fast.

const vec4 SWALLOW_SHEET = vec4(0.0, 520.0, 424.0, 256.0);
const float SWALLOW_FRAMES = 8.0;
const float SWALLOW_COLUMNS = 4.0;

vec3 swallow(vec3 c, vec2 p) {
  // Across the sky every 15 seconds: 240 crossings an hour, so it is back
  // where it started when uTime wraps.
  float t = fract(240.0 * uTime / 3600.0);
  // Which drawing: ten a second, round the eight. 36000 an hour is a whole
  // number of wing beats, so the wrap never skips one.
  float frame = mod(floor(uTime * 10.0), SWALLOW_FRAMES);
  vec2 cellSize = SWALLOW_SHEET.zw / vec2(SWALLOW_COLUMNS, SWALLOW_FRAMES / SWALLOW_COLUMNS);
  // A tenth of the panel's height and a little more, in the drawing's shape.
  vec2 size = vec2(0.12 * cellSize.x / cellSize.y, 0.12);
  // The body lifts a little on each downstroke.
  float lift = 0.006 * sin(TAU * frame / SWALLOW_FRAMES);
  vec2 at = vec2(mix(-size.x, gAspect + size.x, t), 0.84 + 0.035 * sin(TAU * 2.0 * t) + lift);
  vec2 q = (p - at) / size + 0.5;
  if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) {
    return c;
  }
  vec2 cell = vec2(mod(frame, SWALLOW_COLUMNS), floor(frame / SWALLOW_COLUMNS));
  // The drawing's own place: the first row is the top one.
  vec4 place = vec4(SWALLOW_SHEET.xy + cell * cellSize, cellSize);
  vec4 bird = texture(uArtwork, inArt(place, clamp(q, 0.01, 0.99)));
  // Moonlit by night, and caught by the orb's light as it passes.
  vec3 light = mix(vec3(0.78, 0.8, 0.95), vec3(1.0), gDay) + 2.0 * orbLight(at);
  // The picture's colour is already multiplied by its own alpha.
  return c * (1.0 - bird.a) + bird.rgb * light;
}

vec4 sceneColour(vec2 uv) {
  listen();
  place();
  vec2 p = vec2(uv.x * gAspect, uv.y);
  vec3 c = p.y >= gHorizon ? sky(p) : floorColour(p);
  c = sparks(c, p);
  // Far away, so the orb and the bars pass in front of it.
  c = swallow(c, p);
  c += orbLight(p) * step(gHorizon, p.y);
  c = orb(c, p);
  // In front of the orb, as a skyline stands in front of the moon.
  c = bars(c, p);
  // A gentle vignette, a soft shoulder for the brightest light, and a little
  // grain so the dark sky never bands.
  vec2 v = (uv - 0.5) * vec2(0.9, 1.1);
  c *= 1.0 - 0.3 * dot(v, v);
  vec3 over = max(c - 0.8, 0.0);
  c = min(c, 0.8) + 0.2 * (1.0 - exp(-over / 0.2));
  c += (hash(uv * uResolution) - 0.5) / 255.0;
  return vec4(clamp(c, 0.0, 1.0), 1.0);
}
`;

/**
 * Every earlier starter's text, by `textDigest`: a project made before the
 * starter changed still holds the old text untouched, and is still a starter
 * nobody has asked an AI about - its orb, its spectrum and floor are where
 * the labels say, and its guide must not tick "Ask your AI". A digest, not a
 * copy: the text is 12 to 19 KB each time. Whenever the text above changes,
 * add the digest of the text it replaces (`studioStarterSource.test.ts`
 * holds the earlier texts to these lists from copies of them).
 *
 * The first three drew the spectrum as a ring round the orb, so their labels
 * name the ring; the ones after drew bars on the graph, as this one does.
 */
const RING_STARTER_DIGESTS: readonly string[] = [
  // 2026-10-24 to 2026-11-09: Pulse before its picture and its swallow.
  '9g5.1vfw0ju',
  // 2026-11-09 to 2026-11-11: before its night was made black.
  'csi.11zar6g',
  // 2026-11-11 to 2026-12-06: its spectrum a ring round the orb.
  'cy7.5bkubl',
];

const BAR_STARTER_DIGESTS: readonly string[] = [
  // 2026-12-06 to 2026-12-09: its bars stopping at 20 Hz, their heights its
  // own rather than the graph's dB scale.
  'f0q.1k09dkb',
  // 2026-12-09: its bars past 20 Hz and 20 kHz on the edge's reading
  // carried on, before the whole spectrum reached scenes.
  'fwi.ow20pc',
];

/** Whether a scene's text is FluidEQ's starter, this one or an earlier one. */
export const isStarterSource = (text: string): boolean => {
  if (text === STUDIO_STARTER_SOURCE) {
    return true;
  }
  const digest = textDigest(text);
  return (
    RING_STARTER_DIGESTS.includes(digest) ||
    BAR_STARTER_DIGESTS.includes(digest)
  );
};

/**
 * Whether a scene's text is an earlier starter, untouched, from the ones
 * that drew the spectrum as a ring round the orb: its labels name the ring.
 */
export const isRingStarterSource = (text: string): boolean =>
  text !== STUDIO_STARTER_SOURCE &&
  RING_STARTER_DIGESTS.includes(textDigest(text));

export default STUDIO_STARTER_SOURCE;
