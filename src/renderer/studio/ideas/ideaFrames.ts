/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { MAX_GAIN, MIN_GAIN } from 'common/constants';
import type { ISceneRhythm } from 'common/sceneRhythm';
import { turnRun } from 'common/spectrumEnergy';
import { SPECTRUM_TEXELS, WAVEFORM_TEXELS } from 'common/sceneUniformContract';
import type { IAnalysisTap } from '../../audio/LiveAudioContext';
import type { ILiveFrame } from '../../graph/liveFrameReader';
import { connectSoundAnalysers, createLiveSound } from '../../graph/liveSound';
import type { ISceneFrame } from '../../graph/sceneGl';
import { musicFrameOf } from '../../graph/sceneMusicFrame';
import { pageAccent } from '../../graph/sceneStillClient';
import {
  fillSpectrumTexels,
  fillWaveformTexels,
} from '../../graph/sceneUniforms';

/**
 * What an idea's picture is handed each frame (`IdeaPicture.tsx`): a
 * scene's frame, so the idea hears what the scene would.
 *
 * MOVING, the music the tiles play - the member's, or the demo song nobody
 * hears while none plays (`lookTileSound.tsx`) - heard by the scene engine's
 * own ear (`liveSound.ts`) on the tiles' tap, so its levels, drums, rhythm
 * and flywheel are the ones a scene gets. AT REST, and wherever there is no
 * tap to hear, a made-up song: the one the ideas always rested on, whose
 * beat is known, so each still is the same picture every time it is drawn.
 */

const hash = (n: number) => {
  const s = Math.sin(n * 12.9898) * 43758.5453;
  return s - Math.floor(s);
};
const noise = (x: number) => {
  const i = Math.floor(x);
  const f = x - i;
  const k = f * f * (3 - 2 * f);
  return hash(i) * (1 - k) + hash(i + 1) * k;
};
const hump = (x: number, at: number, wide: number) =>
  Math.exp(-(((x - at) / wide) ** 2));
const fract = (x: number) => x - Math.floor(x);

/** The made-up song's beats a second: 63 a minute. */
const BEATS_A_SECOND = 1.05;

/** The made-up song: its spectrum at `seconds`, 0 to 1 at `x`. */
export const pretendLevel = (x: number, seconds: number) => {
  const beat = Math.exp(-fract(seconds * BEATS_A_SECOND) * 4.5);
  const body =
    0.78 * hump(x, 0.13, 0.1) +
    0.46 * hump(x, 0.33, 0.1) +
    0.56 * hump(x, 0.55, 0.1) +
    0.4 * hump(x, 0.75, 0.09) +
    0.24 * hump(x, 0.92, 0.07);
  const level =
    (body + 0.06) * (0.6 + 0.6 * noise(x * 17 + seconds * 0.8)) +
    0.1 * noise(x * 46 - seconds * 2) * (1 - x * 0.6) +
    0.2 * beat * hump(x, 0.11, 0.1);
  return Math.min(1, Math.max(0, level));
};

const byte = (level: number) =>
  Math.round(255 * Math.min(1, Math.max(0, level)));

const meanOf = (spectrum: Uint8Array, from: number, to: number) => {
  let sum = 0;
  for (let at = from; at < to; at += 1) {
    sum += spectrum[at];
  }
  return sum / (to - from) / 255;
};

/** The made-up song as a scene's frame at `seconds`. */
export const pretendFrame = (
  seconds: number,
  deltaMs?: number,
): ISceneFrame => {
  const spectrum = new Uint8Array(SPECTRUM_TEXELS);
  for (let at = 0; at < SPECTRUM_TEXELS; at += 1) {
    spectrum[at] = byte(pretendLevel(at / (SPECTRUM_TEXELS - 1), seconds));
  }
  // The last half second's loudness, oldest first, as a waveform reads.
  const waveform = new Uint8Array(WAVEFORM_TEXELS);
  for (let at = 0; at < WAVEFORM_TEXELS; at += 1) {
    const then = seconds - (1 - at / (WAVEFORM_TEXELS - 1)) * 0.5;
    waveform[at] = byte(
      0.3 + 0.6 * pretendLevel(0.12, then) * noise(then * 40),
    );
  }
  const third = Math.floor(SPECTRUM_TEXELS / 3);
  const bands: [number, number, number] = [
    meanOf(spectrum, 0, third),
    meanOf(spectrum, third, 2 * third),
    meanOf(spectrum, 2 * third, SPECTRUM_TEXELS),
  ];
  const beats = seconds * BEATS_A_SECOND;
  const kick = Math.exp(-fract(beats) * 4.5);
  const rhythm: ISceneRhythm = {
    beatPhase: fract(beats),
    barPhase: fract(beats / 4),
    tempo: BEATS_A_SECOND * 60,
    confidence: 1,
    kick,
    snare: Math.floor(beats) % 2 === 1 ? Math.exp(-fract(beats) * 6) : 0,
    hat: 0.6 * Math.exp(-fract(beats * 2) * 9),
    intensity: 0.6,
    build: 0,
    drop: 0,
    dropSerial: 0,
    running: true,
  };
  const runSpeed = 0.12 + 0.2 * kick;
  return {
    timeSeconds: seconds,
    ...(deltaMs === undefined ? {} : { deltaMs }),
    level: meanOf(spectrum, 0, SPECTRUM_TEXELS),
    beat: kick,
    bands,
    musicAccent: [0, 0],
    musicRun: [fract(seconds * 0.12), runSpeed],
    accent: pageAccent(),
    fade: 1,
    playing: true,
    spectrum,
    waveform,
    params: {},
    rhythm,
    voice: [0, 0.4, 0],
    stereo: [0, 0.4],
  };
};

/**
 * The scene engine's ear on the tiles' music, for as long as one idea
 * plays; `stop` takes it off the music again.
 */
export const createIdeaEar = (tap: IAnalysisTap) => {
  const analysers = connectSoundAnalysers(tap.context, tap.source);
  const sound = createLiveSound(analysers);
  const spectrum = new Uint8Array(SPECTRUM_TEXELS);
  const waveform = new Uint8Array(WAVEFORM_TEXELS);
  let run = 0;
  return {
    /** This moment of the music as a scene's frame. */
    frame: (
      live: Pick<ILiveFrame, 'points' | 'waveform'>,
      seconds: number,
      deltaMs: number,
    ): ISceneFrame => {
      const energy = sound.music();
      run = turnRun(run, energy.runSpeed, deltaMs);
      fillSpectrumTexels(live.points, spectrum, MIN_GAIN, MAX_GAIN);
      fillWaveformTexels(live.waveform, waveform);
      return {
        timeSeconds: seconds,
        deltaMs,
        ...musicFrameOf(energy, run),
        accent: pageAccent(),
        fade: 1,
        playing: true,
        spectrum,
        waveform,
        params: {},
      };
    },
    stop: () => tap.source.disconnect(analysers.input),
  };
};
