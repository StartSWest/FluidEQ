/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

import { readInk } from '../utils/theme';

/**
 * The pictures the window with no theme draws in its own way (Ivan,
 * 2026-12-23: "make sure inside the graph all is perfect and fresh, re-think
 * it"). The same readings on the same scales as the graphs they are part of;
 * a worn theme keeps the drawing its skin was made over.
 */

export const PLAIN_FONT =
  '11px -apple-system, BlinkMacSystemFont, "Segoe UI", Ubuntu, Cantarell, "Noto Sans", "DejaVu Sans", sans-serif';

interface IWaveBars {
  count: number;
  columnX: (index: number) => number;
  centreY: number;
  /** How far from the centre the sound reaches at a column, and would have. */
  reachAt: (index: number) => { played: number; asked: number };
  ceiling: number;
  ink: string;
  heldInk: string;
}

/**
 * The Maximizer's six seconds as the bars of a recording: what was played to
 * the ceiling in one colour, what was held back past it in the other, and the
 * past fading behind the present.
 */
export const paintWaveBars = (
  context: CanvasRenderingContext2D,
  { count, columnX, centreY, reachAt, ceiling, ink, heldInk }: IWaveBars,
): void => {
  const step = columnX(1) - columnX(0);
  const width = Math.max(1, step * 0.62);
  for (let index = 0; index < count; index += 1) {
    const { played, asked } = reachAt(index);
    const age = index / count;
    const x = columnX(index) - width / 2;
    const body = Math.max(0.75, played);
    context.fillStyle = `rgba(${ink}, ${(0.32 + 0.63 * age).toFixed(3)})`;
    context.beginPath();
    context.roundRect(x, centreY - body, width, body * 2, width / 2);
    context.fill();
    const past = asked - Math.max(played, ceiling);
    if (past > 0.5) {
      const from = Math.max(played, ceiling) + 2;
      context.fillStyle = `rgba(${heldInk}, ${(0.4 + 0.6 * age).toFixed(3)})`;
      context.beginPath();
      context.roundRect(x, centreY - from - past, width, past, width / 2);
      context.roundRect(x, centreY + from, width, past, width / 2);
      context.fill();
    }
  }
};

interface IOpening {
  width: number;
  height: number;
  /** The place and the width of each point of the curve, 1 being untouched. */
  points: readonly { x: number; value: number }[];
  widest: number;
  grid: readonly { x: number; label: string }[];
  corners: readonly number[];
  ink: string;
  isOn: boolean;
}

const LABEL_ROOM = 18;

/**
 * Dimension's width as what it is, how far apart the two sides stand: open
 * above and below one line, wider where the picture is taller, with the
 * record's own width dashed on both sides of it.
 */
export const paintOpening = (
  context: CanvasRenderingContext2D,
  { width, height, points, widest, grid, corners, ink, isOn }: IOpening,
): void => {
  const floor = height - LABEL_ROOM;
  const middle = floor / 2 + 8;
  const half = (value: number) => (value / widest) * (floor / 2 - 12);
  context.font = PLAIN_FONT;
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  grid.forEach(({ x, label }) => {
    const line = Math.round(x) + 0.5;
    context.strokeStyle = readInk(0.045);
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(line, 0);
    context.lineTo(line, floor);
    context.stroke();
    context.fillStyle = readInk(0.55);
    context.fillText(label, x, height - 4);
  });
  const outline = () => {
    context.beginPath();
    points.forEach(({ x, value }, index) =>
      index === 0
        ? context.moveTo(x, middle - half(value))
        : context.lineTo(x, middle - half(value)),
    );
    [...points]
      .reverse()
      .forEach(({ x, value }) => context.lineTo(x, middle + half(value)));
    context.closePath();
  };
  outline();
  const fill = context.createLinearGradient(0, 0, 0, floor);
  const lit = isOn ? 0.36 : 0.08;
  fill.addColorStop(0, `rgba(${ink}, ${lit})`);
  fill.addColorStop(0.5, `rgba(${ink}, 0.03)`);
  fill.addColorStop(1, `rgba(${ink}, ${lit})`);
  context.fillStyle = fill;
  context.fill();
  [1, -1].forEach((side) => {
    context.setLineDash([4, 5]);
    context.strokeStyle = readInk(0.28);
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(0, Math.round(middle + side * half(1)) + 0.5);
    context.lineTo(width, Math.round(middle + side * half(1)) + 0.5);
    context.stroke();
    context.setLineDash([]);
    context.beginPath();
    points.forEach(({ x, value }, index) =>
      index === 0
        ? context.moveTo(x, middle + side * half(value))
        : context.lineTo(x, middle + side * half(value)),
    );
    context.lineWidth = 8;
    context.strokeStyle = `rgba(${ink}, ${isOn ? 0.14 : 0})`;
    context.stroke();
    context.lineWidth = 2.25;
    context.strokeStyle = isOn ? `rgb(${ink})` : readInk(0.3);
    context.stroke();
  });
  context.strokeStyle = readInk(0.14);
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(0, Math.round(middle) + 0.5);
  context.lineTo(width, Math.round(middle) + 0.5);
  context.stroke();
  corners.forEach((x) => {
    const line = Math.round(x) + 0.5;
    context.strokeStyle = readInk(0.24);
    context.beginPath();
    context.moveTo(line, 0);
    context.lineTo(line, floor);
    context.stroke();
  });
};

/** The two sides' names on the field of points, where a sound of one side alone stands. */
export const paintFieldNames = (
  context: CanvasRenderingContext2D,
  centreX: number,
  centreY: number,
  radius: number,
): void => {
  const reach = radius * Math.SQRT1_2;
  context.strokeStyle = readInk(0.05);
  context.lineWidth = 1;
  [0.33, 0.66].forEach((share) => {
    context.beginPath();
    context.arc(centreX, centreY, radius * share, 0, Math.PI * 2);
    context.stroke();
  });
  context.beginPath();
  context.moveTo(centreX - reach, centreY - reach);
  context.lineTo(centreX + reach, centreY + reach);
  context.moveTo(centreX + reach, centreY - reach);
  context.lineTo(centreX - reach, centreY + reach);
  context.stroke();
  context.font = PLAIN_FONT;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = readInk(0.55);
  context.fillText('L', centreX - reach - 10, centreY - reach - 6);
  context.fillText('R', centreX + reach + 10, centreY - reach - 6);
};

/** A line with its own light under it: the one subject of a graph. */
export const strokeLit = (
  context: CanvasRenderingContext2D,
  ink: string,
  width: number,
): void => {
  context.lineJoin = 'round';
  context.lineWidth = width * 3.4;
  context.strokeStyle = `rgba(${ink}, 0.15)`;
  context.stroke();
  context.lineWidth = width;
  context.strokeStyle = `rgb(${ink})`;
  context.stroke();
};
