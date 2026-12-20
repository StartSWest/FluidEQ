/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IGraphFinish, TBodyCut } from 'common/graphFinish';
import { setAlpha } from './liveTraceStyle';
import type { IFinishFrame } from './graphFinishState';
import { isLightWindow } from '../utils/windowSide';

/**
 * A look's finish, painted on each copy of the figure in its scene space
 * (`graphFinish.ts`, advanced once a frame by `graphFinishState.ts`): the
 * beat's flare, the light on the body, the cut, and the particles.
 *
 * Every layer is one fill or one stroke through the figure's own clip -
 * never a filter, never a canvas of its own, never a shadow: a filter over
 * a shape that changes every frame re-rasterises its whole region every
 * frame (the lit peaks' note in `liveTracePresentation.ts`).
 */

interface IPlotBox {
  left: number;
  right: number;
}

/**
 * The tile a cut is made with: opaque where the body is taken away, clear
 * where it stays. Drawn once per cut and size at the display's own pixels,
 * and printed with `destination-out`, so one fill of the figure cuts all of
 * it whatever paint, texture or gradient lies in it.
 *
 * `across` is the tile's width: the cell's own pitch on a figure that is
 * one body (a square grid), a column's width on a form made of columns, so
 * each lamp or pixel sits in the middle of its bar instead of a grid
 * cutting the bars into halves.
 */
const tiles = new Map<string, HTMLCanvasElement>();

const cutTile = (
  cut: Exclude<TBodyCut, 'none' | 'strata'>,
  pitch: number,
  across: number,
): HTMLCanvasElement | undefined => {
  const width = cut === 'segments' ? 1 : across;
  const key = `${cut}:${pitch}:${width}`;
  const known = tiles.get(key);
  if (known) {
    return known;
  }
  const tile = document.createElement('canvas');
  tile.width = width;
  tile.height = pitch;
  const paint = tile.getContext('2d');
  if (!paint) {
    return undefined;
  }
  // A quarter of the pitch, never under a pixel: at nine pixels a two-pixel
  // gap and a seven-pixel lamp, a real LED bar's proportion.
  const gap = Math.max(1, Math.round(pitch * 0.24));
  paint.fillStyle = '#000';
  paint.fillRect(0, 0, width, pitch);
  paint.globalCompositeOperation = 'destination-out';
  if (cut === 'segments') {
    paint.fillRect(0, gap, width, pitch - gap);
  } else if (cut === 'pixels') {
    const side = Math.min(pitch, width) - gap;
    paint.fillRect((width - side) / 2, gap, side, pitch - gap);
  } else {
    const radius = (Math.min(pitch, width) - gap) / 2;
    paint.beginPath();
    paint.arc(width / 2, gap + (pitch - gap) / 2, radius, 0, Math.PI * 2);
    paint.fill();
  }
  tiles.set(key, tile);
  return tile;
};

/**
 * Where the pattern starts so its rows stand on the floor on whole display
 * pixels: the user-space point that lands on the nearest device pixel to
 * (`x`, `y`) under the current transform, whatever the wave's height,
 * mirror and the display's scale make of it.
 */
const snapped = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
): { x: number; y: number; ratioX: number; ratioY: number } => {
  const m = context.getTransform();
  const deviceX = m.a * x + m.e;
  const deviceY = m.d * y + m.f;
  return {
    x: x + (Math.round(deviceX) - deviceX) / (m.a || 1),
    y: y + (Math.round(deviceY) - deviceY) / (m.d || 1),
    ratioX: m.a || 1,
    ratioY: m.d || 1,
  };
};

/** A form made of columns: where the first starts and how wide each is. */
export interface IFinishColumns {
  left: number;
  stride: number;
}

const cutBody = (
  context: CanvasRenderingContext2D,
  finish: IGraphFinish,
  figure: Path2D,
  plot: IPlotBox,
  base: number,
  top: number,
  columns: IFinishColumns | undefined,
) => {
  if (finish.cut === 'strata') {
    // Ruled with relief: a dark line, and a light one a pixel under it, as
    // the rules between the window's own sections are drawn (`ui-work.md`).
    const origin = snapped(context, plot.left, base);
    const pitch = finish.cutSize;
    const pixel = 1 / Math.abs(origin.ratioY);
    const rules = new Path2D();
    const lights = new Path2D();
    // Up from the floor to the plot's top, one rule a pitch.
    for (let row = origin.y - pitch; row > top - pitch; row -= pitch) {
      rules.rect(plot.left, row, plot.right - plot.left, pixel);
      lights.rect(plot.left, row + pixel, plot.right - plot.left, pixel);
    }
    context.save();
    context.clip(figure);
    context.fillStyle = isLightWindow()
      ? 'rgba(0,0,0,0.28)'
      : 'rgba(0,0,0,0.5)';
    context.fill(rules);
    context.fillStyle = 'rgba(255,255,255,0.2)';
    context.fill(lights);
    context.restore();
    return;
  }
  if (finish.cut === 'none') {
    return;
  }
  const origin = snapped(context, columns ? columns.left : plot.left, base);
  const scaleY = Math.abs(origin.ratioY);
  const devicePitch = Math.max(3, Math.round(finish.cutSize * scaleY));
  // A column's exact width in device pixels, drawn on the nearest whole
  // number and stretched back, so the twentieth lamp is as centred in its
  // bar as the first.
  const exactAcross = columns
    ? columns.stride * Math.abs(origin.ratioX)
    : devicePitch;
  const across = Math.max(2, Math.round(exactAcross));
  const tile = cutTile(finish.cut, devicePitch, across);
  const pattern = tile && context.createPattern(tile, 'repeat');
  if (!pattern) {
    return;
  }
  // Tile pixels are device pixels: undo the transform's scale, keep its
  // sign so a mirrored figure's cells stand on its own floor.
  pattern.setTransform(
    new DOMMatrix()
      .translate(columns ? columns.left : origin.x, origin.y)
      .scale(exactAcross / across / origin.ratioX, 1 / origin.ratioY),
  );
  context.save();
  context.globalCompositeOperation = 'destination-out';
  context.globalAlpha = 1;
  context.fillStyle = pattern;
  context.fill(figure);
  context.restore();
};

/**
 * The light on the body. Each finish shades the floor, which gives the
 * figure volume; glass adds a lit rim inside its edge and a gloss from
 * above, satin a soft rim, sheen a band of light the music carries across.
 */
const lightBody = (
  context: CanvasRenderingContext2D,
  finish: IGraphFinish,
  frame: IFinishFrame,
  figure: Path2D,
  plot: IPlotBox,
  base: number,
  top: number,
  opacity: number,
) => {
  if (finish.finish === 'flat') {
    return;
  }
  const light = isLightWindow();
  const width = plot.right - plot.left;
  const span = base - top;
  context.save();
  context.clip(figure);
  // The floor in shadow, deepest at the floor itself.
  const shade = context.createLinearGradient(0, top + span * 0.3, 0, base);
  const deep = { glass: 0.34, satin: 0.44, sheen: 0.38 }[finish.finish];
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(1, `rgba(0,0,0,${light ? deep * 0.6 : deep})`);
  setAlpha(context, opacity);
  context.fillStyle = shade;
  context.fillRect(plot.left, Math.min(top, base), width, Math.abs(span));
  if (finish.finish === 'glass') {
    // A gloss from above: the tall bands catch it, the low ones do not.
    const gloss = context.createLinearGradient(0, top, 0, top + span * 0.5);
    gloss.addColorStop(0, 'rgba(255,255,255,0.26)');
    gloss.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gloss;
    context.fillRect(plot.left, Math.min(top, base), width, Math.abs(span));
  }
  if (finish.finish === 'sheen') {
    // A band of light leaning back, carried across by the music: the ramp
    // runs across the band, so its lines lean a third off the vertical.
    const at = plot.left + width * frame.sheen;
    const band = context.createLinearGradient(
      at - 80,
      base,
      at + 80,
      base - 54,
    );
    band.addColorStop(0, 'rgba(255,255,255,0)');
    band.addColorStop(0.5, `rgba(255,255,255,${light ? 0.3 : 0.36})`);
    band.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = band;
    context.fillRect(plot.left, Math.min(top, base), width, Math.abs(span));
  }
  // The rim: a stroke straddles its path, and the clip keeps the inner
  // half, so twice the width leaves exactly the rim inside the edge.
  context.lineJoin = 'round';
  context.strokeStyle = '#fff';
  if (finish.finish === 'glass') {
    // Narrow bars are mostly rim: kept thin, or a bar eight pixels wide
    // turned white from edge to edge.
    setAlpha(context, opacity * 0.1);
    context.lineWidth = 6;
    context.stroke(figure);
    setAlpha(context, opacity * (light ? 0.42 : 0.34));
    context.lineWidth = 1.4;
    context.stroke(figure);
  } else {
    setAlpha(context, opacity * 0.08);
    context.lineWidth = finish.finish === 'satin' ? 10 : 4;
    context.stroke(figure);
  }
  context.restore();
};

/** The body's flare on the beat, in its own colours, light added to light. */
const flareFigure = (
  context: CanvasRenderingContext2D,
  frame: IFinishFrame,
  figure: Path2D,
  isFilled: boolean,
  paint: string | CanvasGradient,
  opacity: number,
  strokeWidth: number,
) => {
  if (frame.flare <= 0.002) {
    return;
  }
  context.save();
  context.globalCompositeOperation = 'lighter';
  setAlpha(context, opacity * frame.flare * (isFilled ? 0.55 : 0.8));
  if (isFilled) {
    context.fillStyle = paint;
    context.fill(figure);
  } else {
    context.strokeStyle = paint;
    context.lineJoin = 'round';
    context.lineCap = 'round';
    context.lineWidth = strokeWidth * (1 + frame.flare);
    context.stroke(figure);
  }
  context.restore();
};

export interface IPaintFinishBodyInput {
  context: CanvasRenderingContext2D;
  finish: IGraphFinish;
  frame: IFinishFrame;
  figure: Path2D;
  /** Whether the form has a body here: cut and light need one. */
  hasBody: boolean;
  isFilled: boolean;
  paint: string | CanvasGradient;
  opacity: number;
  strokeWidth: number;
  plot: IPlotBox;
  base: number;
  top: number;
  /** The columns of a form made of them, for the cut to sit in. */
  columns: IFinishColumns | undefined;
}

/**
 * The finish on one copy of the figure, after its body and texture and
 * before its outline: flare, light, then the cut, so the cut takes the light
 * with it.
 */
export const paintFinishBody = ({
  context,
  finish,
  frame,
  figure,
  hasBody,
  isFilled,
  paint,
  opacity,
  strokeWidth,
  plot,
  base,
  top,
  columns,
}: IPaintFinishBodyInput) => {
  const bodied = hasBody && isFilled;
  flareFigure(context, frame, figure, bodied, paint, opacity, strokeWidth);
  if (bodied) {
    lightBody(context, finish, frame, figure, plot, base, top, opacity);
    cutBody(context, finish, figure, plot, base, top, columns);
  }
};

/** How bright a particle is as it lives: in quickly, out slowly. */
const lifeLight = (age: number, life: number): number => {
  const left = 1 - age / Math.max(0.001, life);
  const rise = Math.min(1, age / 0.08);
  return Math.max(0, Math.min(rise, left * 1.6));
};

/** Four strengths of light, so the air is four fills, not one per particle. */
const BUCKETS = 4;

/**
 * The particles in the air over one copy of the figure, in the look's own
 * paint: its gradient colours a spark by the height it has reached.
 */
export const paintFinishParticles = ({
  context,
  frame,
  paint,
  opacity,
}: {
  context: CanvasRenderingContext2D;
  frame: IFinishFrame;
  paint: string | CanvasGradient;
  opacity: number;
}) => {
  if (frame.kind === 'none' || frame.particles.length === 0) {
    return;
  }
  const groups = Array.from({ length: BUCKETS }, () => new Path2D());
  const cores = frame.kind === 'sparks' ? new Path2D() : undefined;
  frame.particles.forEach((one) => {
    const strength = lifeLight(one.age, one.life);
    if (strength <= 0.02) {
      return;
    }
    const group = groups[Math.min(BUCKETS - 1, Math.floor(strength * BUCKETS))];
    if (frame.kind === 'sparks') {
      // A streak behind it, as long as it is fast.
      const tailX = one.x - one.vx * 0.03;
      const tailY = one.y - one.vy * 0.03;
      group.moveTo(one.x, one.y);
      group.lineTo(tailX, tailY);
      if (cores && strength > 0.5) {
        cores.moveTo(one.x, one.y);
        cores.lineTo((one.x + tailX) / 2, (one.y + tailY) / 2);
      }
    } else if (frame.kind === 'motes') {
      group.moveTo(one.x + one.size, one.y);
      group.arc(one.x, one.y, one.size, 0, Math.PI * 2);
    } else {
      // A flake: a small four-pointed star.
      const s = one.size;
      const k = s * 0.32;
      group.moveTo(one.x, one.y - s);
      group.lineTo(one.x + k, one.y - k);
      group.lineTo(one.x + s, one.y);
      group.lineTo(one.x + k, one.y + k);
      group.lineTo(one.x, one.y + s);
      group.lineTo(one.x - k, one.y + k);
      group.lineTo(one.x - s, one.y);
      group.lineTo(one.x - k, one.y - k);
      group.closePath();
    }
  });
  context.save();
  context.lineCap = 'round';
  groups.forEach((group, index) => {
    const strength = (index + 1) / BUCKETS;
    setAlpha(context, opacity * strength);
    if (frame.kind === 'sparks') {
      context.strokeStyle = paint;
      context.lineWidth = 1.8;
      context.stroke(group);
    } else {
      context.fillStyle = paint;
      context.fill(group);
    }
  });
  if (cores && !isLightWindow()) {
    // A white-hot core in the brightest sparks, where a dark window can show it.
    setAlpha(context, opacity * 0.75);
    context.strokeStyle = '#fff';
    context.lineWidth = 0.9;
    context.stroke(cores);
  }
  context.restore();
};
