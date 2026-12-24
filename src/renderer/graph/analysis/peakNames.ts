/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import frequencyText from '../../utils/frequencyText';
import { readInk, readSurface } from '../../utils/theme';
import {
  placeLevel,
  type IAnalysisFrame,
  type IAnalysisState,
} from './analysisFrame';

/**
 * The finer Analyzer's peaks, each with its frequency: what the overtones are
 * worth telling apart for.
 *
 * Few and far apart, the loudest first, read off the peak holds rather than
 * the moment, so a name stands long enough to be read. They are chosen again
 * a few times a second and not with every frame, and one already named keeps
 * its name while it is still nearly as loud: two peaks of one height took
 * turns under the same word.
 */

const MOST_NAMES = 8;
/** A name's own width and the air beside it. */
const APART_PX = 92;
const CHOSEN_EVERY_MS = 400;
/** The quietest peak that is named, as a share of the plot. */
const QUIETEST = 0.2;
/** How much louder a new peak has to be than one that is named already. */
const KEPT_BY = 0.03;
/** How many points either side a peak has to stand over. */
const REACH = 8;

const TEXT_PX = 12;
const POINT_RADIUS = 2.6;

/** The highest hold at a point: of the figure, or of the louder channel. */
const heldAt = (frame: IAnalysisFrame, state: IAnalysisState) => {
  const size = frame.levels.length;
  // A split's holds: left, its hang, right, its hang (`splitHolds`).
  return frame.split && state.bands.length === size * 4
    ? (index: number) =>
        Math.max(state.bands[index], state.bands[size * 2 + index])
    : (index: number) => state.hold[index];
};

const choosePeaks = (
  { xs, plot }: IAnalysisFrame,
  held: (index: number) => number,
  before: readonly number[],
): number[] => {
  const tops: { index: number; rank: number }[] = [];
  for (let index = REACH; index < xs.length - REACH; index += 1) {
    const height = held(index);
    let isTop = height > QUIETEST;
    for (let step = 1; step <= REACH && isTop; step += 1) {
      isTop = height >= held(index - step) && height > held(index + step);
    }
    if (isTop) {
      const isKept = before.some((was) => Math.abs(was - index) <= 1);
      tops.push({ index, rank: height + (isKept ? KEPT_BY : 0) });
    }
  }
  const chosen: number[] = [];
  tops
    .sort((one, other) => other.rank - one.rank)
    .forEach(({ index }) => {
      const x = xs[index];
      if (
        chosen.length < MOST_NAMES &&
        x > plot.left + APART_PX / 3 &&
        x < plot.right - APART_PX / 3 &&
        chosen.every((other) => Math.abs(xs[other] - x) >= APART_PX)
      ) {
        chosen.push(index);
      }
    });
  return chosen;
};

/** Whole hertz, and a kilohertz to its hundredth: 222 Hz, 1.32 kHz. */
const nameOf = (hertz: number): string =>
  frequencyText(hertz < 1000 ? Math.round(hertz) : Math.round(hertz / 10) * 10);

const paintPeakNames = (frame: IAnalysisFrame, state: IAnalysisState): void => {
  const { context, xs, axis, band, plot } = frame;
  const held = heldAt(frame, state);
  state.namedMs += frame.deltaMs;
  if (state.namedMs >= CHOSEN_EVERY_MS) {
    state.namedMs = 0;
    state.named = choosePeaks(frame, held, state.named);
  }
  context.globalAlpha = 1;
  context.font = `600 ${TEXT_PX}px system-ui, sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  context.lineJoin = 'round';
  context.lineWidth = 3;
  // A line of the window's own ground round the letters: they stand over the
  // bodies, the grid and the EQ's curve alike.
  context.strokeStyle = readSurface('--surface-base', '#0b0f14');
  context.fillStyle = readInk(1);
  state.named.forEach((index) => {
    const height = held(index);
    if (height <= 0) {
      return;
    }
    const x = xs[index];
    const at = placeLevel(band, height);
    const word = nameOf(axis[index]);
    // Over its peak, and under it on a copy that hangs from the top; never
    // off the plot, where the loudest peak of all stands on the top rule.
    const y = band.flipped
      ? Math.min(plot.bottom - 4, at + TEXT_PX + 7)
      : Math.max(plot.top + TEXT_PX, at - 8);
    context.strokeText(word, x, y);
    context.fillText(word, x, y);
    context.beginPath();
    context.arc(x, at, POINT_RADIUS, 0, Math.PI * 2);
    context.fill();
  });
  context.globalAlpha = 1;
};

export default paintPeakNames;
