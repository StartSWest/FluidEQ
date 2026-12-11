---
name: fluideq-colours
description: Choosing a FluidEQ scene's colours from what its idea is made of, so it looks like nothing the member already has, and giving them the control over which way the colours run - across the spectrum, bottom to top, or with the level. Load before the colours of any new scene, for every wave or bar scene, when a message begins with a line naming this skill, and whenever the member says "colour", "color", "palette", "rainbow", "gradient", "theme", "mood", "bottom to top" or "different colours".
---

# Colours

## Colour comes from the idea

A scene's colours are the colours of the thing it is made of and the light
it is seen by, never a set chosen for being pretty. Decide the concept first
(what the sound IS in this picture), then ask what colour that thing really
has, under what light:

- What gives off the light, and what colour that light really is: a sodium
  street lamp, a phosphor screen, a gas flame, a tungsten bulb, a laser, a
  firefly, moonlight, an LED of one exact hue.
- What the light falls on, and what it does there: copper warms it, slate
  swallows it, wet asphalt mirrors it, frosted glass softens it, paper turns
  it warm and flat.
- What the air does to it: clear and hard, hazy and soft, underwater and
  filtered.

That gives two or three colours that belong together because they come from
one world, and one that answers them - usually the light itself, saved for
the loudest moments. The ground belongs to the same world: a near-black or
a pale wash of its own colour, never plain black or white.

Never a rainbow nobody asked for. Red to green to blue along the spectrum is
what a scene looks like when its maker had no idea, and it makes every scene
the same scene. A member who asks for one, in words, gets one.

## Never the colours of the last one

Before choosing, look at the member's other scenes and the ideas already
shown to them (see_my_scenes in the Studio's chat). Whatever hue leads there
does not lead here, and a ground that is dark there may be light here. If
the colours you reached for are close to one of theirs, the concept is
probably close too: change the idea, not only the hue.

A FluidEQ window takes its colours from the scene, so a palette that holds
together dresses the whole app.

## Which way they run

Every scene drawn along the spectrum - a wave, a line, bars, ridges - carries
this control beside its palette, so the member may turn the colours. It
counts as one of the eight. In pack.json's params:

    { "id": "colours", "type": "palette", "names": { "en": "Colours" },
      "stops": ["#rrggbb", "#rrggbb", "#rrggbb"] },
    { "id": "colourway", "type": "choice", "names": { "en": "Colours run" },
      "min": 0, "max": 2, "value": 1,
      "options": [ { "names": { "en": "Bass to treble" } },
                   { "names": { "en": "Bottom to top" } },
                   { "names": { "en": "Quiet to loud" } } ] }

The stops are the scene's own colours (placeholders above, never values to
use). Give the names in every language the pack's other names have. Start
on the one the idea was drawn with.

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
