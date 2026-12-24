/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TWaveTouch } from 'common/waveFigure';
import { type IFigureReading } from './waveFigureReading';
import { FIGURE_BANDS } from './waveFigureSpectrum';

/** One frame's drawing of a figure: the pane at 0,0, in CSS pixels. */
export interface IFigureStage {
  context: CanvasRenderingContext2D;
  reading: IFigureReading;
  width: number;
  height: number;
  /** Device pixels a CSS pixel. */
  ratio: number;
  /** The figure's own, for this window's side of the Brightness. */
  colours: readonly string[];
  touch: TWaveTouch | undefined;
  isLight: boolean;
  /** Seconds since the last frame. */
  seconds: number;
}

/** A figure's drawer, with what it keeps between frames. */
export type TFigureDrawer = (stage: IFigureStage) => void;

export const TURN = Math.PI * 2;

export const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

/** The same number for the same seed: scatter that does not move. */
export const scatter = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
  return value - Math.floor(value);
};

const channelsOf = (colour: string) => [
  parseInt(colour.slice(1, 3), 16),
  parseInt(colour.slice(3, 5), 16),
  parseInt(colour.slice(5, 7), 16),
];

const hexOf = (channels: readonly number[]) =>
  `#${channels
    .map((value) => Math.round(value).toString(16).padStart(2, '0'))
    .join('')}`;

export const mixed = (from: string, to: string, share: number) => {
  const end = channelsOf(to);
  return hexOf(
    channelsOf(from).map((value, at) => value + (end[at] - value) * share),
  );
};

/** `#rrggbb` as clear as `alpha` says. */
export const clear = (colour: string, alpha: number) =>
  `${colour}${Math.round(clamp01(alpha) * 255)
    .toString(16)
    .padStart(2, '0')}`;

/** The colour at `share` of the way through several. */
export const along = (colours: readonly string[], share: number) => {
  const at = clamp01(share) * (colours.length - 1);
  const index = Math.min(colours.length - 2, Math.floor(at));
  return mixed(colours[index], colours[index + 1], at - index);
};

/** A reading between two bands, eased so a drawn line has no corners. */
export const valueAt = (values: Float32Array, share: number) => {
  const at = clamp01(share) * (FIGURE_BANDS - 1);
  const index = Math.min(FIGURE_BANDS - 2, Math.floor(at));
  const rest = at - index;
  const eased = rest * rest * (3 - 2 * rest);
  return values[index] * (1 - eased) + values[index + 1] * eased;
};

/** The loudest band of a bar `reach` wide on each side of `share`. */
export const loudestAt = (
  values: Float32Array,
  share: number,
  reach: number,
) => {
  const last = FIGURE_BANDS - 1;
  const from = Math.max(0, Math.floor((share - reach) * last));
  const to = Math.min(last, Math.ceil((share + reach) * last));
  let loudest = 0;
  for (let band = from; band <= to; band += 1) {
    loudest = Math.max(loudest, values[band]);
  }
  return loudest;
};

export interface IColumn {
  x: number;
  /** Where it stands across the pane, 0..1, low notes first. */
  share: number;
  index: number;
}

/** As many columns as fit, centred, each on whole device pixels. */
export const columnsOf = (
  { width, ratio }: IFigureStage,
  pitch: number,
  wide: number,
): IColumn[] => {
  const count = Math.max(2, Math.floor(width / pitch));
  const spare = width - count * pitch + (pitch - wide);
  const first = Math.round((spare / 2) * ratio) / ratio;
  return Array.from({ length: count }, (_, index) => ({
    x: first + index * pitch,
    share: index / (count - 1),
    index,
  }));
};

const STEP = 2;

/** Continues `path` along `line` from the pane's left edge to its right. */
export const follow = (
  path: Path2D,
  width: number,
  line: (x: number) => number,
) => {
  for (let x = 0; x < width; x += STEP) {
    path.lineTo(x, line(x));
  }
  path.lineTo(width, line(width));
};

export const lineAlong = (width: number, line: (x: number) => number) => {
  const path = new Path2D();
  path.moveTo(0, line(0));
  follow(path, width, line);
  return path;
};

/** The ground between a line and a level foot. */
export const groundUnder = (
  width: number,
  foot: number,
  line: (x: number) => number,
) => {
  const path = new Path2D();
  path.moveTo(0, foot);
  follow(path, width, line);
  path.lineTo(width, foot);
  path.closePath();
  return path;
};

/** The band between two lines. */
export const bandBetween = (
  width: number,
  upper: (x: number) => number,
  lower: (x: number) => number,
) => {
  const path = lineAlong(width, upper);
  for (let x = width; x > 0; x -= STEP) {
    path.lineTo(x, lower(x));
  }
  path.lineTo(0, lower(0));
  path.closePath();
  return path;
};

export const downwards = (
  context: CanvasRenderingContext2D,
  from: number,
  to: number,
  stops: readonly (readonly [number, string])[],
) => {
  const gradient = context.createLinearGradient(0, from, 0, to);
  stops.forEach(([at, colour]) => gradient.addColorStop(at, colour));
  return gradient;
};

/** Snow along the pane's foot. */
export const snowdrift = (
  { context, width, height }: IFigureStage,
  foot: number,
  snow: string,
  shade: string,
) => {
  context.fillStyle = downwards(context, foot - 1, height, [
    [0, snow],
    [1, mixed(snow, shade, 0.45)],
  ]);
  context.fill(
    bandBetween(
      width,
      (x) =>
        foot +
        0.4 -
        0.9 * Math.abs(Math.sin(x * 0.052)) -
        0.4 * Math.sin(x * 0.21),
      () => height,
    ),
  );
};
