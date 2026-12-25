/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IDeviceFit, IDeviceRoom } from './deviceFit';
import type { IDevicePlace, IDevicePlan } from './devicePiece';

/**
 * THE METER OF A THEME, BY ITSELF. A theme draws its left column whole, the
 * meter a part of that drawing, so a meter bought alone is the same drawing
 * seen through a window as large as the meter: never another meter in its
 * colours (Ivan, 2026-12-25: "make sure all parts are real").
 */

/** What a theme's column calls the place of its meter. */
const METER = 'meter.menu';
/** The height a column is asked for before its own plan is known. */
const FIRST_HEIGHT = 784;
/** One gives the meter's figures alone as its place, the light over them. */
const LEAST_HEIGHT = 120;
/** What the column keeps round its drawing. */
const EDGE = 4;
/** What a dial's own figure takes under it, which is no part of its place. */
const UNDER_A_DIAL = 38;
/**
 * One stands beside the hands, from head to foot: its scale reaches past its
 * place, and its figures run on under the hands, where they would be cut.
 */
const BESIDE = { width: 60, scale: 4, figures: 52 };
/** As wide as nearly every theme drew it; the odd ones are fitted by `width`. */
const METER_WIDTH = 116;

export type TMeterPlace = Pick<IDevicePlace, 'x' | 'y' | 'w' | 'h'>;

/** Where the meter stands on the column, in the drawing's units. */
export const meterPlaceOf = ({
  places,
  height,
}: Pick<IDevicePlan, 'places' | 'height'>): TMeterPlace | undefined => {
  const place = places[METER];
  if (!place) {
    return undefined;
  }
  const { x, y, w, h } = place;
  if (w < BESIDE.width) {
    return { x, y, w: w + BESIDE.scale, h: h - BESIDE.figures };
  }
  if (h >= LEAST_HEIGHT) {
    // One writes its figures under its place, at the foot of the column.
    const isLast = Object.entries(places).every(
      ([id, hand]) => id === METER || hand.y < y + h,
    );
    return { x, y, w, h: isLast ? Math.max(h, height - EDGE - y) : h };
  }
  // Its light is all there is between the last of the hands and its figures.
  const foot = Object.entries(places)
    .filter(([id, hand]) => id !== METER && hand.y + hand.h <= y)
    .reduce((last, [, hand]) => Math.max(last, hand.y + hand.h), 0);
  const top = foot + UNDER_A_DIAL;
  return { x, y: top, w, h: y + h - top };
};

/**
 * The column as high as makes its meter the shape of the room: what is over
 * the meter keeps its height, and the meter takes all the rest. `over` is that
 * height, known from the first plan; a meter of round dials grows less, and is
 * shown whole in the middle of its room.
 */
export const meterFit = (over: number | undefined): IDeviceFit => ({
  from: 'box',
  win: () => 'a',
  size: ({ width, height }: IDeviceRoom) => ({
    H:
      over === undefined || width < 1
        ? FIRST_HEIGHT
        : Math.round(over + (height * METER_WIDTH) / width),
  }),
  width: (room, plan) => {
    const place = meterPlaceOf(plan);
    return place
      ? plan.width * Math.min(room.width / place.w, room.height / place.h)
      : 0;
  },
});
