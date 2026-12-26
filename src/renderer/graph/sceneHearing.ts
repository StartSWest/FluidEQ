/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { MAX_GAIN, MIN_GAIN } from 'common/constants';
import {
  advanceEnergy,
  createEnergyState,
  holdEnergy,
  turnRun,
  type ISpectrumEnergy,
} from 'common/spectrumEnergy';
import type { IChartPointData } from './ChartController';
import type { ILiveFrame } from './liveFrameReader';
import type { ISceneFrame } from './sceneGl';
import { musicFrameOf } from './sceneMusicFrame';
import { isSilentWaveform } from './sceneRest';
import { createSceneSlope } from './sceneSlope';
import createLiveSpectrumFull from './sceneSpectrumFullLive';
import {
  createSpectrumTexels,
  createWaveformTexels,
  fillSpectrumTexels,
  fillWaveformTexels,
} from './sceneUniforms';
import { createStereoFollower } from './stereoImage';

/**
 * WHAT A SCENE HEARS OF THE MUSIC, FRAME BY FRAME: the spectrum, the wave, the
 * energy and where the music stands, from one moment of the sound. The runner
 * (`useSceneRunner.ts`) works it out on the page, and the scene's own worker
 * the same way while the page is held (`soundLine.ts`): one reading in two
 * places, so the picture does not part as it goes from one to the other.
 */
export interface ISceneMoment {
  /** The capture at this frame; none where the points were sent from elsewhere. */
  fresh:
    | (Partial<Pick<ILiveFrame, 'sound' | 'graphPoints' | 'sampleRate'>> & {
        stereo?: readonly [number, number] | undefined;
      })
    | undefined;
  points: readonly IChartPointData[];
  waveform: readonly number[];
  /** The graph's slope (`sceneSlope.ts`), dB an octave. */
  slope: number;
  /** Since the last frame, on the real clock. */
  realDeltaMs: number;
  /** Since the sound was last read, which a stretch with nothing drawn lengthens. */
  heardGapMs: number;
  /** Since the last frame in the scene's own time, which reduced motion slows. */
  deltaMs: number;
}

export type TSceneHeard = Pick<
  ISceneFrame,
  | 'level'
  | 'beat'
  | 'bands'
  | 'musicAccent'
  | 'musicRun'
  | 'rhythm'
  | 'voice'
  | 'playing'
  | 'spectrum'
  | 'spectrumFull'
  | 'waveform'
  | 'stereo'
>;

/** Only what a frame says of the music. */
export const soundOf = ({
  level,
  beat,
  bands,
  musicAccent,
  musicRun,
  rhythm,
  voice,
  playing,
  spectrum,
  spectrumFull,
  waveform,
  stereo,
}: ISceneFrame): TSceneHeard => ({
  level,
  beat,
  bands,
  musicAccent,
  musicRun,
  rhythm,
  voice,
  playing,
  spectrum,
  ...(spectrumFull ? { spectrumFull } : {}),
  waveform,
  stereo,
});

export interface ISceneHearing {
  /** Written over by the next moment. */
  hear: (moment: ISceneMoment) => TSceneHeard;
  /** Another scene: its wheel from rest, the music's own time kept. */
  restart: () => void;
}

export const createSceneHearing = (
  /** Where the scene's wheel stands, for one taken over as it turns. */
  turned = 0,
): ISceneHearing => {
  let state = createEnergyState();
  /** What a paused song holds its picture on. */
  let last: ISpectrumEnergy | undefined;
  let run = turned;
  const slope = createSceneSlope();
  const full = createLiveSpectrumFull();
  const spectrum = createSpectrumTexels();
  const waveform = createWaveformTexels();
  const stereo = createStereoFollower();
  const energyOf = ({
    fresh,
    points,
    heardGapMs,
  }: ISceneMoment): ISpectrumEnergy => {
    // The music as this window hears it, read once for every drawing in it;
    // music sent from elsewhere, as points, measured here - in the music's
    // own time, never slowed time, and across any stretch nothing was
    // drawn; and with nothing measured at all (paused) the last reading
    // held, as a paused song holds its picture.
    if (fresh?.sound) {
      return fresh.sound.music();
    }
    if (points.length > 0) {
      return advanceEnergy(state, points, MAX_GAIN, heardGapMs, true);
    }
    return holdEnergy(
      last ?? advanceEnergy(state, points, MAX_GAIN, heardGapMs, false),
    );
  };
  return {
    hear: (moment) => {
      const { fresh, points, realDeltaMs } = moment;
      const isPlaying = points.length > 0;
      const energy = energyOf(moment);
      last = energy;
      // The wheel turns in the scene's own time, which reduced motion slows.
      run = turnRun(run, energy.runSpeed, moment.deltaMs);
      // The spectrum alone is tipped: the energy above, which the bands and
      // the beat come from, is the music's and not the graph's view of it.
      fillSpectrumTexels(
        slope.apply(points, moment.slope, MIN_GAIN, MAX_GAIN, realDeltaMs),
        spectrum,
        MIN_GAIN,
        MAX_GAIN,
      );
      fillWaveformTexels(moment.waveform, waveform);
      // Measured here, across the graph's whole width; music sent as points
      // alone carries only 20 Hz-20 kHz, which the scene's program lays on the
      // full axis itself (`sceneSpectrumFullFrame.ts`).
      const spectrumFull =
        fresh?.sampleRate === undefined || fresh.graphPoints === undefined
          ? undefined
          : full.read(
              fresh.graphPoints,
              fresh.sampleRate,
              moment.slope,
              realDeltaMs,
            );
      return {
        ...musicFrameOf(energy, run),
        playing: isPlaying && !isSilentWaveform(moment.waveform),
        spectrum,
        ...(spectrumFull ? { spectrumFull } : {}),
        waveform,
        stereo: stereo(isPlaying ? fresh?.stereo : undefined, realDeltaMs),
      };
    },
    restart: () => {
      state = { ...createEnergyState(), rhythm: state.rhythm };
      run = 0;
    },
  };
};
