---
name: fluideq-materials
description: Making a FluidEQ analyzer look made of something - glass, metal or glowing light - in scene.frag, by night and by day, with the piece of GLSL for each. Load when a picked idea is made of one of these, when a message begins with a line naming this skill, when a scene looks flat, plastic, painted or like paper, and whenever the member says "glass", "crystal", "ice", "metal", "chrome", "brass", "steel", "neon", "glow", "light" or "realistic". In a 3D world the materials are fluideq-3d-world's.
---

# What it is made of

A bar of one flat colour reads as a chart. What turns it into a thing is how
light falls ACROSS it, and what the room behind it does in it. One material a
scene, carried through everything in it: the bars, their floor, the peaks.

In every piece, x runs -1 to 1 across the thing and t 0 at its foot to 1 at
its top; behind is the colour of what stands behind it. All of it is linear
light.

```glsl
float sheen(float x, float middle, float wide) {
  float d = (x - middle) / wide;
  return exp(-d * d);
}
```

## glass

You see through it, and its edges are brighter than its middle. It is wrong
when it is a bar with less alpha.

- What stands behind shows through, tinted and a little darker; where it is
  full - a liquid, a lit core - that is the colour.
- The edges gather the light: bright at x near -1 and 1, dim in between.
- One hard, narrow, almost white streak on the side the light comes from and
  a fainter one opposite. They do not move with the music.
- Its shadow is coloured: the floor under it takes a little of the tint.

```glsl
vec3 glassLit(vec3 behind, vec3 tint, float x, float t) {
  float face = sqrt(max(0.0, 1.0 - x * x));
  vec3 c = mix(behind * 0.8 + tint * 0.1, tint, 0.45 + 0.15 * t) * (0.6 + 0.4 * face);
  float rim = x * x * x * x;
  c += tint * 0.55 * rim * rim;
  return c + vec3(0.5) * sheen(x, -0.56, 0.13) + vec3(0.18) * sheen(x, 0.72, 0.07);
}
```

## metal

It has almost no colour of its own: it is a dark and a bright picture of the
room, stretched along it. It is wrong when it is grey with a highlight.

- At least two bright bands and two dark ones across it, of unequal width.
  The dark ones nearly black. That contrast IS the metal.
- Its colour tints the bright bands only: gold, copper and steel differ
  there and nowhere else.
- Fine brushing runs along the length, under a tenth of the light, one pixel
  wide.
- It does not glow. At night a metal scene needs a light in it: let the bass
  raise a lamp, and the bands brighten with it.

```glsl
vec3 metalLit(vec3 tint, float x, float t, float pixelRow) {
  float k = 0.5 + 0.5 * sin(x * 2.7 - 0.7);
  float room = 0.10 + 0.70 * k * k + 0.80 * sheen(x, -0.40, 0.17) + 0.25 * sheen(x, 0.82, 0.10);
  float brushed = 0.94 + 0.06 * fract(sin(pixelRow * 91.7) * 43758.5453);
  return tint * room * brushed * (0.7 + 0.4 * t);
}
```

## glow - Glowing light

A tube of light. It is wrong when it is a bright colour.

- Almost white in the middle, its colour at its edge, and then the air round
  it in the same colour: that is three things, and the third is the one that
  convinces.
- The air falls off twice: a tight halo of 8 to 20 pixels, and a faint wide
  one five times that. Both follow uSpectrumFullSlow.
- It lights what is near: the floor and the wall take its colour, falling off
  with distance. Nothing that does not give light may be as bright.
- By day light cannot glow. Draw the tube solid in a deeper colour, with a
  soft shadow where the halo was.

```glsl
// away: how many pixels this pixel is outside the tube's middle line.
vec3 glowLit(vec3 tint, float away, float widePx, float day) {
  float core = exp(-pow(away / (0.45 * widePx), 2.0));
  float body = exp(-pow(away / widePx, 2.0));
  float air = 0.32 * exp(-away / (3.0 * widePx)) + 0.08 * exp(-away / (14.0 * widePx));
  vec3 night = tint * (body + air) + vec3(0.8) * core;
  return mix(night, tint * 0.7 * body, day);
}
```
