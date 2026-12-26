/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { artColourFor } from '../../../common/instrumentArt';
import type {
  IMeterFlow,
  IMeterMotes,
  IMeterZonePictures,
} from '../../../common/meterObject';
import { HOT, OVER } from './meterArtKit';
import {
  pieceAt,
  pieceCount,
  pictureOf,
  travelOf,
  yAt,
  type IMeterObjectBox,
} from './meterObjectBox';
import {
  held,
  MOST_BULGE,
  MOST_TILT,
  type ILaneMotion,
} from './meterObjectMotion';
import type { IMeterObjectSheets } from './meterObjectSheets';

/**
 * What stands in an object meter's well (`common/meterObject.ts`): the lit
 * column up to its reading, its light, what runs through it and, for a
 * liquid, its surface.
 */

export interface IMeterLane extends IMeterObjectBox {
  context: CanvasRenderingContext2D;
  sheets: IMeterObjectSheets;
  index: number;
  /** The reading, 0 to 1. */
  level: number;
  motion: ILaneMotion;
}

type TZone = keyof IMeterZonePictures<unknown>;
const ZONE_RUNS: [TZone, number, number][] = [
  ['safe', 0, HOT],
  ['hot', HOT, OVER],
  ['over', OVER, 1],
];
/** The light over the reading's edge fades out over this many steps. */
const GLOW_STEPS = 6;
/** Points across a liquid's surface: enough that none is seen as a corner. */
const SURFACE_POINTS = 14;

/** The zone a fraction of the travel stands in. */
export const zoneAt = (fraction: number): TZone => {
  if (fraction >= OVER) {
    return 'over';
  }
  return fraction >= HOT ? 'hot' : 'safe';
};

/** The half of the box a channel's column and its light stand in. */
const halfOf = ({ object, boxWidth, index }: IMeterLane) => {
  const [left, right] = object.channels;
  const middle = (left + right) / 2;
  return index === 0
    ? { x: 0, width: middle }
    : { x: middle, width: boxWidth - middle };
};

/** A band of a sheet of the whole box, laid where it stands. */
const copyBand = (
  lane: IMeterLane,
  sheet: HTMLCanvasElement,
  y: number,
  height: number,
) => {
  const { context, ratio } = lane;
  if (height <= 0) {
    return;
  }
  const { x, width } = halfOf(lane);
  context.drawImage(
    sheet,
    x * ratio,
    y * ratio,
    width * ratio,
    height * ratio,
    x,
    y,
    width,
    height,
  );
};

export const drawGlow = (lane: IMeterLane) => {
  const { glow } = lane.object.column;
  const sheet = lane.sheets.glow;
  if (!glow || !sheet) {
    return;
  }
  const { context, boxHeight, level, motion } = lane;
  const y = yAt(lane, level);
  const step = (glow.blur * 1.6) / GLOW_STEPS;
  // It brightens a little when the sound hits, as a fire or a tube does.
  const strength = Math.min(1, glow.strength * (0.88 + motion.stir * 0.3));
  context.save();
  context.globalCompositeOperation = 'lighter';
  context.globalAlpha = strength;
  copyBand(lane, sheet, y, boxHeight - y);
  for (let index = 0; index < GLOW_STEPS; index += 1) {
    context.globalAlpha = strength * (1 - (index + 0.5) / GLOW_STEPS) ** 2;
    copyBand(lane, sheet, y - (index + 1) * step, step);
  }
  context.restore();
};

/**
 * How far the surface stands from the reading at a share across the well,
 * -1 to 1: down is positive. Its mean across the well is the reading: it
 * tips and bulges about it and ripples on it.
 */
export const surfaceAt = (
  { motion, object, level }: IMeterLane,
  across: number,
) => {
  const thick = object.column.liquid?.thick ?? 0;
  const ripple = (0.28 + motion.stir * 0.85) * (1 - thick * 0.8);
  const clock = motion.flow * 2.4;
  const shape =
    held(motion.tilt.at, MOST_TILT) * across +
    held(motion.bulge.at, MOST_BULGE) * 1.5 * (across * across - 1 / 3) +
    ripple *
      (Math.sin(across * 4.6 + clock * 2.1) * 0.6 +
        Math.sin(across * 7.9 - clock * 1.5) * 0.4);
  // Flat where there is nothing to slop, at the very foot.
  return shape * Math.min(1, level * 14);
};

/** The surface's near edge (`side` 1) or its far one (-1), left to right. */
const surfaceEdge = (lane: IMeterLane, side: number): [number, number][] => {
  const { object, index } = lane;
  const { column, channels } = object;
  const depth = column.liquid?.depth ?? 0;
  const y = yAt(lane, lane.level);
  return Array.from({ length: SURFACE_POINTS + 1 }, (_, point) => {
    const across = (point / SURFACE_POINTS) * 2 - 1;
    const round = Math.sqrt(Math.max(0, 1 - across * across));
    // The far edge tips the other way about: the surface is a tilted disc.
    return [
      channels[index] + (across * column.width) / 2,
      y + surfaceAt(lane, across) + side * depth * round,
    ];
  });
};

const trace = (
  context: CanvasRenderingContext2D,
  points: readonly [number, number][],
) =>
  points.forEach(([x, y], index) =>
    index === 0 ? context.moveTo(x, y) : context.lineTo(x, y),
  );

/** Keeps what follows inside the lit column: a flat edge, or a liquid's. */
const clipToLit = (lane: IMeterLane) => {
  const { context, object, index, level } = lane;
  const { column, channels } = object;
  const left = channels[index] - column.width / 2;
  const travel = travelOf(lane);
  // A piece may bulge under the floor; what runs or flows ends on it.
  const isRunning = column.liquid !== undefined || column.flow.length > 0;
  const floor = travel.top + travel.height + (isRunning ? 1.2 : 6);
  context.beginPath();
  if (column.liquid) {
    trace(context, surfaceEdge(lane, -1));
    context.lineTo(left + column.width, floor);
    context.lineTo(left, floor);
    context.closePath();
  } else {
    const y = yAt(lane, level);
    context.rect(left, y, column.width, Math.max(0, floor - y));
  }
  context.clip();
};

const drawSurface = (lane: IMeterLane) => {
  const { liquid } = lane.object.column;
  if (!liquid) {
    return;
  }
  const { context, isLight, level } = lane;
  const near = surfaceEdge(lane, 1);
  context.beginPath();
  trace(context, [...surfaceEdge(lane, -1), ...[...near].reverse()]);
  context.closePath();
  context.fillStyle = artColourFor(liquid.surface[zoneAt(level)], isLight);
  context.fill();
  context.beginPath();
  trace(context, near);
  context.lineWidth = 1;
  context.lineJoin = 'round';
  context.strokeStyle = artColourFor(liquid.edge, isLight);
  context.stroke();
};

/** A picture run up the lit part, over and over, moved on by `shift` pixels. */
const drawFlow = (lane: IMeterLane, flow: IMeterFlow, order: number) => {
  const image = pictureOf(lane, flow.picture);
  if (!image) {
    return;
  }
  const { context, object, index, motion } = lane;
  const { column, channels } = object;
  const travel = travelOf(lane);
  const top = yAt(lane, lane.level) - (column.liquid?.depth ?? 0) - MOST_TILT;
  const shift = motion.flow * flow.speed;
  const off = ((shift % flow.height) + flow.height) % flow.height;
  const sway = Math.sin(motion.flow * 1.3 + order * 2 + index) * flow.sway;
  context.save();
  context.globalCompositeOperation = flow.blend;
  context.globalAlpha = flow.alpha;
  for (
    let y = travel.top + travel.height - off;
    y + flow.height > top;
    y -= flow.height
  ) {
    if (y < travel.top + travel.height) {
      context.drawImage(
        image,
        channels[index] - column.width / 2 + sway,
        y,
        column.width,
        flow.height,
      );
    }
  }
  context.restore();
};

/**
 * A column whose material moves (`drift`, `fold`): each zone copied from a
 * run of its own material, where the zone stands and as far as is lit.
 */
const drawRuns = (
  lane: IMeterLane,
  runs: IMeterZonePictures<HTMLCanvasElement>,
) => {
  const { context, object, index, level, motion, ratio } = lane;
  const { column, channels } = object;
  const travel = travelOf(lane);
  const pitch = travel.height / pieceCount(column, travel.height);
  const { drift } = column;
  const run = drift
    ? motion.flow * drift.speed + drift.ride * level * travel.height
    : 0;
  const shift = ((run % pitch) + pitch) % pitch;
  // A bellows holds all its folds however far it is open.
  const press = column.rise === 'fold' ? Math.max(0.02, level) : 1;
  ZONE_RUNS.forEach(([zone, from, to]) => {
    const reach = Math.min(to, level);
    if (reach <= from) {
      return;
    }
    const y = yAt(lane, reach);
    const height = yAt(lane, from) - y;
    const source = ((1 - reach / press) * travel.height + shift) * ratio;
    context.drawImage(
      runs[zone],
      index * column.width * ratio,
      Math.max(0, source),
      column.width * ratio,
      (height / press) * ratio,
      channels[index] - column.width / 2,
      y,
      column.width,
      height,
    );
  });
};

/** The pieces that open one by one (`grow`). */
const drawGrowing = (lane: IMeterLane) => {
  const { context, object, index: channel, level } = lane;
  const { column, channels } = object;
  const travel = travelOf(lane);
  const count = pieceCount(column, travel.height);
  const full = Math.min(1, travel.height / count / column.pitch + 0.25);
  for (let index = 0; index < count; index += 1) {
    const middle = (index + 0.5) / count;
    const open = Math.max(0, Math.min(1, (level * count - index + 0.3) / 1.2));
    const name = pieceAt(column.pieces[zoneAt(middle)], index, channel);
    const image = name === undefined ? undefined : pictureOf(lane, name);
    if (image && open > 0) {
      // A flower opens fast and settles: the last of it is barely seen.
      const size = full * (1 - (1 - open) ** 3);
      const width = column.width * size;
      const height = column.height * size;
      const lean =
        Math.sin(lane.motion.flow * 1.7 + index * 1.9) * 0.09 +
        lane.motion.swing.at * 0.12;
      context.save();
      context.translate(channels[channel], yAt(lane, middle));
      context.rotate(lean);
      context.drawImage(image, -width / 2, -height / 2, width, height);
      context.restore();
    }
  }
};

/** The lamps lit whole, and the top one as far as the reading is into it. */
const drawCells = (lane: IMeterLane) => {
  const { context, boxHeight, level, object, sheets } = lane;
  const count = pieceCount(object.column, travelOf(lane).height);
  const whole = Math.min(count, Math.floor(level * count));
  const y = yAt(lane, whole / count);
  copyBand(lane, sheets.column, y, boxHeight - y);
  const part = level * count - whole;
  if (whole < count && part > 0) {
    const top = yAt(lane, (whole + 1) / count);
    context.save();
    context.globalAlpha = part;
    copyBand(lane, sheets.column, top, y - top);
    context.restore();
  }
};

export const drawColumn = (
  lane: IMeterLane,
  drawInside: (motes: IMeterMotes) => void,
) => {
  const { context, object, sheets, boxHeight } = lane;
  const { column } = object;
  if (lane.level <= 0) {
    return;
  }
  if (column.rise === 'grow') {
    drawGrowing(lane);
    return;
  }
  if (column.rise === 'cell') {
    drawCells(lane);
    return;
  }
  context.save();
  clipToLit(lane);
  if (sheets.runs) {
    drawRuns(lane, sheets.runs);
  } else {
    copyBand(lane, sheets.column, object.top - 12, boxHeight);
  }
  column.flow.forEach((flow, order) => drawFlow(lane, flow, order));
  object.motes.filter((motes) => motes.from === 'column').forEach(drawInside);
  context.restore();
  drawSurface(lane);
};
