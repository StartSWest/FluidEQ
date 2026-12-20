/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IAnalysisBand } from '../analysis/analysisFrame';
import {
  starShare,
  inkAt,
  lightInkAt,
  rampAlong,
  type ISceneDrawn,
  type ISceneFrame,
} from './sceneFrame';
import { floorInk } from '../../utils/windowInk';
import {
  FAR_EDGE_ALPHA,
  FAR_LIT_FOOT,
  FAR_LIT_TOP,
  FAR_ROCK_DARKER,
  NEAR_ROCK_DARKER,
  RAILS,
  RAIL_FAR,
  RAIL_NEAR,
  RUNGS,
  farReach,
  farTopAt,
  gridFlash,
  horizonAlpha,
  landTopAt,
  placeStars,
  railSpread,
  rangeHeight,
  readSynthwave,
  REFLECTION_REACH,
  reflectionAlpha,
  reflectionAt,
  ridgeGlowAlpha,
  skyGlowAlpha,
  starAlpha,
  sunCuts,
  sunGlowAlpha,
  sunGlowReach,
  synthwaveCopy,
  traceRange,
  type ISynthwaveState,
} from './synthwaveLayout';

export { createSynthwaveState, type ISynthwaveState } from './synthwaveLayout';

/**
 * SYNTHWAVE on the page: a neon grid rolling to a horizon under a striped
 * sun, with a dusk sky, a far range in front of the sun's foot and the
 * spectrum as a near range mirrored from the middle. The layout, and what
 * the music moves, is `synthwaveLayout.ts`'s, which the engine paints from
 * too (`engineLooks/synthwaveLook.ts`).
 *
 * The grid, the sky, the stars and the far range are scenery and reach the
 * edges of the window at any height setting; the near range is the figure
 * and answers the slider.
 *
 * The style editor: Colour by edges the near range from the bass at its sides
 * to the treble in its middle, up from the horizon, or in one colour; Outline leaves it as its
 * neon ridge alone at the line width; Opacity is how solid its rock is; Lit
 * peaks leaves the ridge of a moment ago dotted over it; Glow opens the
 * sun's and the ridge's light. The range is one figure, so Pieces and Gap
 * have nothing here to move.
 */

const drawSky = (
  frame: ISceneFrame,
  sky: number,
  horizon: number,
  near: number,
) => {
  const { context, colours, music, window } = frame;
  const alpha = skyGlowAlpha(music.energy, starShare());
  const up = context.createLinearGradient(0, sky, 0, horizon);
  up.addColorStop(0, inkAt(colours, 1, 0));
  up.addColorStop(0.4, inkAt(colours, 1, alpha * 0.25));
  up.addColorStop(1, inkAt(colours, 1, alpha));
  context.fillStyle = up;
  context.fillRect(0, sky, window.width, horizon - sky);
  // The floor holds the dusk's light for its first stretch.
  const down = context.createLinearGradient(0, horizon, 0, near);
  down.addColorStop(0, inkAt(colours, 1, alpha * 0.6));
  down.addColorStop(0.35, inkAt(colours, 1, alpha * 0.12));
  down.addColorStop(1, inkAt(colours, 1, 0));
  context.fillStyle = down;
  context.fillRect(0, horizon, window.width, near - horizon);
};

const drawSun = (
  frame: ISceneFrame,
  state: ISynthwaveState,
  cx: number,
  sunY: number,
  radius: number,
  horizon: number,
) => {
  const { context, colours, music } = frame;
  // Its glow first, which the beat opens a little, so the disc sits in it.
  const reach = radius * sunGlowReach(music.pulse);
  const glow = context.createRadialGradient(
    cx,
    sunY,
    radius * 0.8,
    cx,
    sunY,
    reach,
  );
  glow.addColorStop(
    0,
    inkAt(colours, 0.85, sunGlowAlpha(music.pulse, frame.glow)),
  );
  glow.addColorStop(1, inkAt(colours, 0.85, 0));
  context.save();
  context.beginPath();
  context.rect(0, sunY - reach, frame.window.width, horizon - (sunY - reach));
  context.clip();
  context.fillStyle = glow;
  context.beginPath();
  context.arc(cx, sunY, reach, 0, Math.PI * 2);
  context.fill();
  context.restore();
  // The disc down to the horizon, with its cuts taken out of it.
  context.save();
  const clip = new Path2D();
  clip.rect(cx - radius, sunY - radius, radius * 2, horizon - (sunY - radius));
  sunCuts(sunY, radius, horizon, state.slide, (y, height) => {
    clip.rect(cx - radius, y, radius * 2, height);
  });
  // Even-odd: each cut is a hole in the disc's rectangle.
  context.clip(clip, 'evenodd');
  const face = context.createLinearGradient(0, sunY - radius, 0, sunY + radius);
  // Pale at its crown, the window's far colour at its foot.
  face.addColorStop(0, lightInkAt(colours, 0, 0.6, 1));
  face.addColorStop(1, inkAt(colours, 1, 1));
  context.fillStyle = face;
  context.beginPath();
  context.arc(cx, sunY, radius, 0, Math.PI * 2);
  context.fill();
  context.restore();
};

const drawFarRange = (
  frame: ISceneFrame,
  band: IAnalysisBand,
  state: ISynthwaveState,
  horizon: number,
) => {
  const { context, colours, window, music } = frame;
  const reach = farReach(band, music.mid);
  const ridge = new Path2D();
  const steps = Math.max(24, Math.round(window.width / 8));
  for (let step = 0; step <= steps; step += 1) {
    const x = (step / steps) * window.width;
    const y = farTopAt(state, x, window.width, horizon, reach);
    if (step === 0) {
      ridge.moveTo(x, y);
    } else {
      ridge.lineTo(x, y);
    }
  }
  const rock = new Path2D(ridge);
  rock.lineTo(window.width, horizon);
  rock.lineTo(0, horizon);
  rock.closePath();
  const top = horizon - reach.low - reach.tall;
  const fill = context.createLinearGradient(0, top, 0, horizon);
  fill.addColorStop(0, floorInk(0.96, FAR_ROCK_DARKER));
  fill.addColorStop(1, floorInk(0.96, NEAR_ROCK_DARKER));
  context.fillStyle = fill;
  context.fill(rock);
  // The dusk catching its slopes, strongest at the foot.
  const lit = context.createLinearGradient(0, top, 0, horizon);
  lit.addColorStop(0, inkAt(colours, 1, FAR_LIT_TOP));
  lit.addColorStop(1, inkAt(colours, 1, FAR_LIT_FOOT));
  context.fillStyle = lit;
  context.fill(rock);
  context.save();
  context.lineJoin = 'round';
  context.strokeStyle = inkAt(colours, 0.9, FAR_EDGE_ALPHA);
  context.lineWidth = 1.1;
  context.stroke(ridge);
  context.restore();
};

const drawReflection = (
  frame: ISceneFrame,
  state: ISynthwaveState,
  cx: number,
  radius: number,
  horizon: number,
  near: number,
) => {
  const { context, colours, music } = frame;
  const alpha = reflectionAlpha(music.energy, starShare());
  // Brightest under the sun's middle and gone at its sides; laid in strips
  // two pixels tall, each at its own light and width.
  const across = context.createLinearGradient(cx - radius, 0, cx + radius, 0);
  across.addColorStop(0, inkAt(colours, 0.7, 0));
  across.addColorStop(0.5, inkAt(colours, 0.7, alpha));
  across.addColorStop(1, inkAt(colours, 0.7, 0));
  const reach = horizon + (near - horizon) * REFLECTION_REACH;
  context.save();
  context.fillStyle = across;
  for (let y = horizon; y < reach; y += 2) {
    const { light, half } = reflectionAt(y + 1, horizon, near, state.roll);
    context.globalAlpha = light;
    context.fillRect(cx - radius * half, y, radius * half * 2, 2);
  }
  context.restore();
};

const drawGrid = (
  frame: ISceneFrame,
  horizon: number,
  bottom: number,
  cx: number,
  roll: number,
) => {
  const { context, window, colours, music } = frame;
  const rails = new Path2D();
  const spread = railSpread(window.width);
  for (let rail = 0; rail <= RAILS; rail += 1) {
    const at = rail / RAILS - 0.5;
    rails.moveTo(cx + at * spread * RAIL_FAR, horizon);
    rails.lineTo(cx + at * spread * RAIL_NEAR, bottom);
  }
  const rungs = new Path2D();
  const depth = bottom - horizon;
  for (let rung = 0; rung < RUNGS; rung += 1) {
    // Evenly spaced in depth, projected: close at the horizon.
    const along = (rung + (roll % 1)) / RUNGS;
    const y = horizon + depth * along * along;
    rungs.moveTo(0, y);
    rungs.lineTo(window.width, y);
  }
  const flash = gridFlash(music.pulse);
  // Fading toward the horizon, so the far grid dissolves into the haze.
  const ink = context.createLinearGradient(0, horizon, 0, bottom);
  ink.addColorStop(0, inkAt(colours, 0.15, 0));
  ink.addColorStop(0.35, inkAt(colours, 0.15, 0.35 + flash));
  ink.addColorStop(1, inkAt(colours, 0.15, 0.8 + flash));
  context.save();
  context.lineCap = 'round';
  context.strokeStyle = ink;
  context.globalAlpha = 0.25;
  context.lineWidth = 5;
  context.stroke(rails);
  context.stroke(rungs);
  context.globalAlpha = 1;
  context.lineWidth = 1.2;
  context.stroke(rails);
  context.stroke(rungs);
  context.restore();
};

/** The near ridge's paint, as Colour by says. */
const ridgeInk = (
  frame: ISceneFrame,
  horizon: number,
  top: number,
  whiten: number,
  alpha: number,
): string | CanvasGradient => {
  const { context, colours, look, plot } = frame;
  if (look.ink === 'flat') {
    return lightInkAt(colours, 0.5, whiten, alpha);
  }
  if (look.ink === 'frequency') {
    const out = context.createLinearGradient(plot.left, 0, plot.right, 0);
    const stops = 16;
    for (let stop = 0; stop <= stops; stop += 1) {
      const at = stop / stops;
      out.addColorStop(
        at,
        lightInkAt(colours, 1 - Math.abs(at * 2 - 1), whiten, alpha),
      );
    }
    return out;
  }
  return rampAlong(context, colours, [0, horizon], [0, top], whiten, alpha);
};

/** The spectrum as the near range, mirrored from the middle. */
const drawNearRange = (
  frame: ISceneFrame,
  band: IAnalysisBand,
  horizon: number,
  cx: number,
  state: ISynthwaveState,
  body: Path2D | undefined,
) => {
  const { context, plot, music, look } = frame;
  const tall = rangeHeight(band);
  const ridge: [number, number][] = [];
  const held = new Path2D();
  traceRange(state, look.accents, plot, cx, horizon, tall, (x, y, heldY) => {
    ridge.push([x, y]);
    if (heldY !== undefined) {
      held.rect(x - 1, heldY - 1, 2, 2);
    }
  });
  const edge = new Path2D();
  ridge.forEach(([x, y], index) => {
    if (index === 0) {
      edge.moveTo(x, y);
    } else {
      edge.lineTo(x, y);
    }
  });
  const top = horizon - tall;
  if (look.filled) {
    const mountains = new Path2D(edge);
    mountains.lineTo(ridge[ridge.length - 1][0], horizon);
    mountains.lineTo(ridge[0][0], horizon);
    mountains.closePath();
    // Dark inside, the window's own floor, so it stands in front of all.
    const rock = context.createLinearGradient(0, top, 0, horizon);
    rock.addColorStop(0, inkAt(frame.colours, 0.35, 0.55 * look.opacity));
    rock.addColorStop(1, floorInk(0.95 * look.opacity, NEAR_ROCK_DARKER));
    context.fillStyle = rock;
    context.fill(mountains);
    body?.addPath(mountains);
  }
  context.save();
  context.lineJoin = 'round';
  const line = look.filled ? 1.6 : look.lineWidth;
  context.strokeStyle = ridgeInk(
    frame,
    horizon,
    top,
    0,
    ridgeGlowAlpha(music.pulse, frame.glow),
  );
  context.lineWidth = line + 3.5;
  context.stroke(edge);
  context.strokeStyle = ridgeInk(frame, horizon, top, 0.25, 0.95);
  context.lineWidth = line;
  context.stroke(edge);
  context.fillStyle = ridgeInk(frame, horizon, top, 0.5, 0.85);
  context.fill(held);
  context.restore();
};

const drawHorizon = (frame: ISceneFrame, horizon: number) => {
  const { context, colours, music, window } = frame;
  const alpha = horizonAlpha(music.pulse);
  context.save();
  context.strokeStyle = inkAt(colours, 0.9, alpha * 0.3);
  context.lineWidth = 5;
  context.beginPath();
  context.moveTo(0, horizon);
  context.lineTo(window.width, horizon);
  context.stroke();
  context.strokeStyle = lightInkAt(colours, 0.9, 0.3, alpha);
  context.lineWidth = 1.5;
  context.stroke();
  context.restore();
};

export const drawSynthwave = (
  frame: ISceneFrame,
  state: ISynthwaveState,
): ISceneDrawn => {
  const { context, plot, music, window, bands } = frame;
  const falling = readSynthwave(frame, state);
  const body = frame.look.textured ? new Path2D() : undefined;
  bands.forEach((band) => {
    // Upside down, the whole picture is: drawn the right way up in a mirror
    // about the band's middle, rather than every part learning to hang.
    context.save();
    if (band.flipped) {
      context.translate(0, band.top + band.bottom);
      context.scale(1, -1);
    }
    const upright: IAnalysisBand = { ...band, flipped: false };
    const { horizon, near, sky, cx, sun, sunY } = synthwaveCopy(
      band,
      bands.length,
      plot,
      window.height,
      music,
    );
    const reach = farReach(upright, music.mid);
    drawSky(frame, sky, horizon, near);
    if (starShare() > 0) {
      const stars = new Path2D();
      placeStars(
        music,
        window.width,
        sky,
        horizon,
        { x: cx, y: sunY, radius: sun * 1.25 },
        (x) =>
          landTopAt(
            state,
            x,
            plot,
            window.width,
            horizon,
            reach,
            rangeHeight(upright),
          ),
        (x, y, size) => stars.rect(x - size / 2, y - size / 2, size, size),
      );
      context.fillStyle = `rgba(255, 255, 255, ${starAlpha(music.treble).toFixed(3)})`;
      context.fill(stars);
    }
    drawSun(frame, state, cx, sunY, sun, horizon);
    drawFarRange(frame, upright, state, horizon);
    drawReflection(frame, state, cx, sun, horizon, near);
    drawGrid(frame, horizon, near, cx, state.roll);
    // The body is gathered in the mirror's own space, so it is drawn back
    // through the same flip it was built in.
    const copyBody = body ? new Path2D() : undefined;
    drawNearRange(frame, upright, horizon, cx, state, copyBody);
    drawHorizon(frame, horizon);
    context.restore();
    if (body && copyBody) {
      body.addPath(
        copyBody,
        band.flipped
          ? new DOMMatrix([1, 0, 0, -1, 0, band.top + band.bottom])
          : undefined,
      );
    }
  });
  // The floor rolls and the cuts slide with the music; the listener keeps
  // the loop awake while it plays (`hearMusic`), and a held ridge still
  // settling does the same.
  return { moving: falling && frame.look.accents, body };
};
