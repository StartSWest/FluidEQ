/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { artColourFor } from '../../../common/instrumentArt';
import type { IMeterHead, IMeterMotes } from '../../../common/meterObject';
import { HOT, OVER, type IMeterArtChannel } from './meterArtKit';
import { chipLines, type IChipPlace } from './meterPrint';
import {
  pictureOf,
  travelOf,
  yAt,
  type IMeterObjectBox,
} from './meterObjectBox';
import { drawColumn, drawGlow, type IMeterLane } from './meterObjectColumn';
import { drawDials, type IMeterDialSheets } from './meterObjectDial';
import {
  motionAtRest,
  moveObject,
  objectMoves,
  type IMeterObjectMotion,
} from './meterObjectMotion';
import {
  meterObjectSheets,
  type IMeterObjectSheets,
} from './meterObjectSheets';

/**
 * ONE FRAME OF AN OBJECT METER (`common/meterObject.ts`): the case, as much
 * of the lit column as each reading reaches, what rides on it, the glass and
 * the scale, then the pointer at the exact reading, the held peak and the
 * clip lamp. The still parts are copied from sheets (`meterObjectSheets.ts`),
 * the moving ones placed by `meterObjectMotion.ts`.
 */

export interface IMeterObjectFrame extends IMeterObjectBox {
  context: CanvasRenderingContext2D;
  isOff: boolean;
  channels: IMeterArtChannel[];
  /** The page's clock, in milliseconds, for the parts that move by it. */
  now: number;
}

/** What one frame hands the next: the sheets, and how everything was moving. */
export interface IMeterObjectState {
  sheets: IMeterObjectSheets | undefined;
  /** The sheets of a meter with needles (`IMeterDial`), which needs no others. */
  dials: IMeterDialSheets | undefined;
  motion: IMeterObjectMotion;
  /** The letters' lift, and the name and width it was measured for. */
  lift: { key: string; value: number } | undefined;
}

export const meterObjectState = (): IMeterObjectState => ({
  sheets: undefined,
  dials: undefined,
  motion: motionAtRest(),
  lift: undefined,
});

/** Under this the reading is at rest: nothing rises, nothing sparks. */
const STILL = 0.004;
/** Half the run over which a head turns from one zone's picture to the next. */
const HEAD_TURN = 0.006;

/** The head's pictures at a level, each with how much of it shows. */
const headMix = (head: IMeterHead, level: number): [string, number][] => {
  const past = (mark: number) =>
    Math.max(0, Math.min(1, (level - mark + HEAD_TURN) / (2 * HEAD_TURN)));
  const hot = past(HOT);
  const over = past(OVER);
  // Each is laid whole under the next one's share, so the head never thins.
  return [
    [head.safe, hot < 1 ? 1 : 0],
    [head.hot, over < 1 ? hot : 0],
    [head.over, over],
  ];
};

/** The wing as it is and mirrored, each beating about its root. */
const drawWings = (lane: IMeterLane, head: IMeterHead, now: number) => {
  const { wings } = head;
  const image = wings ? pictureOf(lane, wings.picture) : undefined;
  if (!wings || !image) {
    return;
  }
  const { context, motion, index } = lane;
  const beat = Math.sin((now / 1000) * wings.rate * 2 * Math.PI + index);
  // A wing at rest is folded half way; with sound it beats.
  const open = lane.level > STILL ? 0.72 + 0.28 * beat : 0.6;
  [-1, 1].forEach((side) => {
    context.save();
    context.scale(side, 1);
    context.translate(wings.x, wings.y);
    context.rotate(motion.swing.at * 0.1 - (1 - open) * 0.5);
    context.drawImage(
      image,
      0,
      -wings.height / 2,
      wings.width * (0.55 + 0.45 * open),
      wings.height,
    );
    context.restore();
  });
};

const drawHead = (lane: IMeterLane, now: number) => {
  const { head, channels } = lane.object;
  if (!head) {
    return;
  }
  const { context, level, motion, index } = lane;
  const isLive = level > STILL;
  const hover = isLive ? Math.sin(now / 420 + index * 2) * head.bob : 0;
  context.save();
  context.translate(
    channels[index],
    yAt(lane, level) + hover - (head.isLoose ? motion.toss.at : 0),
  );
  drawWings(lane, head, now);
  // The two channels turn opposite ways, as two gears either side of a rack.
  const way = index === 0 ? 1 : -1;
  const turned = way * (head.turn * motion.level + head.spin * motion.flow);
  const swung = Math.tanh(motion.swing.at) * head.swing;
  if (turned !== 0 || swung !== 0) {
    const pivot = head.height * (head.pivot - head.above);
    context.translate(0, pivot);
    context.rotate(((turned + swung) * Math.PI) / 180);
    context.translate(0, -pivot);
  }
  const place = [
    -head.width / 2,
    -head.height * head.above,
    head.width,
    head.height,
  ] as const;
  const mix = headMix(head, level);
  mix.forEach(([name, share], at) => {
    const isCovered = mix.some(
      ([other, more], next) => next > at && other === name && more >= 1,
    );
    const image = share > 0 && !isCovered ? pictureOf(lane, name) : undefined;
    if (image) {
      context.globalAlpha = share;
      context.drawImage(image, ...place);
    }
  });
  const still = head.still ? pictureOf(lane, head.still) : undefined;
  if (still) {
    context.globalAlpha = 1;
    context.rotate(((turned + swung) * -Math.PI) / 180);
    context.drawImage(still, ...place);
  }
  context.restore();
};

/** A steady fraction of its own for each mote, so none moves with another. */
const seedOf = (index: number, salt: number) => {
  const value = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

const drawMotes = (lane: IMeterLane, motes: IMeterMotes) => {
  const image = pictureOf(lane, motes.picture);
  const { context, object, level, motion, index: channel } = lane;
  if (!image || level <= STILL) {
    return;
  }
  const travel = travelOf(lane);
  const top = yAt(lane, level);
  const foot = travel.top + travel.height;
  const isInside = motes.from === 'column';
  const reach = isInside ? foot - top : motes.reach;
  // A short column holds fewer: twelve bubbles in ten pixels are a froth.
  const count = isInside
    ? Math.min(motes.count, Math.ceil(reach / 14))
    : motes.count;
  context.save();
  for (let index = 0; index < count; index += 1) {
    const seed = seedOf(index, channel);
    const pace = motes.speed * (0.7 + 0.6 * seedOf(index, channel + 5));
    const run = isInside ? travel.height : reach;
    const gone = (((seed + motion.flow * 1.6 * (pace / run)) % 1) + 1) % 1;
    // What falls onto the head comes the other way, from its reach.
    const risen = motes.from === 'above' ? (1 - gone) * reach : gone * run;
    const y = isInside ? foot - risen : top - risen;
    const size = 0.55 + 0.45 * seedOf(index, channel + 9);
    const wander =
      Math.sin(motion.flow * 2 + seed * 20) * motes.sway +
      (seedOf(index, channel + 3) - 0.5) *
        Math.max(0, object.column.width - motes.width - 4);
    // Inside, a mote fades as it meets the surface; free, as it goes.
    const fade = isInside
      ? Math.min(1, Math.max(0, (y - top) / 6), risen / 6)
      : Math.min(1, gone * 6) * (1 - gone);
    if (fade > 0) {
      context.globalAlpha = Math.min(1, fade);
      context.drawImage(
        image,
        object.channels[channel] + wander - (motes.width * size) / 2,
        y - (motes.height * size) / 2,
        motes.width * size,
        motes.height * size,
      );
    }
  }
  context.restore();
};

/** Where the reading stands on the scale: the same mark, mirrored, for the right. */
const drawPointer = (lane: IMeterLane) => {
  const { pointer } = lane.object;
  const image = pointer ? pictureOf(lane, pointer.picture) : undefined;
  if (!pointer || !image) {
    return;
  }
  const { context, index, level } = lane;
  context.save();
  context.translate(pointer.x[index] ?? 0, yAt(lane, level));
  context.scale(index === 0 ? 1 : -1, 1);
  context.drawImage(
    image,
    -pointer.width / 2,
    -pointer.height / 2,
    pointer.width,
    pointer.height,
  );
  context.restore();
};

const drawMarks = (
  lane: IMeterLane,
  { peak: held, warn }: IMeterArtChannel,
) => {
  const { context, index, object } = lane;
  const { peak, lamp, channels } = object;
  const x = channels[index];
  const peakImage = pictureOf(lane, peak.picture);
  if (peakImage && held > STILL) {
    context.drawImage(
      peakImage,
      x - peak.width / 2,
      yAt(lane, held) - peak.height / 2,
      peak.width,
      peak.height,
    );
  }
  const lampImage = pictureOf(lane, lamp.picture);
  if (lampImage && warn > 0) {
    context.save();
    context.globalAlpha = warn;
    context.drawImage(
      lampImage,
      lamp.x[index] - lamp.width / 2,
      lamp.y - lamp.height / 2,
      lamp.width,
      lamp.height,
    );
    context.restore();
  }
};

/**
 * Where the look's name is printed: on the case's own foot, without a pill,
 * and over the seam, the inlay or the painted border that runs along its edge.
 */
export const objectChipPlace = (
  frame: Pick<
    IMeterObjectFrame,
    'object' | 'isLight' | 'boxWidth' | 'boxHeight'
  >,
): IChipPlace => ({
  bottom: frame.boxHeight - 6,
  maxWidth: frame.boxWidth - 6,
  height: 11,
  ink: artColourFor(frame.object.name, frame.isLight),
  isBare: true,
  // A second line has its room from both sides: a little lower, never as far
  // as the border along the case's foot, and the channels' letters a little
  // higher (`objectLetterLift`). Dropped the whole of it, to clear the
  // letters alone, it was written over the border: "HOUSE METER" across
  // Gingerbread house's candy (2026-12-24). In Italian 47 of the 60 themes'
  // names take two lines.
  twoLines: { drop: 2, size: 6.5 },
});

/**
 * How much higher the channels' letters stand over a name on two lines: at 3
 * they touched the walnut round Walnut workshop's wells.
 */
const TWO_LINE_LIFT = 2;

/**
 * How much higher the channels' letters stand for this name in this box. It
 * is measured once for each: the meter asks on every frame.
 */
export const objectLetterLift = (
  frame: Pick<
    IMeterObjectFrame,
    'context' | 'object' | 'isLight' | 'boxWidth' | 'boxHeight'
  >,
  name: string | undefined,
  state: IMeterObjectState,
): number => {
  if (name === undefined) {
    return 0;
  }
  const key = `${frame.boxWidth} ${name}`;
  if (state.lift?.key !== key) {
    const lines = chipLines(frame.context, name, objectChipPlace(frame));
    state.lift = { key, value: lines > 1 ? TWO_LINE_LIFT : 0 };
  }
  return state.lift.value;
};

const REST: IMeterArtChannel = { level: 0, peak: 0, warn: 0 };

/**
 * Draws a frame over what `state` holds and answers whether another is
 * wanted. Nothing is drawn while a picture is still decoding: its arrival
 * asks for a frame (`watchArtImages`).
 */
export const drawMeterObject = (
  frame: IMeterObjectFrame,
  state: IMeterObjectState,
): boolean => {
  const { context, object, boxWidth, boxHeight, isOff, now } = frame;
  const readings = object.channels.map((_, index) =>
    isOff ? REST : (frame.channels[index] ?? frame.channels[0] ?? REST),
  );
  if (object.dial) {
    // The needles have no motion of their own: they move as the reading does.
    state.dials = drawDials(context, frame, object.dial, readings, state.dials);
    return false;
  }
  const sheets = meterObjectSheets(frame, state.sheets);
  state.sheets = sheets;
  if (!sheets) {
    return false;
  }
  const travel = travelOf(frame);
  moveObject(
    state.motion,
    readings.map(({ level }) => level * travel.height),
    now,
    object,
  );
  const lanes = readings.map((reading, index): IMeterLane => ({
    ...frame,
    sheets,
    index,
    level: reading.level,
    motion: state.motion.lanes[index],
  }));
  context.drawImage(sheets.base, 0, 0, boxWidth, boxHeight);
  lanes.forEach((lane) => {
    if (lane.level > STILL) {
      drawGlow(lane);
    }
    drawColumn(lane, (motes) => drawMotes(lane, motes));
    if (object.head?.isUnder) {
      drawHead(lane, now);
    }
  });
  context.drawImage(sheets.front, 0, 0, boxWidth, boxHeight);
  lanes.forEach((lane, index) => {
    if (object.head && !object.head.isUnder) {
      drawHead(lane, now);
    }
    object.motes
      .filter((motes) => motes.from !== 'column')
      .forEach((motes) => drawMotes(lane, motes));
    if (!isOff) {
      drawPointer(lane);
    }
    drawMarks(lane, readings[index]);
  });
  return objectMoves(state.motion);
};
