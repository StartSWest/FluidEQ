/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { MeterStyle } from 'common/meterStyles';
import {
  averageAmplitudeOf,
  advanceRms,
  createRmsFollower,
} from '../outputRms';
import { type IOutputLevel, levelFraction } from '../outputLevel';
import { fillBetween, ladderRows } from './meterPaint';
import type { IStrip } from './meterStrip';
import { advanceVuNeedle, createVuNeedle, vuShareOf } from './meterVu';

/** What is over the RMS keeps this much of its own colour. */
const LIGHTER = 0.5;
/** The reading's edge is said whole: a two-pixel rule at the peak. */
const TIP = 2;

/**
 * The styles whose strip says the RMS as well as the peak: those where six
 * decibels between the two are seen at a glance (Ivan, 2026-12-24: "where it
 * makes sense"). The LEDs are four decibels each, so the gap is one half-lit
 * lamp, which reads as a broken one; and a slab of the leaning pile is shaded
 * already, so a paler one is only one more shade. Both stay the peak's, with
 * the RMS in its figure; the needle is a VU (`meterVu.ts`).
 */
export const tellsHeard = (style: MeterStyle): boolean =>
  style !== 'leds' && style !== 'stack';

/**
 * The part of a reading between the RMS and the peak, laid back towards the
 * slot: one drawing tells both, solid as far as the music is loud and lighter
 * as far as it reaches. Painted over what the style drew and nowhere else, so
 * that all of them take it alike.
 */
export const drawLighter = (strip: IStrip, style: MeterStyle, well: string) => {
  const { pen, inner, channel } = strip;
  const { rms } = channel;
  if (rms === undefined || rms >= channel.level) {
    return;
  }
  const { context } = pen;
  const rows = ladderRows(style, inner.height);
  // A lamp is solid or lighter whole, never cut across.
  const onRow = (share: number) =>
    rows ? Math.round(share * rows) / rows : share;
  const reach = onRow(channel.level) * inner.height;
  const solid = onRow(rms) * inner.height;
  const tip = rows ? 0 : TIP;
  if (reach - tip <= solid) {
    return;
  }
  const left = inner.x;
  const right = inner.x + inner.width;
  context.save();
  context.globalCompositeOperation = 'source-atop';
  context.globalAlpha = 1 - LIGHTER;
  context.fillStyle = well;
  if (style === 'center') {
    // It grows both ways from the middle, each arm half as long.
    const middle = inner.y + inner.height / 2;
    const [outer, inside] = [reach / 2 - tip, solid / 2];
    fillBetween(pen, left, middle - outer, right, middle - inside);
    fillBetween(pen, left, middle + inside, right, middle + outer);
  } else {
    const floor = inner.y + inner.height;
    fillBetween(pen, left, floor - reach + tip, right, floor - solid);
  }
  context.restore();
};

export interface IChannelLoudness {
  rmsDb: number;
  /** The RMS as a share of the strip. */
  rms: number;
  /** Where a VU's needle stands on its scale. */
  vu: number;
}

const createChannel = () => ({
  follower: createRmsFollower(),
  needle: createVuNeedle(),
});

/** Each channel's RMS and needle, followed from frame to frame. */
export const createMeterLoudness = () => {
  let channels: ReturnType<typeof createChannel>[] = [];
  return (
    fresh: readonly number[] | undefined,
    published: readonly IOutputLevel[],
    elapsedMs: number,
  ): IChannelLoudness[] => {
    // Nothing captured any more: the readings there were fall to rest.
    const amplitudes =
      fresh ??
      (published.length > 0
        ? published.map(averageAmplitudeOf)
        : channels.map(() => 0));
    if (channels.length !== amplitudes.length) {
      channels = amplitudes.map(createChannel);
    }
    return channels.map(({ follower, needle }, index) => {
      const amplitude = amplitudes[index];
      const rmsDb = advanceRms(follower, amplitude, elapsedMs);
      return {
        rmsDb,
        rms: levelFraction(rmsDb),
        vu: advanceVuNeedle(needle, vuShareOf(amplitude), elapsedMs),
      };
    });
  };
};
