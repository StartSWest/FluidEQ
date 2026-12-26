/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Cover Flow scene's shaders. Every colour leaves premultiplied, because
 * the canvas is transparent and the Library's own surface shows through it:
 * the row sits on whatever the window's colours are, light or dark, instead
 * of on a black box of its own.
 *
 * Covers are lit in linear light (their textures are sRGB and sampled as
 * linear) and converted once on the way out (`colorspace_fragment`).
 */

/** Shared by the covers and their reflections. */
export const COVER_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vNormal = normalize(mat3(modelMatrix) * normal);
    vView = normalize(cameraPosition - world.xyz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

/**
 * The rounded sleeve's signed distance, in the cover's own 0-1 square, and
 * how many screen pixels inside its drawn edge a fragment lies.
 *
 * The fade runs over the last pixel inside the mesh — opaque one pixel in,
 * clear at the mesh's own edge — so all of it lands on fragments the mesh
 * actually makes: centred on the mesh's edge, its outer half was never
 * rasterised and every turned cover's top and bottom were cut off at half
 * strength — a staircase at the slant of the cover (Ivan, 2026-11-24:
 * "make sure the cover art has a nice very cheap and fast antialiasing").
 * The pixel is the distance's own screen gradient, not `fwidth`, which
 * reads a slanted edge up to 1.4 times wider than it is and blurs it —
 * the same two derivatives `fwidth` takes, so it costs nothing over what
 * was there, where multisampling would multiply the whole canvas.
 */
const ROUNDED = /* glsl */ `
  float sleeveDistance(vec2 uv, float radius) {
    vec2 q = abs(uv - 0.5) - (0.5 - radius);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
  }
  float pixelsInside(float d) {
    float pixel = max(length(vec2(dFdx(d), dFdy(d))), 1e-6);
    return -d / pixel - 0.5;
  }
`;

/**
 * A cover: rounded corners and edges antialiased by their own distance field
 * (`pixelsInside`), a hairline of light round the edge, a broad sheen whose
 * place follows the turn, shade and colour falling off away from the
 * centre, and the accent ring round the cover the music is coming from.
 */
export const COVER_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;
  uniform sampler2D uMap;
  uniform float uShade;
  uniform float uSaturation;
  uniform float uSheen;
  uniform float uRing;
  uniform vec3 uRingColour;
  uniform float uRadius;
  uniform float uLight;
  ${ROUNDED}
  void main() {
    vec4 texel = texture2D(uMap, vUv);
    vec3 colour = texel.rgb;
    float luma = dot(colour, vec3(0.2126, 0.7152, 0.0722));
    colour = mix(vec3(luma), colour, uSaturation);
    float facing = clamp(dot(normalize(vNormal), normalize(vView)), 0.0, 1.0);
    float band = exp(-pow((vUv.x + vUv.y * 0.55) - (0.75 + uSheen * 0.9), 2.0) * 18.0);
    // On a white window a cover turned away or far off keeps its own
    // picture, a little dimmer, never sunk into the dark window's shade -
    // dark sides on white read as smudges (Ivan, 2026-11-18) - and never
    // paled toward the page either: mixed up to 45% white, the covers at the
    // row's ends were blank cards (2026-11-20: "I don't like the fade to
    // white on the cover art for items not in the view").
    vec3 shaded = colour * mix(0.42, 1.0, facing) * uShade;
    vec3 kept = colour * mix(0.84, 1.0, facing) * mix(1.0, uShade, 0.3);
    colour = mix(shaded, kept, uLight) + vec3(band * 0.12 * facing);
    float inside = pixelsInside(sleeveDistance(vUv, uRadius));
    colour += (1.0 - smoothstep(0.0, 1.5, inside)) * 0.10 * facing;
    colour = mix(colour, uRingColour, uRing * (1.0 - smoothstep(2.0, 3.0, inside)));
    float alpha = clamp(inside + 0.5, 0.0, 1.0) * texel.a;
    if (alpha < 0.003) discard;
    gl_FragColor = vec4(colour, alpha);
    #include <colorspace_fragment>
    gl_FragColor.rgb *= gl_FragColor.a;
  }
`;

/** A cover's reflection in the floor: strongest where it touches, gone a
 * little past halfway down. */
export const REFLECTION_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;
  uniform sampler2D uMap;
  uniform float uShade;
  uniform float uRadius;
  uniform float uStrength;
  uniform float uLight;
  ${ROUNDED}
  void main() {
    vec4 texel = texture2D(uMap, vUv);
    float edge = clamp(pixelsInside(sleeveDistance(vUv, uRadius)) + 0.5, 0.0, 1.0);
    float fade = 1.0 - smoothstep(0.0, 0.62, vUv.y);
    float alpha = edge * texel.a * fade * 0.3 * uShade * uStrength * mix(1.0, 0.55, uLight);
    if (alpha < 0.003) discard;
    gl_FragColor = vec4(texel.rgb * 0.85, alpha);
    #include <colorspace_fragment>
    gl_FragColor.rgb *= gl_FragColor.a;
  }
`;

/** The light behind the row: the centre cover's colour, a soft halo
 * around where the centre cover stands, low and quiet. Drawn straight in
 * clip space.
 *
 * Kept off the top: at 0.36 and spread over the whole stage it washed the
 * space above the row in the cover's colour, which read as a coloured sky
 * over the covers (Ivan, 2026-11-15: "let's not have too much glow on cover
 * art, at least not on top"). It is half as strong, tighter, and fades out
 * above the centre cover, so it lights only what the row stands in front of
 * and the floor under it.
 *
 * Halved again with the floor's pool (Ivan, 2026-11-15: "the Cover Flow
 * background is too much"): 0.18 here and a pool lit to 0.8 of the cover's
 * colour at 0.2 alpha read as a lamp behind the row, and the pool as a bright
 * bar across the stage wherever the covers did not hide it. */
export const HALO_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const HALO_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform vec3 uGlow;
  uniform float uAspect;
  uniform float uAnchor;
  uniform float uLight;
  void main() {
    vec2 p = vUv - vec2(0.5, uAnchor);
    p.x *= uAspect;
    float halo = exp(-dot(p, p) * 8.0);
    // Full below the centre, gone a quarter of the stage above it.
    float below = 1.0 - smoothstep(uAnchor - 0.05, uAnchor + 0.25, vUv.y);
    // No coloured light behind the row on a white window: it tinted the
    // page round the covers.
    gl_FragColor = vec4(uGlow, halo * below * 0.1 * (1.0 - uLight));
    #include <colorspace_fragment>
    gl_FragColor.rgb *= gl_FragColor.a;
  }
`;

/**
 * The picture let go toward its two sides and its foot, drawn last over the
 * whole of it (`coverFlowWorld.ts` blends it as a multiplier). Nothing in
 * the middle: a pixel kept whole is not drawn again.
 */
export const EDGE_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    float side = clamp(min(vUv.x, 1.0 - vUv.x) / 0.07, 0.0, 1.0);
    float foot = clamp(vUv.y / 0.18, 0.0, 1.0);
    float kept = side * foot;
    if (kept >= 1.0) {
      discard;
    }
    gl_FragColor = vec4(0.0, 0.0, 0.0, kept);
  }
`;

/** The floor: a faint gloss under the row, and a pool of the same light. */
export const FLOOR_VERTEX = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const FLOOR_FRAGMENT = /* glsl */ `
  varying vec3 vWorld;
  uniform vec3 uGlow;
  uniform float uLight;
  void main() {
    float d = length(vec2(vWorld.x * 0.45, vWorld.z + 0.6));
    float pool = exp(-d * d * 0.9);
    float reach = smoothstep(-9.0, -2.0, vWorld.z) * (1.0 - smoothstep(2.5, 5.5, vWorld.z));
    // On a white window the floor is a soft grey shadow and nothing more:
    // at 0.16 black with a pool of the cover's colour it was a dark band
    // with a coloured stain across a white page (Ivan, 2026-11-18: "the
    // shadow is too dark, and too colourful on the floor").
    float alpha = mix(0.16 + pool * 0.1, 0.035 + pool * 0.03, uLight) * reach;
    vec3 colour = mix(mix(vec3(0.0), uGlow, pool * 0.5), vec3(0.0), uLight);
    gl_FragColor = vec4(colour, alpha);
    #include <colorspace_fragment>
    gl_FragColor.rgb *= gl_FragColor.a;
  }
`;
