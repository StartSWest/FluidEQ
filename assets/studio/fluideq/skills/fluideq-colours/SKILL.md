---
name: fluideq-colours
description: Choosing a FluidEQ scene's colours so it looks like nothing the member already has, and giving them the control over which way the colours run - across the spectrum, bottom to top, or with the level. Load before the colours of any new scene, for every wave or bar scene, when a message begins with a line naming this skill, and whenever the member says "colour", "color", "palette", "rainbow", "gradient", "theme", "mood", "bottom to top" or "different colours".
---

# Colours

## Never a rainbow nobody asked for

Red to green to blue along the spectrum is what a scene looks like when its
maker had no idea. It makes every scene the same scene. Unless the member
asks for a rainbow, in words:

- Two or three related colours and one that answers them. Say the mood in a
  word first - ember, harbour, orchid, frost - and choose from that.
- The ground is part of the palette: a near-black or a pale wash of the first
  colour, never plain black or white.
- One colour is the loudest and belongs to the peaks. Everything else is
  quieter than it.
- Look at see_my_scenes first where you have it: whatever colour leads there,
  another leads here.

Some that hold together, quiet to loud, over their ground:
- Ember: #3a0d12 #b3261e #ff9b54, on #120608
- Harbour: #0e3b43 #2a9d8f #f4d58d, on #061417
- Orchid: #2b1238 #a23b8f #ffc2e2, on #0f0716
- Frost: #1b3a5c #6fb7e0 #f2fbff, on #070f18
- Brass: #3b2a14 #b07d2b #ffe3a0, on #0f0b06
- Moss: #14281d #4c9a5f #d9f2b4, on #07100b
- Paper and ink, for a light scene: #0b2545 #3f7fa6 #e4572e, on #f3efe6

A FluidEQ window takes its colours from the scene, so a palette that holds
together dresses the whole app.

## Which way they run

Every scene drawn along the spectrum - a wave, a line, bars, ridges - carries
this control beside its palette, so the member may turn the colours. It
counts as one of the eight. In pack.json's params:

    { "id": "colours", "type": "palette", "names": { "en": "Colours" },
      "stops": ["#0e3b43", "#2a9d8f", "#f4d58d"] },
    { "id": "colourway", "type": "choice", "names": { "en": "Colours run" },
      "min": 0, "max": 2, "value": 1,
      "options": [ { "names": { "en": "Bass to treble" } },
                   { "names": { "en": "Bottom to top" } },
                   { "names": { "en": "Quiet to loud" } } ] }

Give the names in every language the pack's other names have. Start on the
one the idea was drawn with.

```glsl
// Where along the palette a point takes its colour. u: 0 to 1 along the
// spectrum; t: 0 at the wave's floor to 1 at its top; level: its reading.
float colourAlong(float u, float t, float level) {
  float way = floor(uParam_colourway + 0.5);
  float along = way < 0.5 ? u : (way < 1.5 ? t : level);
  return clamp(along, 0.02, 0.98);
}
vec3 sceneTint(float u, float t, float level) {
  return texture(uPalette_colours, vec2(colourAlong(u, t, level), 0.5)).rgb;
}
```

- Every colour in the scene comes from sceneTint or from the ground: a colour
  written into the code is one the member cannot change.
- Bottom to top is measured on the wave's own height (r.z to r.w), never the
  panel's, so it turns with the wave when the member flips it.
- Across is measured on the frequency (u), never the panel: a bass note keeps
  its colour at every size.
