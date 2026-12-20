/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { floorDarkening, windowFloor } from '../../utils/windowInk';
import { starShare, type ISceneReading } from '../sceneViews/sceneFrame';
import {
  FAR_EDGE_ALPHA,
  FAR_LIT_FOOT,
  FAR_LIT_TOP,
  FAR_POINTS,
  FAR_ROCK_DARKER,
  NEAR_ROCK_DARKER,
  RAILS,
  RAIL_FAR,
  RAIL_NEAR,
  RANGE_POINTS,
  REFLECTION_REACH,
  RUNGS,
  SUN_CUTS,
  farReach,
  gridFlash,
  horizonAlpha,
  landTopAt,
  placeStars,
  railSpread,
  rangeHeight,
  readSynthwave,
  reflectionAlpha,
  ridgeGlowAlpha,
  skyGlowAlpha,
  starAlpha,
  sunCuts,
  sunGlowAlpha,
  sunGlowReach,
  synthwaveCopy,
  traceRange,
  type ISynthwaveState,
} from '../sceneViews/synthwaveLayout';
import type { IEngineLookInput } from './engineLookInput';
import type { IEngineLook } from './engineLookTypes';
import { pushRectSprite, setLookVector, sizeLookData } from './lookInput';

/**
 * SYNTHWAVE on the GPU: the page's picture (`sceneViews/synthwave.ts`),
 * painted per pixel from the same layout (`synthwaveLayout.ts`): the dusk
 * sky and the floor's glow, the sun's glow and its disc with the sliding
 * cuts, the far range, the sun's reflection, the rolling grid, the near
 * range with its neon ridge and held dots, and the horizon line. The stars
 * are sprites over the picture, which is why the layout keeps them off the
 * sun and above the land. A copy that hangs upside down is painted the
 * right way up in a mirror about its band's middle, as the page draws it.
 *
 *   uLook[6]  the grid's fan, its flash, the ridge's line, the ridge's glow
 *   uLook[7]  the sun's glow light, the horizon's light, how far the floor
 *             has rolled into its next rung, the sun glow's reach
 *   uLook[8]  the near rock's dark: the window's floor, and how solid
 *   uLook[9]  rails, rungs, the near range's points each side, window width
 *   uLook[10 + 3c]      copy c: horizon, near edge, sky edge, the mirror's
 *                       line (top + bottom) or -1 the right way up
 *   uLook[10 + 3c + 1]  its middle, its sun's middle and radius, its cuts
 *   uLook[10 + 3c + 2]  the near range's top, how tall, present, the far
 *                       range's highest point
 *   texel (j, 3c)      the near ridge's point j: x, y, and its held y
 *   texel (k, 3c + 1)  the sun's cut k: its top and height
 *   texel (i, 3c + 2)  the far range's top at point i across the window
 *   texel (0, 6)       the far rock's top colour
 *   texel (1, 6)       the sky's glow, the reflection's light
 */

const NOT_HELD = -1e6;
const ACROSS = Math.max(RANGE_POINTS * 2 + 1, FAR_POINTS + 1);
const GLOBAL_ROW = 6;

const GLSL = `
vec3 ridgeInk(vec2 q, float horizon, float top, float whiten) {
  int mode = lookInkMode();
  if (mode == 0) {
    return lookLightInk(0.5, whiten);
  }
  if (mode == 1) {
    float w = max(1.0, uLook[1].y - uLook[1].x);
    return lookLightInk(1.0 - abs((q.x - uLook[1].x) / w * 2.0 - 1.0), whiten);
  }
  return lookLightInk(lookAlong(q.y, horizon, top), whiten);
}

float segmentDistance(vec2 q, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float t = clamp(dot(q - a, ab) / max(1e-4, dot(ab, ab)), 0.0, 1.0);
  return length(q - a - ab * t);
}

vec4 synthCopy(vec2 p, int c, vec4 picture) {
  vec4 place = uLook[10 + 3 * c];
  vec4 sun = uLook[11 + 3 * c];
  vec4 range = uLook[12 + 3 * c];
  if (range.z < 0.5) {
    return picture;
  }
  float horizon = place.x;
  float nearY = place.y;
  float skyY = place.z;
  vec2 q = place.w >= 0.0 ? vec2(p.x, place.w - p.y) : p;
  float cx = sun.x;
  float windowWidth = uLook[9].w;
  bool across = q.x >= 0.0 && q.x <= windowWidth;
  vec4 globals = texelFetch(uLookData, ivec2(1, ${GLOBAL_ROW}), 0);
  float depth = max(1.0, nearY - horizon);

  // The dusk: the sky glowing toward the horizon, the floor holding it.
  if (across && q.y >= skyY && q.y <= nearY) {
    float a;
    if (q.y < horizon) {
      float t = lookAlong(q.y, skyY, horizon);
      a = t < 0.4 ? mix(0.0, 0.25, t / 0.4) : mix(0.25, 1.0, (t - 0.4) / 0.6);
    } else {
      float f = (q.y - horizon) / depth;
      a = f < 0.35 ? mix(0.6, 0.12, f / 0.35) : mix(0.12, 0.0, (f - 0.35) / 0.65);
    }
    picture = lookOver(picture, lookPaint(lookInk(1.0), globals.x * a));
  }

  // The sun's glow, above the horizon only, then its disc and its cuts.
  float sunY = sun.y;
  float radius = sun.z;
  float d = length(q - vec2(cx, sunY));
  if (q.y < horizon) {
    float reach = radius * uLook[7].w;
    float glowT = clamp((d - radius * 0.8) / max(1e-3, reach - radius * 0.8), 0.0, 1.0);
    picture = lookOver(picture, lookPaint(lookInk(0.85), uLook[7].x * (1.0 - glowT) * lookFill(d - reach)));
    // How much of this pixel the cuts take out, edges smoothed like the
    // disc's, so a cut sliding down does not flicker a row at a time.
    float holes = 0.0;
    int cuts = int(sun.w + 0.5);
    for (int k = 0; k < ${SUN_CUTS}; k++) {
      if (k < cuts) {
        vec4 cut = texelFetch(uLookData, ivec2(k, 3 * c + 1), 0);
        float outside = max(cut.x - q.y, q.y - (cut.x + cut.y));
        holes = max(holes, clamp(0.5 - outside / lookPixel(), 0.0, 1.0));
      }
    }
    float t = lookAlong(q.y, sunY - radius, sunY + radius);
    vec3 face = mix(lookLightInk(0.0, 0.6), lookInk(1.0), t);
    picture = lookOver(picture, lookPaint(face, lookFill(d - radius) * (1.0 - holes)));
  }

  // The far range, in front of the sun's foot.
  if (across && q.y >= range.w - 2.0 && q.y <= horizon) {
    float at = clamp(q.x / max(1.0, windowWidth), 0.0, 1.0) * ${FAR_POINTS}.0;
    int i = int(min(${FAR_POINTS - 1}.0, floor(at)));
    float y0 = texelFetch(uLookData, ivec2(i, 3 * c + 2), 0).x;
    float y1 = texelFetch(uLookData, ivec2(i + 1, 3 * c + 2), 0).x;
    float farY = mix(y0, y1, at - float(i));
    float inside = clamp((q.y - farY) / lookPixel() + 0.5, 0.0, 1.0);
    float t = lookAlong(q.y, range.w, horizon);
    vec3 farRock = mix(texelFetch(uLookData, ivec2(0, ${GLOBAL_ROW}), 0).rgb, uLook[8].rgb, t);
    picture = lookOver(picture, lookPaint(farRock, 0.96 * inside));
    picture = lookOver(picture, lookPaint(lookInk(1.0), mix(${FAR_LIT_TOP}, ${FAR_LIT_FOOT}, t) * inside));
    float span = max(1.0, windowWidth / ${FAR_POINTS}.0);
    float slope = (y1 - y0) / span;
    float edgeD = abs(q.y - farY) / sqrt(1.0 + slope * slope);
    picture = lookOver(picture, lookPaint(lookInk(0.9), ${FAR_EDGE_ALPHA} * lookStroke(edgeD, 1.1)));
  }

  // The sun's reflection: a column that narrows and fades toward the
  // viewer and ripples with the rungs (reflectionAt).
  if (q.y > horizon && q.y < horizon + depth * ${REFLECTION_REACH} && abs(q.x - cx) < radius) {
    float deep = clamp((q.y - horizon) / (depth * ${REFLECTION_REACH}), 0.0, 1.0);
    float f = clamp((q.y - horizon) / depth, 0.0, 1.0);
    float ripple = 0.6 + 0.4 * sin(6.2831853 * (sqrt(f) * ${RUNGS * 2}.0 - uLook[7].z * 2.0));
    float narrow = radius * 0.95 * (1.0 - deep * 0.45);
    float across = max(0.0, 1.0 - abs(q.x - cx) / radius);
    float inside = clamp((narrow - abs(q.x - cx)) / lookPixel() + 0.5, 0.0, 1.0);
    float light = globals.y * pow(1.0 - deep, 1.5) * ripple * across * inside;
    picture = lookOver(picture, lookPaint(lookInk(0.7), light));
  }

  // The grid, rolling toward the viewer, fading into the haze.
  if (q.y >= horizon - 3.0 && q.y <= nearY + 3.0) {
    float f = clamp((q.y - horizon) / depth, 0.0, 1.0);
    float spread = uLook[6].x;
    float rails = uLook[9].x;
    float rungs = uLook[9].y;
    float fan = spread * (${RAIL_FAR} + (${RAIL_NEAR} - ${RAIL_FAR}) * f);
    float at = (q.x - cx) / max(1e-3, fan);
    float k = floor((at + 0.5) * rails + 0.5);
    float railD = 1e4;
    for (float n = -1.0; n <= 1.0; n += 1.0) {
      float kk = clamp(k + n, 0.0, rails);
      float atK = kk / rails - 0.5;
      float slope = atK * spread * (${RAIL_NEAR} - ${RAIL_FAR}) / depth;
      railD = min(railD, abs(q.x - (cx + atK * fan)) / sqrt(1.0 + slope * slope));
    }
    float roll = uLook[7].z;
    float s = sqrt(f) * rungs - roll;
    float rungD = 1e4;
    for (float n = -1.0; n <= 1.0; n += 1.0) {
      float r = clamp(floor(s + 0.5) + n, 0.0, rungs - 1.0);
      float along = (r + roll) / rungs;
      rungD = min(rungD, abs(q.y - (horizon + depth * along * along)));
    }
    float lineD = across ? min(railD, rungD) : railD;
    float flash = uLook[6].y;
    float g = f < 0.35
      ? mix(0.0, 0.35 + flash, f / 0.35)
      : mix(0.35 + flash, 0.8 + flash, (f - 0.35) / 0.65);
    g = clamp(g, 0.0, 1.0);
    vec3 gridInk = lookInk(0.15);
    picture = lookOver(picture, lookPaint(gridInk, 0.25 * g * lookStroke(lineD, 5.0)));
    picture = lookOver(picture, lookPaint(gridInk, g * lookStroke(lineD, 1.2)));
  }

  // The near range: its ridge, point by point from the right.
  float halfWidth = max(1.0, (uLook[1].y - uLook[1].x) * 0.5);
  float points = uLook[9].z;
  float index = (1.0 - (q.x - cx) / halfWidth) * points;
  int j = int(clamp(floor(index), 0.0, 2.0 * points - 1.0));
  vec4 a = texelFetch(uLookData, ivec2(j, 3 * c), 0);
  vec4 b = texelFetch(uLookData, ivec2(j + 1, 3 * c), 0);
  float top = range.x;
  if (q.y >= top - 6.0 && q.y <= horizon + 6.0) {
    if (lookFilled() && q.x <= cx + halfWidth && q.x >= cx - halfWidth) {
      float span = b.x - a.x;
      float ridgeY = abs(span) < 1e-4 ? a.y : mix(a.y, b.y, (q.x - a.x) / span);
      float inside = clamp(min(q.y - ridgeY, horizon - q.y) / lookPixel() + 0.5, 0.0, 1.0);
      float t = lookAlong(q.y, top, horizon);
      vec4 rockTop = vec4(lookInk(0.35), 0.55 * lookOpacity());
      vec4 rock = mix(rockTop, uLook[8], t);
      picture = lookOver(picture, lookPaint(rock.rgb, rock.a * inside));
      // The near range is the body (synthwave.ts).
      lookBody(inside);
    }
    float edgeD = 1e4;
    for (int n = -1; n <= 1; n++) {
      int s0 = clamp(j + n, 0, int(2.0 * points) - 1);
      vec4 e0 = texelFetch(uLookData, ivec2(s0, 3 * c), 0);
      vec4 e1 = texelFetch(uLookData, ivec2(s0 + 1, 3 * c), 0);
      edgeD = min(edgeD, segmentDistance(q, e0.xy, e1.xy));
    }
    float line = uLook[6].z;
    picture = lookOver(picture, lookPaint(ridgeInk(q, horizon, top, 0.0), uLook[6].w * lookStroke(edgeD, line + 3.5)));
    picture = lookOver(picture, lookPaint(ridgeInk(q, horizon, top, 0.25), 0.95 * lookStroke(edgeD, line)));
    for (int n = 0; n <= 1; n++) {
      vec4 held = texelFetch(uLookData, ivec2(j + n, 3 * c), 0);
      if (held.z > ${NOT_HELD / 2}.0) {
        float mark = lookFill(lookBox(q, vec2(held.x - 1.0, held.z - 1.0), vec2(held.x + 1.0, held.z + 1.0), 0.0));
        picture = lookOver(picture, lookPaint(ridgeInk(q, horizon, top, 0.5), 0.85 * mark));
      }
    }
  }

  // The horizon line, across the window: a glow and the line in it.
  if (across) {
    float hd = abs(q.y - horizon);
    picture = lookOver(picture, lookPaint(lookInk(0.9), uLook[7].y * 0.3 * lookStroke(hd, 5.0)));
    picture = lookOver(picture, lookPaint(lookLightInk(0.9, 0.3), uLook[7].y * lookStroke(hd, 1.5)));
  }
  return picture;
}

vec4 sceneColour(vec2 uv) {
  vec2 p = lookPoint(uv);
  vec4 picture = vec4(0.0);
  for (int c = 0; c < 2; c++) {
    picture = synthCopy(p, c, picture);
  }
  return picture;
}
`;

const STAR: readonly [number, number, number] = [1, 1, 1];

const step = (
  reading: ISceneReading,
  state: ISynthwaveState,
  input: IEngineLookInput,
): boolean => {
  const { plot, music, look, bands, window: frame } = reading;
  const falling = readSynthwave(reading, state);
  const data = sizeLookData(input, ACROSS, GLOBAL_ROW + 1);
  data.fill(0);
  const dark = starShare();
  // None by day: a light window is a daytime sky (starShare).
  const stars = starAlpha(music.treble) * dark;
  [0, 1].forEach((copy) => {
    const band = bands[copy];
    const base = 10 + copy * 3;
    if (!band) {
      setLookVector(input, base, 0, 0, 0, -1);
      setLookVector(input, base + 1, 0, 0, 0, 0);
      setLookVector(input, base + 2, 0, 0, 0, 0);
      return;
    }
    const upright = { ...band, flipped: false };
    const { horizon, near, sky, cx, sun, sunY } = synthwaveCopy(
      band,
      bands.length,
      plot,
      frame.height,
      music,
    );
    const mirror = band.flipped ? band.top + band.bottom : -1;
    const tall = rangeHeight(upright);
    const reach = farReach(upright, music.mid);
    if (stars > 0) {
      placeStars(
        music,
        frame.width,
        sky,
        horizon,
        { x: cx, y: sunY, radius: sun * 1.25 },
        (x) => landTopAt(state, x, plot, frame.width, horizon, reach, tall),
        (x, y, size) => {
          pushRectSprite(
            input,
            x,
            mirror >= 0 ? mirror - y : y,
            size,
            size,
            stars,
            STAR,
          );
        },
      );
    }
    let point = 0;
    const ridgeRow = copy * 3 * ACROSS * 4;
    traceRange(state, look.accents, plot, cx, horizon, tall, (x, y, heldY) => {
      data[ridgeRow + point * 4] = x;
      data[ridgeRow + point * 4 + 1] = y;
      data[ridgeRow + point * 4 + 2] = heldY ?? NOT_HELD;
      point += 1;
    });
    let cuts = 0;
    const cutRow = (copy * 3 + 1) * ACROSS * 4;
    sunCuts(sunY, sun, horizon, state.slide, (y, height) => {
      data[cutRow + cuts * 4] = y;
      data[cutRow + cuts * 4 + 1] = height;
      cuts += 1;
    });
    const farRow = (copy * 3 + 2) * ACROSS * 4;
    let farTop = horizon;
    for (let at = 0; at <= FAR_POINTS; at += 1) {
      const y = horizon - reach.low - reach.tall * state.far[at];
      data[farRow + at * 4] = y;
      farTop = Math.min(farTop, y);
    }
    setLookVector(input, base, horizon, near, sky, mirror);
    setLookVector(input, base + 1, cx, sunY, sun, cuts);
    setLookVector(input, base + 2, horizon - tall, tall, 1, farTop);
  });
  const floor = windowFloor();
  // A fraction of the darkening on a light window (floorDarkening): taken
  // toward black there the range was a grey band.
  const keep = 1 - floorDarkening(NEAR_ROCK_DARKER);
  const farKeep = 1 - floorDarkening(FAR_ROCK_DARKER);
  const globalRow = GLOBAL_ROW * ACROSS * 4;
  data[globalRow] = (floor[0] * farKeep) / 255;
  data[globalRow + 1] = (floor[1] * farKeep) / 255;
  data[globalRow + 2] = (floor[2] * farKeep) / 255;
  data[globalRow + 4] = skyGlowAlpha(music.energy, dark);
  data[globalRow + 5] = reflectionAlpha(music.energy, dark);
  setLookVector(
    input,
    6,
    railSpread(frame.width),
    gridFlash(music.pulse),
    look.filled ? 1.6 : look.lineWidth,
    ridgeGlowAlpha(music.pulse, reading.glow),
  );
  setLookVector(
    input,
    7,
    sunGlowAlpha(music.pulse, reading.glow),
    horizonAlpha(music.pulse),
    state.roll % 1,
    sunGlowReach(music.pulse),
  );
  setLookVector(
    input,
    8,
    (floor[0] * keep) / 255,
    (floor[1] * keep) / 255,
    (floor[2] * keep) / 255,
    0.95 * look.opacity,
  );
  setLookVector(input, 9, RAILS, RUNGS, RANGE_POINTS, frame.width);
  input.bloom = 0;
  return falling && look.accents;
};

const synthwaveLook: IEngineLook<ISynthwaveState> = {
  glsl: GLSL,
  stateOf: (scene) => scene.synthwave,
  step,
};

export default synthwaveLook;
