import { readTextInk, readAccent, readInk } from '../utils/theme';
import { asideInk, baseCurveInk } from './dspInks';
import { strokeLit } from './plainPictures';
import { scaleEndInk } from './scaleInk';
import type { IStagePlot } from './lens/stagePlot';
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The last half-minute of how loud the record is, against the line it is aimed
 * at.
 *
 * This replaces a log-frequency spectrum, and the reason is the same one
 * `DspMaximizerGraph` gives for not drawing one either: a loudness target has
 * no opinion about frequency. It treats 40 Hz and 12 kHz by the same
 * K-weighted rule and acts on the level of the moment, so a spectrum here was
 * very nearly the picture the EQ page already draws, with nothing of THIS
 * stage in it — and it left the one quantity the page is about, loudness,
 * completely undrawn. The target was a number in a dial with nothing on screen
 * to check it against, which is how a makeup that applied exactly zero
 * decibels to every commercially mastered track shipped unnoticed.
 *
 * The axis that means something here is time, and the shapes that mean
 * something are three: the short-term line riding the target, the momentary
 * fill moving under it, and the reduction the limiter is buying that with.
 * Drawn together because they are one decision — you cannot read whether a
 * target was reached by mastering or by flattening from any one of them alone.
 *
 * Painting only. The component owns the history, the holds and the strings, so
 * that this file has no state to get out of step with the numbers beside it.
 */

/** How much history the strip holds. Loudness moves slowly; six seconds lies. */
export const LOUDNESS_WINDOW_MS = 30_000;

/**
 * One column per sample, at the meter's own 100 ms hop.
 *
 * Sampling faster would draw the same value several times; slower would step
 * over blocks the engine measured. The hop is not a display choice — it is the
 * rate at which a new momentary block exists at all.
 */
export const LOUDNESS_SAMPLE_MS = 100;

export const LOUDNESS_HISTORY = Math.ceil(
  LOUDNESS_WINDOW_MS / LOUDNESS_SAMPLE_MS,
);

/**
 * The scale hangs off the target rather than off full scale.
 *
 * An absolute -36 to 0 scale is what a level meter uses, and on this page it
 * wasted two thirds of its height: music lives between about -20 and -8 LUFS,
 * so every trace crowded into one narrow band while the bottom of the plot
 * stayed empty for ever. It also made "am I at the target" a comparison
 * between two lines that happened to be near each other.
 *
 * Six LU above the target and twenty-four below is EBU Tech 3341's relative
 * scale, and it puts the target line at the same height whatever it is set to.
 * The labels stay absolute LUFS, so nothing has to be read as an offset.
 */
const ABOVE_TARGET_LU = 6;
const BELOW_TARGET_LU = 24;
/** Where the grid sits, in LU from the target. */
/** The least distance between two figures of a scale, in pixels. */
const FIGURE_HEIGHT = 11;
const GRID_FROM_TARGET = [6, 0, -6, -12, -18, -24];

/** Full depth of the reduction lane, matching the Maximizer's scale. */
const GR_FULL_SCALE_DB = 12;

/**
 * The reduction gets its own lane at the top rather than the plot's own space.
 *
 * Hung into the loudness plot it read as a second signal drawn upside down —
 * spikes floating in the empty upper half with no baseline to belong to.
 * It is not a loudness and does not share the axis; what it shares is the
 * seconds. The lane is space, not a band: it once had a shade of its own and
 * a floor line, and a graph striped into two tones read as two graphs. Its
 * only mark is the line it hangs from.
 */
const GR_LANE_HEIGHT = 30;

const PAD_L = 44;
/**
 * No margin meter. A bar of the live reduction on a grey track stood here,
 * repeating the lane's own newest column one plot-width away from it.
 */
const PAD_R = 16;
/**
 * The legend and the status chips own two fixed rows above the plot, at the
 * heights the stylesheet puts them. Drawing under either one made the readings
 * look like they were labelling whatever passed behind them.
 *
 * Measured against the rendered page rather than guessed: the chips end at 53
 * device-independent pixels, and at 64 the reduction lane's peaks came within
 * a few pixels of them and read as touching.
 */
const PAD_T = 78;
const PAD_B = 22;

const FONT =
  '11px -apple-system, BlinkMacSystemFont, "Segoe UI", Ubuntu, Cantarell, "Noto Sans", "DejaVu Sans", sans-serif';

/** What the painter is handed. Every array is a ring; `head` is next to write. */
export interface IMasterLoudnessPlot {
  momentary: Float32Array;
  shortTerm: Float32Array;
  reduction: Float32Array;
  head: number;
  filled: number;
  integratedLufs: number;
  targetLufs: number;
  /** Whether the target line means anything yet. */
  targetActive: boolean;
  overCeiling: boolean;
  targetLabel: string;
  integratedLabel: string;
}

const tealFill = () =>
  scaleEndInk()
    ? readAccent(0.38, 'rgba(0,229,207,0.38)')
    : readAccent(0.14, 'rgba(0,229,207,0.14)');
const aside = () => `rgba(${asideInk()},0.85)`;
const asideFill = () => `rgba(${asideInk()},0.16)`;
const RED = 'rgba(255,88,112,0.92)';
const INTEGRATED = 'rgba(226,236,255,0.8)';

export const paintMasterLoudness = (
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  plot: IMasterLoudnessPlot,
): IStagePlot => {
  const textInk = readTextInk();
  const plotWidth = Math.max(1, width - PAD_L - PAD_R);
  const laneTop = PAD_T;
  const laneBottom = PAD_T + GR_LANE_HEIGHT;
  const plotTop = laneBottom + 6;
  const plotHeight = Math.max(1, height - plotTop - PAD_B);
  const topLufs = plot.targetLufs + ABOVE_TARGET_LU;
  const floorLufs = plot.targetLufs - BELOW_TARGET_LU;
  const lufsY = (lufs: number): number =>
    plotTop +
    ((topLufs - Math.max(floorLufs, Math.min(topLufs, lufs))) /
      (topLufs - floorLufs)) *
      plotHeight;
  /**
   * Oldest at the left, newest at the right edge, which is where the eye is.
   *
   * `age` counts back from the newest sample, so a partly filled ring draws
   * only what it has instead of a wall of floor values scrolling in.
   */
  const columnX = (age: number): number =>
    PAD_L + plotWidth - (age / LOUDNESS_HISTORY) * plotWidth;
  const sampleAt = (age: number): number =>
    (plot.head - 1 - age + LOUDNESS_HISTORY * 2) % LOUDNESS_HISTORY;

  context.font = FONT;
  context.textBaseline = 'middle';
  // A low picture brings the lines nearer than a figure is tall.
  let written = Infinity;
  GRID_FROM_TARGET.forEach((offset) => {
    const lufs = plot.targetLufs + offset;
    const y = Math.round(lufsY(lufs)) + 0.5;
    context.strokeStyle = offset === 0 ? readInk(0.16) : readInk(0.07);
    context.beginPath();
    context.moveTo(PAD_L, y);
    context.lineTo(width - PAD_R, y);
    context.stroke();
    if (Math.abs(y - written) >= FIGURE_HEIGHT) {
      written = y;
      context.fillStyle = textInk;
      context.textAlign = 'right';
      context.fillText(`${Math.round(lufs)}`, PAD_L - 7, y);
    }
  });
  // The unit is the legend's to say (`LUFS` beside each loudness entry): on
  // the axis it stood on top of the first number and under the lane's label,
  // three words stacked in the corner.

  const visible = Math.min(plot.filled, LOUDNESS_HISTORY);

  /**
   * The reduction, in a lane of its own above the loudness plot.
   *
   * It is not a loudness and has no business on that axis, but it belongs on
   * the same seconds: the question this page answers is whether the short-term
   * line reached the target by mastering or by being held down, and that is
   * only readable when the two are drawn over the same time. The legend names
   * it; the line it hangs from is no reduction at all.
   */
  const laneLine = Math.round(laneTop) + 0.5;
  context.strokeStyle = readInk(0.07);
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(PAD_L, laneLine);
  context.lineTo(width - PAD_R, laneLine);
  context.stroke();
  if (visible > 1) {
    context.beginPath();
    context.moveTo(columnX(visible - 1), laneTop);
    for (let age = visible - 1; age >= 0; age -= 1) {
      const depth = Math.min(
        1,
        Math.abs(plot.reduction[sampleAt(age)]) / GR_FULL_SCALE_DB,
      );
      context.lineTo(columnX(age), laneTop + depth * GR_LANE_HEIGHT);
    }
    context.lineTo(columnX(0), laneTop);
    context.closePath();
    context.fillStyle = asideFill();
    context.fill();
    // The lower edge stroked, so the lane reads as a measured shape rather
    // than a smudge. At the fill's own weight the deepest moments and the
    // shallow ones looked the same from across a desk.
    context.beginPath();
    for (let age = visible - 1; age >= 0; age -= 1) {
      const depth = Math.min(
        1,
        Math.abs(plot.reduction[sampleAt(age)]) / GR_FULL_SCALE_DB,
      );
      const y = laneTop + depth * GR_LANE_HEIGHT;
      if (age === visible - 1) {
        context.moveTo(columnX(age), y);
      } else {
        context.lineTo(columnX(age), y);
      }
    }
    context.strokeStyle = aside();
    context.lineWidth = 1.2;
    context.stroke();
  }

  if (visible > 1) {
    const floorY = height - PAD_B;
    context.beginPath();
    context.moveTo(columnX(visible - 1), floorY);
    for (let age = visible - 1; age >= 0; age -= 1) {
      context.lineTo(columnX(age), lufsY(plot.momentary[sampleAt(age)]));
    }
    context.lineTo(columnX(0), floorY);
    context.closePath();
    /**
     * Faded downward, not filled flat.
     *
     * At a constant alpha the area under the momentary trace covered most of
     * the plot as one solid slab — the shape of the envelope, which is the
     * whole point of drawing it, was only its top edge and everything below
     * carried the same weight as the reading itself.
     */
    const envelope = context.createLinearGradient(0, plotTop, 0, floorY);
    envelope.addColorStop(0, tealFill());
    envelope.addColorStop(1, readAccent(0, 'rgba(0,229,207,0)'));
    context.fillStyle = envelope;
    context.fill();

    context.beginPath();
    for (let age = visible - 1; age >= 0; age -= 1) {
      const y = lufsY(plot.shortTerm[sampleAt(age)]);
      if (age === visible - 1) {
        context.moveTo(columnX(age), y);
      } else {
        context.lineTo(columnX(age), y);
      }
    }
    if (scaleEndInk()) {
      strokeLit(context, baseCurveInk(), 2.25);
    } else {
      context.strokeStyle = `rgba(${baseCurveInk()},0.96)`;
      context.lineWidth = 2;
      context.stroke();
    }
  }

  if (plot.targetActive) {
    const targetY = Math.round(lufsY(plot.targetLufs)) + 0.5;
    context.save();
    context.setLineDash([4, 5]);
    context.strokeStyle = plot.overCeiling ? RED : aside();
    context.lineWidth = 1.4;
    context.beginPath();
    context.moveTo(PAD_L, targetY);
    context.lineTo(width - PAD_R, targetY);
    context.stroke();
    context.restore();
    context.textAlign = 'left';
    context.textBaseline = 'bottom';
    context.fillStyle = plot.overCeiling ? RED : aside();
    context.fillText(plot.targetLabel, PAD_L + 8, targetY - 4);
    context.textBaseline = 'middle';
  }

  if (plot.integratedLufs > floorLufs) {
    const integratedY = Math.round(lufsY(plot.integratedLufs)) + 0.5;
    context.save();
    context.setLineDash([1, 4]);
    context.strokeStyle = INTEGRATED;
    context.lineWidth = 1.2;
    context.beginPath();
    context.moveTo(PAD_L, integratedY);
    context.lineTo(width - PAD_R, integratedY);
    context.stroke();
    context.restore();
    context.textAlign = 'right';
    context.textBaseline = 'bottom';
    context.fillStyle = INTEGRATED;
    context.fillText(plot.integratedLabel, width - PAD_R - 8, integratedY - 4);
    context.textBaseline = 'middle';
  }

  // Seconds, so the width of the picture is a duration rather than a guess.
  // The newest column is right-aligned against the plot's own edge, which is
  // where the picture ends.
  context.fillStyle = textInk;
  for (let seconds = 0; seconds <= LOUDNESS_WINDOW_MS / 1000; seconds += 10) {
    const age = (seconds * 1000) / LOUDNESS_SAMPLE_MS;
    context.textAlign = seconds === 0 ? 'right' : 'center';
    context.fillText(
      seconds === 0 ? 'now' : `-${seconds}s`,
      columnX(age),
      height - PAD_B / 2,
    );
  }
  return {
    left: PAD_L,
    right: width - PAD_R,
    top: plotTop,
    floor: height - PAD_B,
    y: lufsY,
  };
};
