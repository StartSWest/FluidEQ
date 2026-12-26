/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { getEaseFactor } from '../../../common/smoothing';
import type { IShownChannels } from '../../audio/channelReader';
import type { ILiveAudioFrame } from '../../audio/liveFrameStore';
import { createSteadyReading } from '../../dsp/steadyReading';
import type { ILiveFrame } from '../../graph/liveFrameReader';
import {
  LEVEL_FLOOR_DB,
  advanceLevel,
  amplitudeToDb,
  createLevelFollower,
  type ILevelFollower,
} from '../../graph/outputLevel';
import {
  advanceRms,
  averageAmplitudeOf,
  createRmsFollower,
  type IRmsFollower,
} from '../../graph/outputRms';

/**
 * The computer's output for the two devices that stand beside every page: the
 * left column's meter and the title bar's wave. Today's meter reads it the
 * same way (`OutputLevelMeter.tsx`): the capture as it is at this very frame,
 * with the meter's own falls, or what was published last where a drawing
 * cannot read the capture itself.
 */
export interface IFrontSound {
  /** The capture at this frame, where a drawing can read it. */
  frame: () => ILiveFrame | undefined;
  /** What it published last. */
  published: () => ILiveAudioFrame;
  /**
   * The channels to show in place of left and right, while there are any: for
   * the drawing of where the sound comes out, and for nobody else.
   */
  channels?: () => IShownChannels | undefined;
}

export interface IFrontLevels {
  /** Left and right, in dB below full scale: the bar and its held peak. */
  level: Float32Array;
  peak: Float32Array;
  /** Left and right, 1 while its samples reach the rail. */
  clip: Float32Array;
  /** Left and right, how loud each is heard, in dB (`outputRms.ts`). */
  rms: Float32Array;
  /** The louder held peak, one figure a quarter of a second; none is NaN. */
  top: number;
  /** The louder RMS, at the same pace. */
  loud: number;
}

/** After a pause the first frame falls no further than this. */
const LONGEST_FRAME_MS = 100;
/** Over the meter's steady fall, the drawn one: `OutputLevelMeter` has why. */
export const LEVEL_RELEASE_MS = 120;
export const PEAK_RELEASE_MS = 900;
/** A meter that has heard nothing yet is drawn with two channels. */
const STEREO = 2;

/** How long since the last frame, for one reader. */
export const createFrameClock = () => {
  let before: number | undefined;
  return (now: number): number => {
    const elapsed =
      before === undefined
        ? 0
        : Math.min(LONGEST_FRAME_MS, Math.max(0, now - before));
    before = now;
    return elapsed;
  };
};

/** Up with the sound at once, and down eased. */
export const eased = (shown: number, target: number, fall: number) =>
  target > shown ? target : shown + (target - shown) * fall;

export const createFrontLevels = () => {
  const figure = createSteadyReading('peak');
  const heardFigure = createSteadyReading('mean');
  let followers: ILevelFollower[] = [];
  let shown: { level: number; peak: number }[] = [];
  let heard: IRmsFollower[] = [];
  let top = Number.NaN;
  let loud = Number.NaN;
  return (
    now: number,
    elapsedMs: number,
    fresh: ILiveFrame | undefined,
    { outputLevels }: ILiveAudioFrame,
  ): IFrontLevels => {
    const count = outputLevels.length || STEREO;
    if (followers.length !== count) {
      followers = Array.from({ length: count }, createLevelFollower);
      heard = followers.map(createRmsFollower);
      shown = followers.map(() => ({
        level: LEVEL_FLOOR_DB,
        peak: LEVEL_FLOOR_DB,
      }));
    }
    const isRead = fresh?.channelPeaks.length === count;
    const targets = followers.map((follower, channel) => {
      if (fresh && isRead) {
        advanceLevel(
          follower,
          amplitudeToDb(fresh.channelPeaks[channel]),
          elapsedMs,
        );
        return { level: follower.levelDb, peak: follower.peakDb };
      }
      const { levelDb = LEVEL_FLOOR_DB, peakDb = LEVEL_FLOOR_DB } =
        outputLevels[channel] ?? {};
      return { level: levelDb, peak: peakDb };
    });
    const fall = getEaseFactor(elapsedMs, LEVEL_RELEASE_MS);
    const peakFall = getEaseFactor(elapsedMs, PEAK_RELEASE_MS);
    shown = shown.map(({ level, peak }, channel) => ({
      level: eased(level, targets[channel].level, fall),
      peak: eased(peak, targets[channel].peak, peakFall),
    }));
    const rms = Float32Array.from(heard, (follower, channel) => {
      const published = outputLevels[channel];
      const amplitude =
        (isRead ? fresh?.channelAverages?.[channel] : undefined) ??
        (published ? averageAmplitudeOf(published) : 0);
      return advanceRms(follower, amplitude, elapsedMs);
    });
    const loudest = Math.max(...targets.map(({ peak }) => peak));
    if (outputLevels.length === 0 || loudest <= LEVEL_FLOOR_DB) {
      figure.reset();
      heardFigure.reset();
      top = Number.NaN;
      loud = Number.NaN;
    } else {
      top = figure.sample(now, loudest) ?? top;
      loud = heardFigure.sample(now, Math.max(...rms)) ?? loud;
    }
    return {
      level: Float32Array.from(shown, ({ level }) => level),
      peak: Float32Array.from(shown, ({ peak }) => peak),
      clip: Float32Array.from(followers, (_, channel) =>
        outputLevels[channel]?.isClipping ? 1 : 0,
      ),
      rms,
      top,
      loud,
    };
  };
};
