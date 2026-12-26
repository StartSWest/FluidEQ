/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

import type { IStagePlot } from './stagePlot';

/**
 * The marks a dial in hand is explained with, the same on every page: a guide
 * at a place, a stretch between two, an arc from what goes in to what comes
 * out, and a small picture of time where the graph has none.
 */

/** A dial of the page as it stands now. */
export interface IDialNow {
  place: string;
  label: string;
  /** Its figure as the dial writes it, unit included. */
  text: string;
  value: number;
  /** Where it stands between its two ends, 0 to 1, where the dial says them. */
  share?: number;
}

export interface ILensInk {
  /** What is heard, and what is taken from it, as `r, g, b`. */
  first: string;
  second: string;
  ink: string;
  well: string;
}

export interface ILens {
  context: CanvasRenderingContext2D;
  plot: IStagePlot;
  ink: ILensInk;
  dial: IDialNow;
  /** Another dial of the same page, by its id. */
  of: (place: string) => number | undefined;
}

const FONT_FAMILY =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Ubuntu, Cantarell, "Noto Sans", "DejaVu Sans", sans-serif';

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

const inPlot = ({ plot }: ILens, x: number) => clamp(x, plot.left, plot.right);

/** The graph steps back while something is being explained on it. */
export const dimPlot = ({ context, plot, ink }: ILens): void => {
  context.fillStyle = `rgba(${ink.well}, 0.42)`;
  context.fillRect(
    plot.left,
    plot.top,
    plot.right - plot.left,
    plot.floor - plot.top,
  );
};

/**
 * The dial's name and figure, centred on `x` and kept inside the graph, over
 * a bar of how far along its travel it stands: whatever else a dial draws,
 * that bar moves with the hand (Ivan, 2026-12-23: "really move the bar or
 * something inside the graph").
 */
export const tag = (lens: ILens, x?: number, y?: number): void => {
  const { context, plot, ink, dial } = lens;
  context.textBaseline = 'alphabetic';
  context.font = `600 20px ${FONT_FAMILY}`;
  const figure = context.measureText(dial.text).width;
  context.font = `12px ${FONT_FAMILY}`;
  const name = context.measureText(dial.label).width;
  const width = Math.max(figure, name) + 24;
  const left = clamp(
    (x ?? (plot.left + plot.right) / 2) - width / 2,
    plot.left + 6,
    plot.right - width - 6,
  );
  const hasBar = dial.share !== undefined;
  const height = hasBar ? 62 : 50;
  const top = clamp(y ?? plot.top + 8, plot.top + 4, plot.floor - height - 6);
  context.beginPath();
  context.roundRect(left, top, width, height, 9);
  context.fillStyle = `rgba(${ink.well}, 0.9)`;
  context.fill();
  context.strokeStyle = `rgba(${ink.first}, 0.45)`;
  context.lineWidth = 1;
  context.stroke();
  context.textAlign = 'center';
  context.fillStyle = `rgba(${ink.ink}, 0.7)`;
  context.fillText(dial.label, left + width / 2, top + 18);
  context.font = `600 20px ${FONT_FAMILY}`;
  context.fillStyle = `rgb(${ink.ink})`;
  context.fillText(dial.text, left + width / 2, top + 41);
  if (dial.share !== undefined) {
    const track = width - 24;
    context.beginPath();
    context.roundRect(left + 12, top + 50, track, 4, 2);
    context.fillStyle = `rgba(${ink.ink}, 0.16)`;
    context.fill();
    context.beginPath();
    context.roundRect(
      left + 12,
      top + 50,
      Math.max(4, track * dial.share),
      4,
      2,
    );
    context.fillStyle = `rgb(${ink.first})`;
    context.fill();
  }
};

/** A line down the graph at `x`. */
export const guide = (lens: ILens, x: number, ink = lens.ink.first): void => {
  const { context, plot } = lens;
  const at = Math.round(inPlot(lens, x)) + 0.5;
  context.lineWidth = 7;
  context.strokeStyle = `rgba(${ink}, 0.16)`;
  context.beginPath();
  context.moveTo(at, plot.top);
  context.lineTo(at, plot.floor);
  context.stroke();
  context.lineWidth = 1.5;
  context.strokeStyle = `rgb(${ink})`;
  context.stroke();
};

/** A line across the graph at `y`, from `from` to `to`. */
export const level = (
  lens: ILens,
  y: number,
  { from, to }: { from?: number; to?: number } = {},
  ink = lens.ink.second,
): void => {
  const { context, plot } = lens;
  const at = Math.round(clamp(y, plot.top, plot.floor)) + 0.5;
  context.lineWidth = 7;
  context.strokeStyle = `rgba(${ink}, 0.16)`;
  context.beginPath();
  context.moveTo(from ?? plot.left, at);
  context.lineTo(to ?? plot.right, at);
  context.stroke();
  context.lineWidth = 1.75;
  context.strokeStyle = `rgb(${ink})`;
  context.stroke();
};

/** A stretch of the scale, lit from the floor up and closed at both ends. */
export const stretch = (
  lens: ILens,
  from: number,
  to: number,
  ink = lens.ink.first,
): void => {
  const { context, plot } = lens;
  const a = inPlot(lens, Math.min(from, to));
  const b = inPlot(lens, Math.max(from, to));
  const light = context.createLinearGradient(0, plot.top, 0, plot.floor);
  light.addColorStop(0, `rgba(${ink}, 0.08)`);
  light.addColorStop(1, `rgba(${ink}, 0.34)`);
  context.fillStyle = light;
  context.fillRect(a, plot.top, b - a, plot.floor - plot.top);
  context.strokeStyle = `rgba(${ink}, 0.9)`;
  context.lineWidth = 1.5;
  [a, b].forEach((x) => {
    const at = Math.round(x) + 0.5;
    context.beginPath();
    context.moveTo(at, plot.top);
    context.lineTo(at, plot.floor);
    context.stroke();
  });
};

/** What a dial moves up or down at `x`: a bar from one level to another, with its head. */
export const reach = (
  lens: ILens,
  x: number,
  from: number,
  to: number,
  ink = lens.ink.first,
): void => {
  const { context } = lens;
  const at = inPlot(lens, x);
  context.lineCap = 'round';
  context.lineWidth = 10;
  context.strokeStyle = `rgba(${ink}, 0.22)`;
  context.beginPath();
  context.moveTo(at, from);
  context.lineTo(at, to);
  context.stroke();
  context.lineWidth = 3;
  context.strokeStyle = `rgb(${ink})`;
  context.stroke();
  const turn = to < from ? 1 : -1;
  if (Math.abs(to - from) > 10) {
    context.beginPath();
    context.moveTo(at - 6, to + 7 * turn);
    context.lineTo(at, to);
    context.lineTo(at + 6, to + 7 * turn);
    context.stroke();
  }
  context.lineCap = 'butt';
};

/** From the sound at `from` to what is made of it at `to`, `share` of the height tall. */
export const arc = (
  lens: ILens,
  from: number,
  to: number,
  share: number,
  ink = lens.ink.first,
): void => {
  const { context, plot } = lens;
  if (to > plot.right || to < plot.left) {
    return;
  }
  const height = (plot.floor - plot.top) * clamp(share, 0, 0.92);
  const top = plot.floor - height;
  context.lineWidth = 1.5;
  context.strokeStyle = `rgba(${ink}, 0.55)`;
  context.beginPath();
  context.moveTo(from, plot.floor);
  context.bezierCurveTo(from, top - 26, to, top - 26, to, top);
  context.stroke();
  const bar = context.createLinearGradient(0, top, 0, plot.floor);
  bar.addColorStop(0, `rgb(${ink})`);
  bar.addColorStop(1, `rgba(${ink}, 0.12)`);
  context.fillStyle = bar;
  context.beginPath();
  context.roundRect(to - 3, top, 6, height, 3);
  context.fill();
};

interface ITimes {
  /** Before the sound's peak the stage begins to act, in ms. */
  beforeMs?: number;
  /** After it, how long it takes to act and to let go, in ms. */
  attackMs?: number;
  releaseMs?: number;
  /** Which of the three the dial sets. */
  inHand: 'before' | 'attack' | 'release';
}

/**
 * A loud moment and what the stage does about it, over a scale of time wide
 * enough for the dial in hand: a page whose graph is seconds long has no room
 * for five milliseconds.
 */
export const moment = (
  lens: ILens,
  { beforeMs = 0, attackMs = 0, releaseMs = 0, inHand }: ITimes,
): void => {
  const { context, plot, ink } = lens;
  const width = Math.min(560, (plot.right - plot.left) * 0.8);
  const height = Math.min(190, (plot.floor - plot.top) * 0.62);
  const left = (plot.left + plot.right - width) / 2;
  const top = plot.floor - height - 12;
  const base = top + height - 26;
  const span = Math.max(beforeMs * 5, attackMs * 5, releaseMs * 1.8, 20);
  const peak = left + width * 0.24;
  const x = (ms: number) => peak + (ms / span) * width * 0.72;
  const held = height * 0.42;
  context.beginPath();
  context.roundRect(left, top, width, height, 10);
  context.fillStyle = `rgba(${ink.well}, 0.94)`;
  context.fill();
  context.strokeStyle = `rgba(${ink.first}, 0.3)`;
  context.lineWidth = 1;
  context.stroke();
  context.save();
  context.clip();
  // The sound: one hit, dying away.
  context.beginPath();
  context.moveTo(left, base);
  context.lineTo(peak - 3, base);
  context.lineTo(peak, top + 16);
  for (let step = 0; step <= 60; step += 1) {
    const ms = (span * step) / 60;
    context.lineTo(
      x(ms),
      base - (base - top - 16) * Math.exp(-ms / (span * 0.42)),
    );
  }
  context.lineTo(left + width, base);
  context.closePath();
  context.fillStyle = `rgba(${ink.ink}, 0.13)`;
  context.fill();
  // The stage's hold on it: down as it acts, back as it lets go.
  const begin = -beforeMs;
  const full = begin + Math.max(attackMs, beforeMs);
  context.beginPath();
  context.moveTo(left, top + 16);
  context.lineTo(x(begin), top + 16);
  for (let step = 0; step <= 20; step += 1) {
    const share = step / 20;
    context.lineTo(
      x(begin + (full - begin) * share),
      top + 16 + held * share ** 0.6,
    );
  }
  for (let step = 0; step <= 60; step += 1) {
    const ms = (span * step) / 60;
    context.lineTo(
      x(full + ms),
      top + 16 + held * Math.exp(-ms / Math.max(1, releaseMs || span)),
    );
  }
  context.lineWidth = 8;
  context.strokeStyle = `rgba(${ink.second}, 0.18)`;
  context.stroke();
  context.lineWidth = 2.25;
  context.strokeStyle = `rgb(${ink.second})`;
  context.stroke();
  // The time being set, as a stretch along the foot.
  const [from, to] = {
    before: [begin, 0],
    attack: [begin, full],
    release: [full, full + releaseMs],
  }[inHand];
  context.lineWidth = 3;
  context.lineCap = 'round';
  context.strokeStyle = `rgb(${ink.first})`;
  context.beginPath();
  context.moveTo(x(from), base + 10);
  context.lineTo(Math.min(left + width - 12, x(to)), base + 10);
  context.stroke();
  context.lineCap = 'butt';
  context.restore();
};
