/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IDynamicsBandLive, IDynamicsMark } from '../../dsp/dynamicsLive';
import { TRAIL_LENGTH } from '../../dsp/dynamicsLive';
import { PLOT_LOW_DB } from '../../dsp/dynamicsPlot';
import type { IDynamicsBus } from '../../dsp/useDynamicsLive';
import type { TDeviceReader } from '../deviceDesk';
import type { TDeviceReading } from '../devicePiece';

/**
 * Dynamics' readings for a device: the card's own (`useDynamicsLive`), which
 * reads the engine once a frame whether a theme draws the page or not.
 *
 * Steady, as every reading of a device (Ivan, 2026-12-23, using them: "glichy
 * updating, all needs to be smooth no super fast or gluchy"). What is printed,
 * a band's figure and its word, is the page's own steady one (`said`: four a
 * second, the mean of half a second). What moves, a needle, a bar or a bee on
 * its comb, is eased here: a page's dot is five pixels wide and may follow
 * every report, a device's whole picture may not.
 */

/** The bands by the names a device's hands and readings have for them. */
export const DYNAMICS_BAND_IDS = ['low', 'mid', 'high'] as const;

/** Half the way to a louder moment; about a tenth of a second to be there. */
const RISE_HALF_MS = 45;
/** Half the way to more lift or more hold. */
const WORK_HALF_MS = 90;
/** Half the way back: a quieter moment, a lift or a hold that lets go. */
const FALL_HALF_MS = 240;
/**
 * Half the way down once the sound has stopped. The board draws for 700 ms
 * more, and from the loudest there is this reaches the floor within 600.
 */
const REST_HALF_MS = 80;
/** This near the floor a dot that is on its way out has arrived. */
const AT_REST_DB = 0.5;
/** A page that was out of sight is not eased through all the time it missed. */
const LONGEST_FRAME_MS = 100;
/** Under the floor for this long, a band that went quiet leaves the picture. */
const QUIET_MS = 1000;
/** Between two marks of the trail. */
const TRAIL_STEP_MS = 16;

const towards = (
  from: number,
  to: number,
  halfMs: number,
  elapsedMs: number,
): number => from + (to - from) * (1 - 2 ** (-elapsedMs / halfMs));

/** A swing either way: quick as it grows, slow as it lets go. */
const swing = (from: number, to: number, elapsedMs: number): number =>
  towards(
    from,
    to,
    Math.abs(to) > Math.abs(from) ? WORK_HALF_MS : FALL_HALF_MS,
    elapsedMs,
  );

const createBand = () => {
  let shown: IDynamicsMark | undefined;
  let trail: IDynamicsMark[] = [];
  let trailAt = Number.NEGATIVE_INFINITY;
  let lowestDb = 0;
  let highestDb = 0;
  let saidDb = NaN;
  let quietMs = 0;

  const reset = () => {
    shown = undefined;
    quietMs = 0;
    trail = [];
    trailAt = Number.NEGATIVE_INFINITY;
    lowestDb = 0;
    highestDb = 0;
    saidDb = NaN;
  };

  /** Where it has been, one mark every step whatever the screen's rate is. */
  const leaveMark = (now: number, mark: IDynamicsMark) => {
    if (now - trailAt >= TRAIL_STEP_MS) {
      trail = [...trail, mark].slice(-TRAIL_LENGTH);
      trailAt = now;
    }
  };

  const follow = (now: number, elapsedMs: number, band: IDynamicsBandLive) => {
    // A band under the floor has no place of its own. It sinks to the floor
    // and stands there until it has been quiet for a while: near silence the
    // blocks fall on both sides of it, and a dot that came and went with each
    // of them blinked.
    quietMs = band.now ? 0 : quietMs + elapsedMs;
    const sinking =
      shown && quietMs < QUIET_MS
        ? { levelDb: PLOT_LOW_DB, gainDb: shown.gainDb }
        : undefined;
    const goal = band.now ?? sinking;
    if (!goal || !shown) {
      shown = goal;
      trail = [];
      return;
    }
    leaveMark(now, shown);
    shown = {
      levelDb: towards(
        shown.levelDb,
        goal.levelDb,
        goal.levelDb > shown.levelDb ? RISE_HALF_MS : FALL_HALF_MS,
        elapsedMs,
      ),
      gainDb: swing(shown.gainDb, goal.gainDb, elapsedMs),
    };
  };

  /** The sound has stopped: down to the floor, and then out of the picture. */
  const settle = (now: number, elapsedMs: number) => {
    saidDb = NaN;
    if (!shown || shown.levelDb < PLOT_LOW_DB + AT_REST_DB) {
      reset();
      return;
    }
    leaveMark(now, shown);
    shown = {
      levelDb: towards(shown.levelDb, PLOT_LOW_DB, REST_HALF_MS, elapsedMs),
      gainDb: towards(shown.gainDb, 0, REST_HALF_MS, elapsedMs),
    };
    lowestDb = towards(lowestDb, 0, REST_HALF_MS, elapsedMs);
    highestDb = towards(highestDb, 0, REST_HALF_MS, elapsedMs);
  };

  return {
    reset,
    settle,
    step: (
      now: number,
      elapsedMs: number,
      band: IDynamicsBandLive,
      said: IDynamicsBandLive | undefined,
    ) => {
      follow(now, elapsedMs, band);
      lowestDb = swing(lowestDb, band.lowestDb, elapsedMs);
      highestDb = swing(highestDb, band.highestDb, elapsedMs);
      // The figure stands for as long as the band is in the picture.
      saidDb = said?.now?.gainDb ?? (shown ? saidDb : NaN);
    },
    read: (): Readonly<Record<string, TDeviceReading>> => ({
      level: shown?.levelDb ?? NaN,
      gain: shown?.gainDb ?? NaN,
      said: saidDb,
      lowest: lowestDb,
      highest: highestDb,
      trailLevel: Float32Array.from(trail, (mark) => mark.levelDb),
      trailGain: Float32Array.from(trail, (mark) => mark.gainDb),
    }),
  };
};

const startDynamicsReader = (bus: IDynamicsBus): TDeviceReader => {
  const bands = DYNAMICS_BAND_IDS.map(() => createBand());
  let before: number | undefined;
  return (now, isPlaying) => {
    const elapsedMs =
      before === undefined
        ? 0
        : Math.min(LONGEST_FRAME_MS, Math.max(0, now - before));
    before = now;
    const frame = bus.last();
    const readings: Record<string, TDeviceReading> = {};
    DYNAMICS_BAND_IDS.forEach((id, index) => {
      const band = frame?.bands[index];
      const isFollowing =
        band?.state === 'untouched' ||
        band?.state === 'lifting' ||
        band?.state === 'holding';
      // Sound that stops is said at once in words, and its hands come to rest by
      // their own fall. A stage switched off has nothing to show.
      if (!isPlaying) {
        bands[index].settle(now, elapsedMs);
      } else if (band && isFollowing) {
        bands[index].step(now, elapsedMs, band, frame?.said[index]);
      } else {
        bands[index].reset();
      }
      Object.entries(bands[index].read()).forEach(([name, reading]) => {
        readings[`${id}.${name}`] = reading;
      });
    });
    return readings;
  };
};

export default startDynamicsReader;
