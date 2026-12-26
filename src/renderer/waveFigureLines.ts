/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  type IFigureStage,
  type TFigureDrawer,
  TURN,
  bandBetween,
  clear,
  downwards,
  groundUnder,
  lineAlong,
  scatter,
  snowdrift,
  valueAt,
} from './waveFigureKit';
import { TRACE_LENGTH } from './waveFigureReading';
import { FIGURE_BANDS } from './waveFigureSpectrum';

/** The title bar figures made of lines (`waveFigure.ts`). */

const FLAKES = 26;
const POWDER = 150;
/** How fast lying snow settles after a hit, in panes a second. */
const SETTLING = 0.55;

/** Colours: crest, body, foot, snow. */
export const createRidge = (): TFigureDrawer => {
  const flakes = Array.from({ length: FLAKES }, (_, index) => ({
    x: scatter(index),
    y: scatter(index + 40),
    fall: 5 + 7 * scatter(index + 80),
    size: 0.45 + 0.6 * scatter(index + 9),
  }));
  const settled = new Float32Array(FIGURE_BANDS);

  return (stage) => {
    const { context, reading, width, height, ratio, colours, seconds } = stage;
    const [crest, body, foot, snow] = colours;
    const isRising = stage.touch === 'rising';
    const floor = height - 3;
    const reach = height - 7;
    const lineFor = (values: Float32Array) => (x: number) =>
      floor - valueAt(values, x / width) ** 1.1 * reach;
    const top = lineFor(reading.softLevel);
    const thrown = lineFor(reading.softPeak);

    for (let band = 0; band < FIGURE_BANDS; band += 1) {
      settled[band] = Math.max(
        reading.softLevel[band],
        settled[band] - SETTLING * seconds,
      );
    }
    const lying = lineFor(settled);
    context.fillStyle = snow;
    flakes.forEach((flake) => {
      flake.y += ((isRising ? 1.6 : 1) * flake.fall * seconds) / height;
      flake.x += Math.sin(reading.time * 0.7 + flake.size * 30) * 0.0004;
      const ground = lying(flake.x * width);
      if (flake.y * height > (isRising ? ground - 4 : ground - 1)) {
        flake.y = 0;
        flake.x = scatter(flake.x * 91 + reading.time);
      }
      // What falls is seen from the top down; what rises, from the ground up.
      const y = isRising ? ground - flake.y * height : flake.y * height;
      const left = isRising ? y / 12 : flake.y * 6;
      context.globalAlpha = 0.6 * Math.max(0, Math.min(1, left));
      context.beginPath();
      context.arc(flake.x * width, y, flake.size, 0, TURN);
      context.fill();
    });
    context.globalAlpha = 1;

    const ice = groundUnder(width, floor, top);
    context.fillStyle = downwards(context, floor - reach, floor, [
      [0, crest],
      [0.4, clear(body, 0.88)],
      [1, clear(foot, 0.5)],
    ]);
    context.fill(ice);
    context.save();
    context.clip(ice);
    context.strokeStyle = clear(snow, 0.2);
    context.lineWidth = 1 / ratio;
    context.beginPath();
    for (let x = -20; x < width + 20; x += 9) {
      const aside = scatter(x) * 8;
      context.moveTo(x + aside, 0);
      context.lineTo(x + aside - 11, height);
      context.moveTo(x - aside, 6);
      context.lineTo(x - aside + 7, height);
    }
    context.stroke();
    context.restore();

    // Powder, between the ice and as high as the last hit threw it.
    const powder = bandBetween(width, thrown, top);
    context.fillStyle = clear(snow, 0.16);
    context.fill(powder);
    context.fillStyle = snow;
    for (let index = 0; index < POWDER; index += 1) {
      const x = scatter(index) * width;
      const high = thrown(x);
      const low = top(x);
      if (low - high > 2.5) {
        const passed =
          (scatter(index + 300) +
            reading.time * (0.25 + 0.3 * scatter(index + 7))) %
          1;
        context.globalAlpha = 0.75 * (1 - passed);
        context.fillRect(x, high + (low - high) * passed, 0.8, 0.8);
      }
    }
    context.globalAlpha = 1;

    context.fill(
      bandBetween(
        width,
        (x) =>
          top(x) -
          2.1 -
          0.55 * Math.sin(x * 0.21) -
          0.45 * Math.sin(x * 0.083 + 2),
        (x) => top(x) + 0.9 + 0.5 * Math.sin(x * 0.45),
      ),
    );
    snowdrift(stage, floor, snow, body);
  };
};

const TRAIL = 5;
const TRAIL_S = 0.032;

/** Colours: left, middle and right of the trace, then its bright core. */
export const createScope = (): TFigureDrawer => {
  // Each as the line it was drawn with: a line kept is not worked out again.
  const trail: Path2D[] = [];
  let since = 0;
  return (stage) => {
    const { context, reading, width, height, colours, isLight, seconds } =
      stage;
    const { touch } = stage;
    const [left, middle, right, core] = colours;
    const centre = height * 0.63;
    const reach = height * 0.32;
    // Every reading for the trace itself; every other one under it, in the
    // light round it and in its trail, where the difference cannot be seen.
    const pathOf = (trace: Float32Array, stride: number) => {
      const path = new Path2D();
      for (let index = 0; index < TRACE_LENGTH; index += stride) {
        const share = index / (TRACE_LENGTH - 1);
        const held = Math.min(1, share * 14, (1 - share) * 14);
        const value = Math.max(-1.05, Math.min(1.05, trace[index]));
        path.lineTo(share * width, centre - value * reach * held);
      }
      return path;
    };
    const now = pathOf(reading.trace, 1);
    const soft = pathOf(reading.trace, 2);
    since += seconds;
    if (since > TRAIL_S) {
      since = 0;
      trail.unshift(soft);
      trail.length = Math.min(trail.length, TRAIL);
    }
    const across = context.createLinearGradient(0, 0, width, 0);
    across.addColorStop(0, left);
    across.addColorStop(0.5, middle);
    across.addColorStop(1, right);
    context.lineJoin = 'round';
    context.strokeStyle = across;
    // Light adds up on a dark window; on a light one ink lies on ink.
    context.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
    const stroke = (path: Path2D, wide: number, alpha: number) => {
      context.lineWidth = wide;
      context.globalAlpha = alpha;
      context.stroke(path);
    };
    trail.forEach((path, age) => stroke(path, 1.1, 0.42 * (1 - age / TRAIL)));
    if (touch === 'stitched') {
      // Thread keeps its own colour: added light turned orange to yellow.
      context.globalCompositeOperation = 'source-over';
      // Thread over its own hole: a darker run behind, the stitches on top.
      stroke(now, 4.5, isLight ? 0.12 : 0.22);
      context.setLineDash([6.5, 3]);
      context.lineCap = 'butt';
      stroke(now, 2.4, 1);
      context.strokeStyle = core;
      stroke(now, 0.7, 0.65);
      context.setLineDash([]);
      context.globalAlpha = 1;
      return;
    }
    if (touch === 'filled') {
      const lit = pathOf(reading.trace, 1);
      lit.lineTo(width, centre);
      lit.lineTo(0, centre);
      lit.closePath();
      context.fillStyle = across;
      context.globalAlpha = isLight ? 0.22 : 0.3;
      context.fill(lit);
    }
    context.lineJoin = 'bevel';
    stroke(soft, 11, isLight ? 0.06 : 0.1);
    stroke(soft, 6, isLight ? 0.12 : 0.32);
    context.lineJoin = 'round';
    stroke(now, 3, 1);
    context.strokeStyle = core;
    // A bright core on a light window makes a tube of the trace.
    stroke(now, 0.9, isLight ? 0.35 : 0.9);
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'source-over';
  };
};

/** Each thread: the bands it reads, its waves across, its speed, its height. */
const THREADS = [
  { from: 0, to: 0.22, waves: 1.3, speed: 1.5, high: 0.72 },
  { from: 0.2, to: 0.4, waves: 2.1, speed: -2, high: 0.66 },
  { from: 0.38, to: 0.58, waves: 3.1, speed: 2.7, high: 0.66 },
  { from: 0.55, to: 0.75, waves: 4.4, speed: -3.3, high: 0.62 },
  { from: 0.72, to: 0.95, waves: 6.2, speed: 4.1, high: 0.6 },
];

const averageOf = (values: Float32Array, from: number, to: number) => {
  const first = Math.floor(from * FIGURE_BANDS);
  const last = Math.floor(to * FIGURE_BANDS);
  let sum = 0;
  for (let band = first; band < last; band += 1) {
    sum += values[band];
  }
  return sum / Math.max(1, last - first);
};

/** Colours: one a thread, from the bass to the air. */
export const createThreads = (): TFigureDrawer => (stage: IFigureStage) => {
  const { context, reading, width, height, colours, isLight } = stage;
  const centre = height * 0.58;
  context.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
  context.lineJoin = 'round';
  THREADS.forEach(({ from, to, waves, speed, high }, index) => {
    const tall = averageOf(reading.level, from, to) ** 1.1 * height * high;
    const lineAt = (behind: number) => (x: number) => {
      const share = x / width;
      const gathered = Math.sin(Math.PI * share) ** 0.9;
      const turn = share * TURN * waves;
      return (
        centre -
        tall *
          gathered *
          (0.62 * Math.sin(turn + reading.time * speed + index + behind) +
            0.38 *
              Math.sin(turn * 0.53 - reading.time * speed * 0.7 + index * 2))
      );
    };
    const ink = context.createLinearGradient(0, 0, width, 0);
    ink.addColorStop(0, clear(colours[index], 0));
    ink.addColorStop(0.2, colours[index]);
    ink.addColorStop(0.8, colours[index]);
    ink.addColorStop(1, clear(colours[index], 0));
    const line = lineAlong(width, lineAt(0));
    context.fillStyle = ink;
    context.strokeStyle = ink;
    context.globalAlpha = 0.24;
    context.fill(bandBetween(width, lineAt(0), lineAt(0.75)));
    context.globalAlpha = 0.2;
    context.lineWidth = 4;
    context.stroke(line);
    context.globalAlpha = 1;
    context.lineWidth = 1.3;
    context.stroke(line);
  });
  context.globalCompositeOperation = 'source-over';
};

/** The studio's own marks, where a mixer looks for them. */
const MARKS_HZ = [50, 100, 200, 500, 1000, 2000, 5000, 10_000, 15_000];

/** Colours: line, fill, held peaks. */
export const createCurve = (): TFigureDrawer => (stage: IFigureStage) => {
  const { context, reading, width, height, ratio, colours } = stage;
  const [line, fill, held] = colours;
  const foot = height - 1;
  const reach = height - 5;
  context.fillStyle = clear(held, 0.14);
  MARKS_HZ.forEach((hz) => {
    const at = Math.log(hz / 30) / Math.log(17_000 / 30);
    context.fillRect(
      Math.round(at * width * ratio) / ratio,
      4,
      1 / ratio,
      height - 4,
    );
  });
  const lineFor = (values: Float32Array) => (x: number) =>
    foot - valueAt(values, x / width) ** 1.1 * reach;
  const now = lineFor(reading.softLevel);
  context.fillStyle = downwards(context, foot - reach, foot, [
    [0, clear(fill, 0.75)],
    [1, clear(fill, 0.1)],
  ]);
  context.fill(groundUnder(width, foot, now));
  context.lineJoin = 'round';
  context.strokeStyle = clear(held, 0.55);
  context.lineWidth = 0.9;
  context.stroke(lineAlong(width, lineFor(reading.softPeak)));
  context.strokeStyle = line;
  context.lineWidth = 1.7;
  context.stroke(lineAlong(width, now));
};
