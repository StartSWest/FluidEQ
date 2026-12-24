/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IEqSettings } from '../../common/dsp/chain';
import { getEaseFactor } from '../../common/smoothing';
import halfLifeOfFrameStep from '../utils/frameStep';
import { SPECTRUM_FLOOR_DB } from './dspEqGraphScale';

/**
 * How a dynamic band is drawn as it works: the share of it that is applied
 * and the level it hears, each eased from what the engine last reported. For
 * the Equaliser's own graph (`DspEqGraph.tsx`) and for a theme's device
 * (`device/readers/eq.ts`), so a band opens at one pace in both.
 *
 * As half-lives: the steps it was tuned at, a frame at a time on a 60 Hz
 * screen, held to that speed on a screen of any rate.
 */
const OPEN_HALF_LIFE_MS = halfLifeOfFrameStep(0.05);
const SETTLE_HALF_LIFE_MS = halfLifeOfFrameStep(0.02);
const LEVEL_HALF_LIFE_MS = halfLifeOfFrameStep(0.12);
const LIGHT_HALF_LIFE_MS = halfLifeOfFrameStep(0.08);

/**
 * The share of a band drawn next, 0 to 1. Slow on purpose, and slower than
 * the band itself: the audio follows the material in milliseconds, and a
 * curve that darted at that speed was unreadable. Quicker to open than to
 * settle, so that it reads as cause and effect rather than as drift.
 */
export const easeShare = (
  shown: number,
  target: number,
  elapsedMs: number,
): number =>
  shown +
  (target - shown) *
    getEaseFactor(
      elapsedMs,
      target > shown ? OPEN_HALF_LIFE_MS : SETTLE_HALF_LIFE_MS,
    );

/** The level a band hears, in dBFS, as it is drawn next. */
export const easeHeard = (
  shown: number,
  heard: number,
  elapsedMs: number,
): number =>
  shown + (heard - shown) * getEaseFactor(elapsedMs, LEVEL_HALF_LIFE_MS);

/** Whether a band hears anything: at the scale's floor it is no reading. */
export const isHeard = (level: number | undefined): level is number =>
  level !== undefined && level > SPECTRUM_FLOOR_DB + 6;

/**
 * How bright the line of what a band hears is drawn next, 0 to 1. It fades
 * where there is nothing to hear and never blinks: a line that comes and goes
 * is read as a fault. By its own place over the threshold and not by the
 * share applied: that is zero while the rack stands idle, and the line stayed
 * dim above its threshold, the one moment it is there to tell. It goes on
 * brightening for the twelve decibels the band takes to full strength.
 */
export const easeLight = (
  shown: number,
  overThresholdDb: number,
  isAudible: boolean,
  elapsedMs: number,
): number => {
  const past = Math.max(0, Math.min(1, overThresholdDb / 12));
  const target = isAudible ? 0.3 + past * 0.68 : 0;
  return (
    shown + (target - shown) * getEaseFactor(elapsedMs, LIGHT_HALF_LIFE_MS)
  );
};

/** Whether the curve moves with the music: some band is dynamic and does something. */
export const hasDynamicBand = (eq: IEqSettings): boolean =>
  eq.bands.some((band) => band.enabled && band.dynamic && band.gainDb !== 0);
