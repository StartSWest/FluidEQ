/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The four ideas the 2.7 tour shows in the Studio's chat (`IdeasLive.tsx`):
 * written as the chat writes them, each its own small scene on the scene
 * contract. All four are the spectrum, bass to treble across the graph, and
 * each is made of something else: a string, an aurora, lamp light behind
 * glass, ferrofluid. The four the new ideas were first shown with
 * (2026-12-11).
 */

export const STRING = `
// Plucked string: one steel string across the graph, bass at the left, on
// pale chart paper. Each part of it shakes as hard as its part of the
// spectrum, so a loud band blurs into a wide envelope, darkest at its edges
// where a vibrating string spends its time, while the quiet ones hold still.
float psLevel(float x) { return texture(uSpectrum, vec2(clamp(x, 0.0, 1.0), 0.5)).r; }

vec4 sceneColour(vec2 uv) {
  float rest = 0.40;
  vec3 paper = mix(vec3(0.90, 0.88, 0.83), vec3(0.96, 0.95, 0.91), uv.y);
  float decade = abs(fract(uv.x * 3.0) - 0.5);
  paper -= vec3(0.05, 0.05, 0.04) * smoothstep(0.004, 0.0, 0.5 - decade);
  paper -= vec3(0.03) * smoothstep(1.2 / uResolution.y, 0.0, abs(fract(uv.y * 6.0) - 0.5) - 0.5 + 1.2 / uResolution.y);
  float ends = smoothstep(0.0, 0.06, uv.x) * smoothstep(1.0, 0.94, uv.x);
  float level = psLevel(uv.x);
  float reach = (0.012 + 0.34 * level * level) * ends;
  float d = (uv.y - rest) / reach;
  vec3 ink = vec3(0.17, 0.23, 0.40);
  vec3 hot = vec3(0.75, 0.31, 0.16);
  vec3 tint = mix(ink, hot, smoothstep(0.45, 0.9, level));
  vec3 col = paper;
  if (abs(d) < 1.0) {
    float dwell = 0.10 / sqrt(1.0 - d * d + 0.015);
    col = mix(col, tint, clamp(dwell * (0.35 + 0.65 * level), 0.0, 0.85));
  }
  float shape = sin(uv.x * 3.14159 * (7.0 + 5.0 * uv.x)) * cos(uTime * 23.0 + uv.x * 4.0);
  float y = rest + reach * shape;
  float line = smoothstep(1.6 / uResolution.y, 0.0, abs(uv.y - y) - 0.8 / uResolution.y);
  col = mix(col, vec3(0.10, 0.10, 0.12), line * 0.9);
  float shadow = smoothstep(0.012, 0.0, abs(uv.y - rest + 0.018)) * 0.06 * ends;
  col -= shadow;
  vec2 pegL = vec2((uv.x - 0.03) * uResolution.x / uResolution.y, uv.y - rest);
  vec2 pegR = vec2((uv.x - 0.97) * uResolution.x / uResolution.y, uv.y - rest);
  float peg = min(length(pegL), length(pegR));
  col = mix(col, vec3(0.55, 0.47, 0.36), smoothstep(0.022, 0.018, peg));
  col = mix(col, vec3(0.85, 0.78, 0.62), smoothstep(0.010, 0.006, peg));
  return vec4(col, 1.0);
}
`;

export const AURORA = `
// Aurora: the spectrum as a curtain of northern lights over a dark lake,
// bass at the left. Each band lifts the curtain as high as it is loud; the
// lower edge burns green, the top fades to violet, and rays drift through it.
float auHash(float n) { return fract(sin(n * 91.17) * 43758.5453); }
float auNoise(float x) {
  float i = floor(x);
  float f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(auHash(i), auHash(i + 1.0), f);
}

vec3 auCurtain(vec2 uv) {
  float sway = 0.018 * sin(uv.x * 9.0 + uMusicRun.x * 6.2832) + 0.01 * sin(uv.x * 23.0 - uTime * 0.7);
  float x = clamp(uv.x + sway, 0.0, 1.0);
  float lift = texture(uSpectrumSlow, vec2(x, 0.5)).r;
  float base = 0.30 + 0.03 * sin(uv.x * 5.0 + uTime * 0.4);
  float top = base + 0.05 + 0.72 * pow(lift, 1.3);
  float y = uv.y;
  if (y < base - 0.03 || y > top + 0.05) {
    return vec3(0.0);
  }
  float up = clamp((y - base) / max(top - base, 0.02), 0.0, 1.0);
  float edge = smoothstep(base - 0.025, base + 0.005, y);
  float fade = (0.35 + 0.65 * exp(-up * 2.0)) * smoothstep(top + 0.03, top - 0.05, y);
  float rays = 0.55 + 0.45 * auNoise(uv.x * 120.0 + uTime * 0.6) * auNoise(uv.x * 37.0 - uTime * 0.25);
  vec3 green = vec3(0.22, 1.0, 0.58);
  vec3 violet = vec3(0.62, 0.30, 0.95);
  vec3 c = mix(green, violet, smoothstep(0.15, 0.85, up));
  return c * edge * fade * rays * (0.35 + 0.9 * lift);
}

vec4 sceneColour(vec2 uv) {
  float lake = 0.22;
  vec3 sky = mix(vec3(0.020, 0.060, 0.070), vec3(0.004, 0.010, 0.020), uv.y);
  float star = step(0.9965, auHash(floor(uv.x * 260.0) * 13.1 + floor(uv.y * 120.0)));
  sky += vec3(0.7) * star * smoothstep(lake, 1.0, uv.y);
  vec3 col = sky;
  if (uv.y > lake) {
    col += auCurtain(uv);
    float ridge = lake + 0.035 + 0.025 * auNoise(uv.x * 7.0) + 0.012 * auNoise(uv.x * 29.0);
    col = mix(col, vec3(0.006, 0.012, 0.016), smoothstep(ridge + 0.002, ridge - 0.002, uv.y));
  } else {
    float below = lake - uv.y;
    float ripple = 0.006 * sin(below * 140.0 + uTime * 1.5);
    vec3 seen = auCurtain(vec2(uv.x + ripple, lake + below * 1.6 + 0.04));
    col = vec3(0.004, 0.010, 0.016) + seen * 0.45 * exp(-below * 5.0);
  }
  return vec4(col, 1.0);
}
`;

export const ORGAN = `
// Light organ: the spectrum as light behind reeded glass, bass at the left.
// Behind the flutes each band is a column of lamp light as tall as it is
// loud, warm red in the bass through amber to a cold white in the treble;
// the glass bends and smears it the way a seventies colour organ did.
vec3 loColour(float x) {
  vec3 red = vec3(1.0, 0.16, 0.08);
  vec3 amber = vec3(1.0, 0.62, 0.16);
  vec3 cold = vec3(0.80, 0.88, 1.0);
  return x < 0.5 ? mix(red, amber, x * 2.0) : mix(amber, cold, x * 2.0 - 1.0);
}

vec3 loLight(vec2 p) {
  float x = clamp(p.x, 0.0, 1.0);
  float lift = texture(uSpectrumSlow, vec2(x, 0.5)).r;
  float now = texture(uSpectrum, vec2(x, 0.5)).r;
  float top = 0.08 + 0.86 * pow(lift, 1.4);
  float glow = p.y < top ? 1.0 : exp(-(p.y - top) * 16.0);
  float floorLight = 0.65 + 0.35 * smoothstep(top, 0.08, p.y);
  return loColour(x) * glow * floorLight * (0.30 + 0.85 * lift + 0.15 * now);
}

vec4 sceneColour(vec2 uv) {
  float flutes = 40.0;
  float id = floor(uv.x * flutes);
  float u = fract(uv.x * flutes) * 2.0 - 1.0;
  float centre = (id + 0.5) / flutes;
  vec2 seen = vec2(centre - u * (1.3 / flutes), uv.y + 0.015 * u * u);
  vec3 light = loLight(seen);
  vec3 glass = vec3(0.018, 0.016, 0.020) + light * (0.70 + 0.35 * (1.0 - u * u));
  glass += vec3(1.0) * 0.05 * exp(-pow((u + 0.62) / 0.12, 2.0)) * (0.4 + 0.6 * length(light));
  glass *= 1.0 - 0.45 * smoothstep(0.80, 1.0, abs(u));
  float bezel = smoothstep(0.065, 0.06, uv.y) + smoothstep(0.935, 0.94, uv.y);
  vec3 wood = mix(vec3(0.07, 0.045, 0.03), vec3(0.11, 0.07, 0.045), 0.5 + 0.5 * sin(uv.x * 90.0 + sin(uv.x * 7.0) * 3.0));
  vec3 col = mix(glass, wood + light * 0.04, bezel);
  col += vec3(1.0, 0.85, 0.6) * 0.16 * (smoothstep(0.004, 0.0, abs(uv.y - 0.064)) + smoothstep(0.004, 0.0, abs(uv.y - 0.936)));
  return vec4(col, 1.0);
}
`;

export const FERRO = `
// Ferrofluid: a pool of black magnetic liquid under a violet dusk. Each part
// of the spectrum is a magnet under it, pulling the liquid up into glossy
// spikes, bass on the left; the moon runs down their wet sides.

// The tallest spike over x: its height there, its centre, its half width at
// the pool and its full height.
vec4 ffSpike(float x, float n) {
  float id = floor(x * n);
  vec4 best = vec4(0.0, x, 1.0, 1.0);
  for (int j = -1; j < 2; j++) {
    float k = id + float(j);
    float c = (k + 0.5) / n;
    float s = texture(uSpectrum, vec2(clamp(c, 0.0, 1.0), 0.5)).r;
    float tall = 0.03 + 0.62 * pow(s, 1.4);
    float wide = (0.45 + 0.6 * s) / n;
    float here = tall * pow(max(0.0, 1.0 - abs(x - c) / wide), 2.4);
    if (here > best.x) {
      best = vec4(here, c, wide, tall);
    }
  }
  return best;
}

vec4 sceneColour(vec2 uv) {
  float asp = uResolution.x / uResolution.y;
  float n = 22.0;
  float pool = 0.24;
  float wob = 0.004 * sin(uv.x * 46.0 + uTime * 1.9);
  vec4 spike = ffSpike(uv.x, n);
  float h = pool + wob + spike.x;
  vec2 moon = vec2(0.82 * asp, 0.80);
  vec3 sky = mix(vec3(0.20, 0.14, 0.34), vec3(0.014, 0.012, 0.034), smoothstep(pool, 1.0, uv.y));
  float md = length(vec2(uv.x * asp, uv.y) - moon);
  sky += vec3(0.55, 0.45, 0.70) * exp(-md * 5.0) * 0.25;
  sky = mix(sky, vec3(0.96, 0.92, 0.86), smoothstep(0.060, 0.054, md));
  if (uv.y > h) {
    return vec4(sky, 1.0);
  }
  vec3 col = vec3(0.005, 0.004, 0.010);
  float up = uv.y - pool - wob;
  if (up > 0.0) {
    float t = clamp(up / spike.w, 0.0, 0.999);
    float across = max(spike.z * (1.0 - pow(t, 1.0 / 2.4)), 0.0005);
    float u = clamp((uv.x - spike.y) / across, -1.0, 1.0);
    float shine = exp(-pow((u - 0.42) / 0.16, 2.0));
    float rim = smoothstep(0.55, 1.0, -u);
    col += vec3(1.0, 0.95, 0.88) * shine * (0.55 + 0.45 * t);
    col += vec3(0.48, 0.36, 0.92) * rim * 0.55;
    col += vec3(0.30, 0.24, 0.55) * (1.0 - abs(u)) * 0.05;
  } else {
    float below = -up;
    float path = exp(-pow((uv.x - 0.82) / (0.025 + below * 0.5), 2.0));
    col += vec3(0.96, 0.92, 0.86) * path * 0.55 * exp(-below * 9.0) * (0.55 + 0.45 * sin(below * 220.0 - uTime * 2.0));
    col += vec3(0.30, 0.22, 0.55) * exp(-below * 40.0) * 0.35;
  }
  return vec4(col, 1.0);
}
`;
