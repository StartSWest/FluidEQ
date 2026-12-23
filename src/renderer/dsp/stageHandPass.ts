/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TLayoutHand } from '../../common/lookPackLayout';
import { drawnInkOf } from '../store/stageSides';
import { readInk } from '../utils/theme';
import { inWindowInk } from '../utils/windowInkScope';
import { LED, ledPattern, stageHandOf, type IStageHand } from './stageHand';

/**
 * EVERY STAGE'S PICTURE, BY THE WORN DEVICE'S HAND. Each graph of the DSP
 * paints itself as it always has; what it drew is then read once, light by
 * light, and shown on the device's own display. So a desk is a panel of
 * lights on every page, and a page written next year is too, with no drawing
 * of its own to write.
 *
 * Two things are never turned into lights: words, which could not be read,
 * and what the hand holds (`crisp`): a band's handle has to be seen where it
 * is.
 */
type TDraw = (to: CanvasRenderingContext2D) => void;

interface IPass {
  /** What was asked for on each context this picture is put together from. */
  held: Map<CanvasRenderingContext2D, TDraw[]>;
  /** The contexts drawn on in this frame, whose old words are gone. */
  touched: Set<CanvasRenderingContext2D>;
}

/** A layer kept from frame to frame keeps its words with it. */
const passes = new WeakMap<Element, IPass['held']>();
let active: IPass | undefined;

const hold = (from: CanvasRenderingContext2D, draw: TDraw) => {
  if (!active) {
    return;
  }
  if (!active.touched.has(from)) {
    active.touched.add(from);
    active.held.set(from, []);
  }
  const at = from.getTransform();
  active.held.get(from)?.push((to) => {
    to.save();
    to.setTransform(at);
    draw(to);
    to.restore();
  });
};

/** Draws something of a picture that no device turns into its own marks: a handle. */
export const crisp = (from: CanvasRenderingContext2D, draw: TDraw): void => {
  if (active) {
    hold(from, draw);
  } else {
    draw(from);
  }
};

/** Words asked for while a picture is painted, kept as they were asked for. */
const holdText = function holdText(
  this: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
) {
  const { font, fillStyle, textAlign, textBaseline, globalAlpha } = this;
  hold(this, (to) => {
    Object.assign(to, { font, textAlign, textBaseline });
    // Off whatever the device drew there: a word among lights or strokes
    // could not be read.
    const size = to.measureText(text);
    to.clearRect(
      x - size.actualBoundingBoxLeft - 2,
      y - size.actualBoundingBoxAscent - 1,
      size.actualBoundingBoxLeft + size.actualBoundingBoxRight + 4,
      size.actualBoundingBoxAscent + size.actualBoundingBoxDescent + 2,
    );
    Object.assign(to, { fillStyle, globalAlpha });
    to.fillText(text, x, y);
  });
};

/** Canvases that never reach the page, kept for the next frame's work. */
const layers = new Map<string, HTMLCanvasElement>();

const layer = (
  name: string,
  width: number,
  height: number,
): CanvasRenderingContext2D | null => {
  const canvas = layers.get(name) ?? document.createElement('canvas');
  layers.set(name, canvas);
  // Setting a size empties it too.
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas.getContext('2d');
};

/** How often a picture is laid on its own alpha to leave only its lines. */
const LINE_CUTS = 3;

/**
 * A picture taken apart by how solid its marks are: what is nearly opaque is
 * a line, the rest is a surface.
 */
const takenApart = (canvas: HTMLCanvasElement) => {
  const { width, height } = canvas;
  const lines = layer('lines', width, height);
  const surfaces = layer('surfaces', width, height);
  if (!lines || !surfaces) {
    return undefined;
  }
  lines.drawImage(canvas, 0, 0);
  lines.globalCompositeOperation = 'destination-in';
  for (let cut = 0; cut < LINE_CUTS; cut += 1) {
    lines.drawImage(canvas, 0, 0);
  }
  surfaces.drawImage(canvas, 0, 0);
  surfaces.globalCompositeOperation = 'destination-out';
  surfaces.drawImage(lines.canvas, 0, 0);
  return { lines, surfaces };
};

/** Lays a layer on itself: every pass takes its marks nearer to solid. */
const strengthen = (to: CanvasRenderingContext2D, passes: number) => {
  for (let pass = 0; pass < passes; pass += 1) {
    to.drawImage(to.canvas, 0, 0);
  }
};

/**
 * A picture made as small as a panel has lights, one pixel for each. Down by
 * halves: in one step a mark either filled its light or fell between two.
 */
const asLights = (
  name: string,
  picture: HTMLCanvasElement,
  { width, height }: { width: number; height: number },
  columns: number,
  rows: number,
): CanvasRenderingContext2D | null => {
  let from = picture;
  let taken = { width, height };
  for (let step = 1; taken.width > columns * 2; step += 1) {
    const size = {
      width: Math.max(columns, taken.width / 2),
      height: Math.max(rows, taken.height / 2),
    };
    const half = layer(`${name}-${step}`, size.width, size.height);
    if (!half) {
      return null;
    }
    const { width: wide, height: tall } = half.canvas;
    half.drawImage(from, 0, 0, taken.width, taken.height, 0, 0, wide, tall);
    from = half.canvas;
    taken = { width: wide, height: tall };
  }
  const lights = layer(name, columns, rows);
  lights?.drawImage(from, 0, 0, taken.width, taken.height, 0, 0, columns, rows);
  return lights;
};

/** How far a line's share of a light is taken to all of it. */
const LINE_PASSES = 4;
const SURFACE_PASSES = 1;

/**
 * A line on a panel is one light high. Where it runs between two rows it lit
 * both by half: the lower of a pair goes out, and a taller run, an upright
 * mark, keeps its lights.
 */
const oneLightHigh = (lines: CanvasRenderingContext2D) => {
  const { width, height } = lines.canvas;
  const below = layer('lights-below', width, height);
  if (!below) {
    return;
  }
  below.drawImage(lines.canvas, 0, 1);
  below.globalCompositeOperation = 'destination-out';
  below.drawImage(lines.canvas, 0, 2);
  lines.globalCompositeOperation = 'destination-out';
  lines.drawImage(below.canvas, 0, 0);
  lines.globalCompositeOperation = 'source-over';
};

const toLights = (
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
) => {
  const ratio = canvas.width / Math.max(1, canvas.clientWidth);
  const columns = Math.floor(canvas.width / ratio / LED.width);
  const rows = Math.floor(canvas.height / ratio / LED.height);
  if (columns < 1 || rows < 1) {
    return;
  }
  const size = {
    width: columns * LED.width * ratio,
    height: rows * LED.height * ratio,
  };
  const parts = takenApart(canvas);
  const small =
    parts &&
    asLights('light-surfaces', parts.surfaces.canvas, size, columns, rows);
  const lines =
    parts && asLights('light-lines', parts.lines.canvas, size, columns, rows);
  if (!small || !lines) {
    return;
  }
  strengthen(small, SURFACE_PASSES);
  // By its own alpha first, so what only brushes a light does not light it.
  lines.globalCompositeOperation = 'destination-in';
  lines.drawImage(lines.canvas, 0, 0);
  lines.globalCompositeOperation = 'source-over';
  strengthen(lines, LINE_PASSES);
  oneLightHigh(lines);
  small.drawImage(lines.canvas, 0, 0);
  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalAlpha = 1;
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingEnabled = false;
  context.drawImage(
    small.canvas,
    0,
    0,
    columns,
    rows,
    0,
    0,
    size.width,
    size.height,
  );
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  const origin = { x: 0, y: 0 };
  context.globalCompositeOperation = 'destination-in';
  context.fillStyle = ledPattern(context, '#fff', origin);
  context.fillRect(0, 0, canvas.width / ratio, canvas.height / ratio);
  // And the lights nothing lit, dark behind them.
  context.globalCompositeOperation = 'destination-over';
  context.fillStyle = ledPattern(context, readInk(0.055), origin);
  context.fillRect(
    0,
    0,
    columns * LED.width - LED.gap,
    rows * LED.height - LED.gap,
  );
  context.restore();
};

// *** Lines and surfaces *****************************************************

/** A surface's own grain, in CSS pixels: dots of a display, strokes of a pen. */
const GRAINS = {
  dots: {
    size: 5,
    draw: (to: CanvasRenderingContext2D) => to.fillRect(1, 1, 2, 2),
  },
  strokes: {
    size: 7,
    draw: (to: CanvasRenderingContext2D) => {
      to.lineWidth = 0.9;
      to.beginPath();
      // Off the tile on both sides, so the strokes join from tile to tile.
      [-7, 0, 7].forEach((at) => {
        to.moveTo(at - 1, 8);
        to.lineTo(at + 8, -1);
      });
      to.stroke();
    },
  },
} as const;

const grain = (
  to: CanvasRenderingContext2D,
  name: keyof typeof GRAINS,
  ratio: number,
): CanvasPattern | null => {
  const { size, draw } = GRAINS[name];
  const tile = layer(`${name}-tile`, size * ratio, size * ratio);
  if (!tile) {
    return null;
  }
  tile.scale(tile.canvas.width / size, tile.canvas.height / size);
  draw(tile);
  return to.createPattern(tile.canvas, 'repeat');
};

interface IHandStroke {
  /** What a surface is made of, and how strong it is laid. */
  grain?: keyof typeof GRAINS;
  surface: number;
  /** Light round every line, and how many times over. */
  halo: number;
}

const STROKES: Record<Exclude<TLayoutHand, 'led'>, IHandStroke> = {
  glow: { surface: 1, halo: 3 },
  dots: { grain: 'dots', surface: 3, halo: 0 },
  lit: { surface: 2, halo: 1 },
  scope: { surface: 1, halo: 1 },
  pen: { grain: 'strokes', surface: 3, halo: 0 },
};

/** A halo is the lines drawn this much smaller and back: its softness, at no blur's cost. */
const HALO_SCALE = 7;

/**
 * A picture taken apart by how solid its marks are - what is nearly opaque is
 * a line, the rest is a surface - and put together again as the device draws
 * each.
 */
const toStrokes = (
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
  { grain: grained, surface, halo }: IHandStroke,
) => {
  const { width, height } = canvas;
  const ratio = width / Math.max(1, canvas.clientWidth);
  const parts = takenApart(canvas);
  if (!parts) {
    return;
  }
  const { lines, surfaces } = parts;
  if (grained) {
    surfaces.globalCompositeOperation = 'source-over';
    for (let pass = 1; pass < surface; pass += 1) {
      surfaces.drawImage(surfaces.canvas, 0, 0);
    }
    surfaces.globalCompositeOperation = 'destination-in';
    surfaces.fillStyle = grain(surfaces, grained, ratio) ?? '#000';
    surfaces.fillRect(0, 0, width, height);
  }
  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalAlpha = 1;
  context.clearRect(0, 0, width, height);
  for (let pass = 0; pass < (grained ? 1 : surface); pass += 1) {
    context.drawImage(surfaces.canvas, 0, 0);
  }
  const small =
    halo > 0
      ? layer(
          'halo',
          width / (HALO_SCALE * ratio),
          height / (HALO_SCALE * ratio),
        )
      : null;
  if (small) {
    small.imageSmoothingQuality = 'high';
    small.drawImage(
      lines.canvas,
      0,
      0,
      small.canvas.width,
      small.canvas.height,
    );
    context.imageSmoothingQuality = 'high';
    context.globalCompositeOperation = 'lighter';
    for (let pass = 0; pass < halo; pass += 1) {
      context.drawImage(small.canvas, 0, 0, width, height);
    }
    context.globalCompositeOperation = 'source-over';
  }
  context.drawImage(lines.canvas, 0, 0);
  context.restore();
};

/**
 * A dial lit from behind is written on in one pale ink, its curve with it: in
 * the window's accent, deep on a silver front, the curve was lost on the
 * glass it lights.
 */
const inGlassInk = (
  picture: HTMLCanvasElement,
  { hand, ink }: IStageHand,
  paint: () => void,
): void => {
  if (hand !== 'lit' || !ink) {
    paint();
    return;
  }
  const outer = drawnInkOf(picture);
  inWindowInk(
    {
      ...outer,
      tokens: { ...outer?.tokens, '--accent': ink, '--accent-light': ink },
      key: `${outer?.key ?? ''} ${ink}`,
    },
    paint,
  );
};

/** Paints a stage's picture, by its own painter and then by the device it is on. */
export const paintByHand = (
  canvas: Element | null | undefined,
  paint: () => void,
): void => {
  const picture = canvas instanceof HTMLCanvasElement ? canvas : undefined;
  const device = picture && stageHandOf(picture);
  const hand = device?.hand;
  // A picture that is a device of its own on every skin, or that draws this
  // hand itself.
  const isOwn = ['own', hand].includes(picture?.dataset.hand);
  const context = hand && !isOwn ? picture?.getContext('2d') : null;
  if (!picture || !device || !hand || !context) {
    paint();
    return;
  }
  const kept: IPass['held'] = passes.get(picture) ?? new Map();
  passes.set(picture, kept);
  active = { held: kept, touched: new Set() };
  const { prototype } = CanvasRenderingContext2D;
  const { fillText } = prototype;
  prototype.fillText = holdText;
  try {
    inGlassInk(picture, device, paint);
  } finally {
    prototype.fillText = fillText;
    active = undefined;
  }
  if (hand === 'led') {
    toLights(picture, context);
  } else {
    toStrokes(picture, context, STROKES[hand]);
  }
  kept.forEach((draws) => draws.forEach((draw) => draw(context)));
};
