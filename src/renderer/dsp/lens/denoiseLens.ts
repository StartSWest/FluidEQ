/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

import { readDspDenoiseMeter } from '../store';
import { dimPlot, level, reach, tag, type ILens } from './lensKit';

/**
 * Denoise's dials on its own graph (Ivan, 2026-12-23: "in denoise also wanna
 * see things in the graph that represent what I am tuning"). Hiss works under
 * the floor the graph already draws, so its dials are drawn against that
 * floor, in the graph's own decibels; clicks are moments, which a graph of
 * frequencies has no place for, so theirs is a small picture of time.
 */
type TLensPainter = (lens: ILens) => void;

/** The floor the stage measures, or where a record's usually stands. */
const floorDb = (): number => {
  const db = readDspDenoiseMeter().noiseFloorDb;
  return db > -119 ? db : -84;
};

const up = (lens: ILens, db: number) =>
  lens.plot.y?.(db) ?? (lens.plot.top + lens.plot.floor) / 2;

const zone = (
  lens: ILens,
  from: number,
  to: number,
  ink: string,
  strength = 0.24,
): void => {
  const { context, plot } = lens;
  context.fillStyle = `rgba(${ink}, ${strength})`;
  context.fillRect(
    plot.left,
    Math.min(from, to),
    plot.right - plot.left,
    Math.abs(to - from),
  );
};

/** How far under the floor the hiss is pushed: the floor, the depth, the fall. */
const pushedDown =
  (depthOf: (lens: ILens) => number): TLensPainter =>
  (lens) => {
    const { plot, ink } = lens;
    const floor = floorDb();
    const from = up(lens, floor);
    const to = up(lens, floor - depthOf(lens));
    dimPlot(lens);
    zone(lens, from, to, ink.second);
    level(lens, from, {}, ink.ink);
    level(lens, to);
    [0.2, 0.4, 0.6, 0.8].forEach((share) =>
      reach(
        lens,
        plot.left + (plot.right - plot.left) * share,
        from,
        to,
        ink.second,
      ),
    );
    tag(lens, undefined, Math.min(from, to) - 78);
  };

/** What counts as hiss: everything under a line this far over the floor. */
const countedAsHiss: TLensPainter = (lens) => {
  const { plot, ink, dial } = lens;
  const line = up(lens, floorDb() + dial.value);
  dimPlot(lens);
  zone(lens, line, plot.floor, ink.first, 0.13);
  level(lens, up(lens, floorDb()), {}, ink.ink);
  level(lens, line, {}, ink.first);
  tag(lens, undefined, line - 78);
};

interface IPanel {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** A small well in the graph's lower half, for a picture of time. */
const panel = ({ context, plot, ink }: ILens): IPanel => {
  const width = Math.min(560, (plot.right - plot.left) * 0.8);
  const height = Math.min(170, (plot.floor - plot.top) * 0.55);
  const left = (plot.left + plot.right - width) / 2;
  const top = plot.floor - height - 12;
  context.beginPath();
  context.roundRect(left, top, width, height, 10);
  context.fillStyle = `rgba(${ink.well}, 0.94)`;
  context.fill();
  context.strokeStyle = `rgba(${ink.first}, 0.3)`;
  context.lineWidth = 1;
  context.stroke();
  return {
    left: left + 14,
    top: top + 12,
    width: width - 28,
    height: height - 24,
  };
};

/** The same unevenness at every turn of the dial: a wobble, never chance. */
const wobble = (step: number) =>
  Math.sin(step * 12.9898) * 0.5 +
  Math.sin(step * 4.1414 + 1.3) * 0.3 +
  Math.sin(step * 0.37) * 0.2;

const STEPS = 72;

/** The reduction from one moment to the next, as measured and as smoothed. */
const smoothed: TLensPainter = (lens) => {
  const { context, ink, dial } = lens;
  dimPlot(lens);
  const box = panel(lens);
  const middle = box.top + box.height / 2;
  const reachOf = Math.max(0, Math.round(dial.value * 16));
  const raw = Array.from({ length: STEPS + 1 }, (_, step) => wobble(step));
  const calm = raw.map((_, step) => {
    const near = raw.slice(
      Math.max(0, step - reachOf),
      Math.min(raw.length, step + reachOf + 1),
    );
    return near.reduce((sum, value) => sum + value, 0) / near.length;
  });
  const draw = (line: readonly number[]) => {
    context.beginPath();
    line.forEach((value, step) => {
      const x = box.left + (box.width * step) / STEPS;
      const y = middle - value * box.height * 0.42;
      if (step === 0) {
        context.moveTo(x, y);
      } else {
        context.lineTo(x, y);
      }
    });
    context.stroke();
  };
  context.lineJoin = 'round';
  context.lineWidth = 1.25;
  context.strokeStyle = `rgba(${ink.ink}, 0.35)`;
  draw(raw);
  context.lineWidth = 7;
  context.strokeStyle = `rgba(${ink.first}, 0.18)`;
  draw(calm);
  context.lineWidth = 2.25;
  context.strokeStyle = `rgb(${ink.first})`;
  draw(calm);
  tag(lens);
};

/** Clicks of several sizes, and the line a click has to pass to be repaired. */
const SPIKES = [0.34, 0.92, 0.5, 0.2, 0.74, 0.42, 0.62, 0.28, 0.84];

const caught: TLensPainter = (lens) => {
  const { context, ink, dial } = lens;
  dimPlot(lens);
  const box = panel(lens);
  const base = box.top + box.height;
  const line = base - box.height * (1 - dial.value * 0.82);
  SPIKES.forEach((size, at) => {
    const x = box.left + (box.width * (at + 0.5)) / SPIKES.length;
    const top = base - box.height * size;
    const isCaught = top <= line;
    context.lineCap = 'round';
    context.lineWidth = isCaught ? 3 : 2;
    context.strokeStyle = isCaught
      ? `rgb(${ink.second})`
      : `rgba(${ink.ink}, 0.3)`;
    context.beginPath();
    context.moveTo(x, base);
    context.lineTo(x, top);
    context.stroke();
  });
  context.lineCap = 'butt';
  context.setLineDash([5, 4]);
  context.lineWidth = 1.5;
  context.strokeStyle = `rgb(${ink.first})`;
  context.beginPath();
  context.moveTo(box.left, Math.round(line) + 0.5);
  context.lineTo(box.left + box.width, Math.round(line) + 0.5);
  context.stroke();
  context.setLineDash([]);
  tag(lens);
};

/** The longest damage bridged: the sound either side of it, and the bridge. */
const LONGEST_SAMPLES = 128;

const bridged: TLensPainter = (lens) => {
  const { context, ink, dial } = lens;
  dimPlot(lens);
  const box = panel(lens);
  const middle = box.top + box.height / 2;
  const gap = (box.width * 0.62 * dial.value) / LONGEST_SAMPLES;
  const from = box.left + (box.width - gap) / 2;
  const to = from + gap;
  const wave = (x: number) =>
    middle - Math.sin((x - box.left) / 21) * box.height * 0.36;
  const sound = (begin: number, end: number) => {
    context.beginPath();
    for (let x = begin; x <= end; x += 2) {
      if (x === begin) {
        context.moveTo(x, wave(x));
      } else {
        context.lineTo(x, wave(x));
      }
    }
    context.lineTo(end, wave(end));
    context.stroke();
  };
  context.lineJoin = 'round';
  context.lineWidth = 1.75;
  context.strokeStyle = `rgba(${ink.ink}, 0.5)`;
  sound(box.left, from);
  sound(to, box.left + box.width);
  context.fillStyle = `rgba(${ink.second}, 0.16)`;
  context.fillRect(from, box.top, gap, box.height);
  context.lineWidth = 2.5;
  context.strokeStyle = `rgb(${ink.first})`;
  sound(from, to);
  tag(lens);
};

const DENOISE_LENS: Record<string, TLensPainter> = {
  'denoise.hiss.amount': pushedDown(
    (lens) => lens.dial.value * Math.abs(lens.of('denoise.hiss.limit') ?? 6),
  ),
  'denoise.hiss.limit': pushedDown((lens) => Math.abs(lens.dial.value)),
  'denoise.hiss.sensitivity': countedAsHiss,
  'denoise.hiss.smoothing': smoothed,
  'denoise.clicks.sensitivity': caught,
  'denoise.clicks.maxRepair': bridged,
};

export default DENOISE_LENS;
