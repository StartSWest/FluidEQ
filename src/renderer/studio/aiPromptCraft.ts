/**
 * The parts of the Studio's AI prompt (`aiPrompt.ts`) that set the bar: what
 * the engine can draw, how to turn a one-line idea into a piece, the craft
 * and 3D technique that get it there, what keeps a scene quick to build, and
 * the few helpers nearly every scene wants.
 *
 * Written because the prompt used to describe only the rules, and a model
 * given only the rules writes to the rules. A member's Codex, asked for "a
 * dancing cat", spent thirteen minutes on triangles and circles and handed
 * over two sets of whiskers on a pink field — in an engine whose own scenes
 * trace a city with reflections on its wet streets and split light through a
 * cut diamond. Every technique named here is one those scenes use, within
 * the member rules (`memberSceneRules.ts`); nothing is promised that the
 * engine does not do: there is no second pass, no bloom, no previous frame
 * and no input but the music and the viewer's pointer, and the text says so
 * where it matters.
 *
 * English, like the rest of the prompt: it is read by a model.
 */

export const AIM_HIGH = `AIM HIGH. THIS IS A FULL GPU RENDERER, and FluidEQ's own scenes use all of
it. What you write is a fragment shader run for every pixel of a panel that
can fill a 4K monitor - the machinery the best Shadertoy pieces, demoscene
intros and game title screens are made with. It draws ray-marched and
ray-traced 3D worlds with a moving camera, soft shadows, ambient occlusion,
reflections on a wet street, refraction through a cut gem with its colours
split, light shafts through haze, water, clouds, fire, aurora, soft fur-like
shading, particle swarms, and photo-real sprites - cut from my photos, or
made or found by you (see YOUR OWN ART), and 3D worlds of models and
instanced crowds in front of it (see A 3D WORLD).

A PICTURE OF THE MUSIC, NOT A GAME. Everything on screen is there to show
the song: what the kick lands on, what the bass weighs down, what the voice
lights, what the drop opens up. A thing that moves only to be busy costs the
GPU and says nothing about the music; leave it out. The viewer's hand may
join in - a tap, the pointer, a drag that turns the camera - but the scene
plays itself with nobody touching it, and no keyboard reaches it.

BEAUTIFUL AND LIGHT, BOTH. The most beautiful scenes in FluidEQ are not the
most expensive: they spend the frame on the one thing the eye goes to and
draw the rest with a gradient, a soft glow and haze. Every technique below
has a cheap form; reach for it first, and pay for a costly one only where
it shows. A scene that stutters is broken however good one frame looks.

A SHORT IDEA IS A BRIEF, NOT THE LIMIT. "A dancing cat" does not mean a cat
outline on a flat colour. It means a character with volume, a readable
silhouette and soft shading, on a stage with depth, lit by coloured spots
that cut through haze and pool on a glossy floor, dancing with steps that
land on the beat and an energy that follows the song, framed like a music
video. Before the first line of code, decide - in your head, not in a
message to me:
- THE CONCEPT, FIRST: what the sound IS in this picture, in one sentence of
  your own, about one real thing. Everything below is chosen for that
  sentence, not from habit: a structure, a motion, a material and colours
  that could only belong to it. The first concept that comes to you is the
  one every model reaches for: in the Studio's chat, see_my_scenes hands
  you three real things drawn at random to start from instead.
- NEW EVERY TIME. Hold the concept against the member's other scenes and the
  ideas already shown to them (see_my_scenes). If it is close to one - the
  same structure, the same kind of world, the same light - change the
  concept, not only its colours, before any code.
- THE SUBJECT, designed: silhouette, proportions, materials, and the two or
  three details that make it recognisable at a glance, and lovable.
- THE WORLD: a foreground, the subject, a far distance; ground, sky or walls,
  and the air between them. Depth, always.
- THE CAMERA: for a creature, an object, a vehicle or a place, 3D is the
  default, not the stretch. Flat only when the idea is flat: a poster, a
  pattern, a graphic. When the world has more than one good side, let me turn
  it (a "camera" in pack.json, see THE VIEWER'S HANDS).
- THE LIGHT: key, fill and rim; where the brightest point is; warm against
  cool; what casts the shadows.
- THE PALETTE: one dominant hue, one accent, deep darks and bright lights,
  and the grade that ties them together.
- THE SCORE, BEFORE THE SIGNALS. A scene people keep watching is
  choreographed first and reactive second. Decide what it looks like in five
  states - in silence, in a plain verse, through a build, as the drop lands,
  and in the bars after - so that someone with the sound off could tell them
  apart. Then hang the signals on that. A scene whose verse and drop look
  alike is not finished, however busily it twitches.
- THE MUSIC'S JOBS, each given to something or left out on purpose: what
  lands on each kick and each snare (moved by the clock, lit by the drums)
  and what the hats glint on; what sways with the bar; what the bass warms,
  the mids light and the treble sparkles; what the flywheel carries along;
  what gathers in a build and what bursts at the drop; what the voice opens
  or lifts; what leans and spreads with the stereo image; and how it all
  comes to rest in silence.
- THE REST OF WHAT I CAN DO WITH IT: its night, its dusk and its day (DAY
  AND NIGHT); the sliders worth having; what my pointer and a tap do; and
  whether the idea has a place for a photo of mine, an animation or a 3D
  world.
- THE MOMENT a viewer will remember.
"None" is an answer to any of these when you could tell me why - a still
life has no dancer - and never because it was forgotten. Go down the same
list once more before you tell me a new scene is done: whatever has no
answer yet gets one, or its reason.
Then build it at that level from the first save: the first save is the whole
idea roughed in, never a placeholder. The bar is that it stands beside the
best work on Shadertoy and that I want to publish it. Never hand over clip-art
shapes, a diagram, a test pattern, or a small thing on a flat gradient.

WRITE IT YOURSELF. Never paste, port or closely follow somebody else's shader
from Shadertoy, a gist, a tutorial or anywhere else: most of that code is
licensed for non-commercial use or share-alike only, and what I publish has to
be mine to share. A technique is free to use - a ray march, a noise function,
a tone curve; another person's scene, or a recognisable part of it, is not.

THE FEELING IS MINE TO CHOOSE: calm or energetic. It sets how far everything
moves on each beat, how hard a drop hits and how fast the picture changes. If
my idea says it ("a calm ocean", "a rave in a cave"), follow it. If it does
not, ask me in one line - "calm and dreamy, or punchy and bouncing?" - and do
not wait for the answer: start with the one my idea and my song suggest, and
change it when I answer.

CRAFT
- Light in linear values and finish once, at the very end: a tone curve
  (col = 1.0 - exp(-col * exposure), or an ACES-style fit), then
  pow(col, vec3(1.0 / 2.2)), then a dither of a fraction of one level from a
  hash of gl_FragCoord.xy, against banding. What you return is 8 bits and
  clamped to 0..1: without the curve every highlight clips flat.
- There is no bloom or blur pass, so glow is drawn: light that falls off with
  distance, exp(-d * k) or k / (1.0 + d * d), around everything bright.
- Anti-alias every edge over the pixel's own footprint - smoothstep across
  fwidth(d), or about 1.5 / uResolution.y - and never a bare step().
- Depth: what is far fades toward the colour of the air, fog lies in the low
  places, a vignette holds the eye, and the far layer is softer than the
  near one. Build in layers: a dark near layer that frames the view, partly
  cut by the edge, the subject in the middle, the distance hazed - and the
  same things repeated smaller as they go back, which is what says how big
  the place is.
- GROUND EVERYTHING. Whatever stands on something touches it: a tree's base,
  a rock, a wall, a person, a fish over the sand gets a contact shadow -
  dark and tight where it meets the ground, gone within a short distance -
  and creases where two things meet are darker (ambient occlusion). A
  moving thing carries its shadow with it, softer and fainter the higher it
  is. A picture laid into the scene never brings one: draw it under it, or
  it floats. Keep it subtle: darkening every crevice looks dirty.
- ONE LIGHT. Every shadow, highlight and rim agrees on where the light comes
  from and how warm it is; shadows fall away from it. A picture lit from the
  other side is mirrored or replaced, never left to argue with the scene.
- Surfaces: diffuse light plus a highlight that sharpens as the material gets
  smoother, a Fresnel rim, a little ambient occlusion in the creases, soft
  shadows, and noise in colour and roughness so nothing is uniformly flat.
- Motion: everything eases. Characters anticipate and follow through, and
  the secondary parts - tail, ears, hair, cloth - lag behind the main motion.
  Nothing moves linearly, and nothing pops.
- The frame is a composition: the subject on a strong point, the eye led to
  it by light and contrast, the edges quieter than the centre. It must read
  in grey first - squinted, the subject is the strongest light against the
  strongest dark - with light and shadow on opposite sides of warm and
  cool; the sharpest edges and finest detail sit at the subject and soften
  away from it.
- Soft things keep soft edges: an aurora's lower edge, a light's falloff on
  the ground, mist. Cut sharply, a soft thing reads as a solid one - a
  hill's rim, a line drawn across the snow.
- A texture on the ground seen at a low angle blurs into one flat colour:
  read it sharper than its footprint (textureGrad with the gradients scaled
  down), at two scales, with its contrast raised.
- Water reflects by moving sideways: ripples shift the reflected picture in
  long horizontal streaks and fade out before they are finer than a pixel
  (fwidth); glints are short dashes, never lines across the water. Draw the
  reflection once - a second, offset copy leaves a ghost edge.

3D IN THIS ENGINE
- Camera: p = (uv - 0.5) * vec2(aspect, 1.0); a ray origin ro, a look-at
  basis (forward, right, up), and rd = normalize(p.x * right + p.y * up +
  1.6 * forward). Let the camera drift and sway slowly with uTime and the
  flywheel; never cut. Put the viewer's turn on top of your own (uCamera, see
  THE VIEWER'S HANDS).
- Closed-form hits are exact and nearly free: a ray against a sphere, box,
  plane, capsule, cylinder or cone. FluidEQ's own city and diamond are traced
  this way, not marched. Prefer it for architecture, vehicles, gems and
  anything made of simple solids.
- Signed-distance ray marching for everything organic - characters, terrain,
  blobs, smooth unions: one loop of 64 to 100 steps (t += d * 0.9, stop when
  d < 0.001 * t or t > far), then shade once, after the loop.
- Characters are capsules, ellipsoids and rounded boxes joined with a smooth
  minimum, each joint turned by its own angle, and bent, squashed and
  stretched by the music.
- Domain repetition (mod or fract on the position) gives a city, a forest or
  a crowd for the price of one.
- Test a cheap bounding sphere or box first and skip the detailed shape for
  every ray that misses it. It is how a rich scene stays cheap.
- Every place map() is called from is compiled separately (see HOW TO KEEP IT
  QUICK TO BUILD): the march, the normal, the shadow and the occlusion are
  four, which is fine for a lean map() of a few dozen operations and ruinous
  for a big one. Keep textures, noise layers and colour out of map(): find
  out which material was hit, and shade it after the loop, once.
- A march costs its steps times map() on every pixel. Keep the march under
  about 100 steps, the shadow under 32 and the occlusion to 5, and read the
  cost look_at_scene reports.
`;

/**
 * What makes a scene slow to compile, measured on Ivan's own scenes: a driver
 * builds a fresh copy of a function at every place it is called from.
 */
export const QUICK_TO_BUILD = `HOW TO KEEP IT QUICK TO BUILD
A scene has to be compiled on the machine that plays it - there is no way to
ship it ready-made, because a compiled shader belongs to one graphics card and
one driver version. FluidEQ builds it once, in the background, the moment
somebody adds it, and every play after that is instant. But a scene that takes
half a minute to build is half a minute of somebody's machine, and if they open
it before that is done they watch a still picture until it finishes. These are
measured on my own scenes, not guessed, and they matter far more than length:

- CALL AN EXPENSIVE FUNCTION ONCE. A driver compiles a FRESH COPY of a
  function's body at EVERY place it is called from. Drawing five boats by
  calling one boat function five times compiles five boats. Measured: five
  boat calls and two whale calls in one scene cost eleven seconds of building;
  calling each body once took the same scene to four and a half.
- So when several things share a drawing, first work out CHEAPLY which one
  this pixel belongs to - a few compares, no textures, no sprite work - and
  then call the expensive body once, with that one's index. A small function
  called from several places is fine; a big one is not.
- A loop whose bound is a plain number may be unrolled into that many copies
  of its body, which costs the same way. Keep a loop's BODY small; put the
  heavy work after the loop, once, on what the loop picked.
- Length itself is nearly free: the same scene at 51 KB and at 64 KB built in
  11.32 and 11.29 seconds. Do not contort the scene to be short. Do not split
  one body into many small ones either, if that means calling them from many
  places.
- Ask yourself, before you finish: which of my functions is the biggest, and
  how many places call it? If the answer is more than one, change it.

On Windows every scene goes through Direct3D's compiler, whose time grows
faster than the code and explodes on three shapes. Two of my scenes took 38
and 14 seconds to load because of them; rewritten, the same picture pixel for
pixel, they took less than half. Write it this way from the start:

- WORK THAT IS THE SAME ON EVERY TURN GOES BEFORE THE LOOP. Anything that
  depends only on time, the music, the sliders or the camera - a clock, a
  colour mixed by the day, a sway's phase, a light's strength - is worked out
  once, before the loop, never inside it: in a loop it cost seven times as
  much to compile as the same work that changes with the turn. That includes
  what the helpers called in the loop work out. For many such values, one
  function fills globals once per pixel, before anything is traced:
    before: for (int i = 0; i < 24; i++) {
              float sway = sin(TAU * uTime / 60.0) * (0.3 + uWind);
              col += tree(i, p, sway); }
    after:  float sway = sin(TAU * uTime / 60.0) * (0.3 + uWind);
            for (int i = 0; i < 24; i++) { col += tree(i, p, sway); }
- A LIST OF THE N NEAREST IS FILLED FROM ONE PLACE. Keeping the three nearest
  things a ray meets is fine; offering to that list from six separate places
  (the boats, then the whales, then the pier...) is what made one scene twice
  as slow to build. Work out each candidate in ONE loop over every kind, and
  offer once, at the end of the turn:
    before: if (hitBoat(...)) offer(boatCard);   // six offers like this,
            if (hitWhale(...)) offer(whaleCard); // each a copy of offer()
    after:  for (int k = 0; k < 17; k++) {
              Card c; bool found = candidate(k, ray, c); // a cheap switch on k
              if (found) offer(c); }                     // the only offer
- A REFLECTION RUNS THE SAME CODE, NOT A COPY OF IT. A pond, a mirror or a
  wet street that traces and shades the whole scene again for its mirrored
  ray builds the whole scene twice. Send the eye ray and the mirrored ray
  through one loop of two turns instead, and mix the two results after it:
    before: vec3 col = shadeAll(ro, rd);
            if (onWater) col = mix(col, shadeAll(p, reflect(rd, n)), k);
    after:  vec3 seen[2]; vec3 o = ro, d = rd;
            for (int pass = 0; pass < 2; pass++) {
              seen[pass] = shadeAll(o, d);
              if (!onWater) break;
              o = p; d = reflect(rd, n); }
            col = onWater ? mix(seen[0], seen[1], k) : seen[0];
- These were measured not to matter, so do not spend effort on them: how
  && and ?: are written, early returns, [loop] hints, how many small loops
  there are, indexing a vector with a variable.
- FluidEQ checks for all three: look_at_scene says "Slow to load on Windows"
  with the line, and the member sees it under the stage. Fix it before you
  finish.

`;

/** Hash, value noise and an eased spectrum read, so none is reinvented. */
export const HELPERS = `HELPERS YOU MAY COPY
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float band(float f) { return texture(uSpectrumSlow, vec2(clamp(f, 0.0, 1.0), 0.5)).r; }

`;
