/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IEqSettings } from '../../../common/dsp/chain';
import { getEaseFactor } from '../../../common/smoothing';
import { CURVE_TONE_STEPS } from '../../dsp/curveTone';
import { rackPlaysEars } from '../../dsp/dspEqEars';
import { createEqResponses } from '../../dsp/dspEqResponses';
import { createEqSpectrum, spectrumAtPoints } from '../../dsp/dspEqSpectrum';
import {
  easeHeard,
  easeLight,
  easeShare,
  hasDynamicBand,
  isHeard,
} from '../../dsp/eqEngagement';
import { eqLine } from '../../dsp/eqTone';
import { easePhaseNeedle, PHASE_AT_REST } from '../../dsp/phaseNeedle';
import { createSteadyReading } from '../../dsp/steadyReading';
import {
  readDspAnalyser,
  readDspBandAmounts,
  readDspBandLevels,
  readDspCorrelation,
  readDspScatter,
} from '../../dsp/store';
import type { TDeviceReader } from '../deviceDesk';

/**
 * The Equaliser's readings for a device: what `DspEqGraph.tsx` and
 * `DspPhaseMeter.tsx` read, with their rises, falls and swing, and the lines
 * at the points the page tells its curve by (`dsp/eqTone.ts`). The curve is a
 * reading only while a dynamic band moves it; every other time it is the
 * page's, and this one is empty.
 */

/** The page as it stands, asked each frame: a reader is begun once. */
export interface IEqPage {
  eq: IEqSettings;
  sampleRate: number;
  matched: boolean;
  /** The band in hand, -1 for none. */
  picked: number;
}

const none = () => new Float32Array(0);

/**
 * The music as a device draws it, in half-lives: bars, lamps and flames, each
 * many times wider than a point of the page's graph, whose own rise of eight
 * milliseconds made them jump (Ivan, 2026-12-23: "all needs to be smooth no
 * super fast or gluchy").
 */
const MUSIC_RISE_MS = 45;
const MUSIC_FALL_MS = 180;

const createCalmLine = () => {
  let shown = none();
  return {
    step(target: Float32Array, elapsedMs: number): Float32Array {
      if (shown.length !== target.length) {
        shown = target.slice();
        return target;
      }
      const rise = getEaseFactor(elapsedMs, MUSIC_RISE_MS);
      const fall = getEaseFactor(elapsedMs, MUSIC_FALL_MS);
      shown = shown.map(
        (was, point) =>
          was + (target[point] - was) * (target[point] > was ? rise : fall),
      );
      return shown.slice();
    },
    reset() {
      shown = none();
    },
  };
};

/** The goniometer's cloud: how many pairs, and how long each one stays. */
const CLOUD_PAIRS = 256;
const PAIR_MS = 400;

/**
 * The cloud as it is drawn, oldest pair first. The engine sends a whole new
 * one twenty-three times a second, and drawn as it came all of it jumped at
 * that rate. Here a few pairs of the newest take the place of the oldest at
 * each frame, so that every one of them lives as long and the shape turns
 * into the next one.
 */
const createCloud = () => {
  const ring = new Float32Array(CLOUD_PAIRS * 2);
  let held = 0;
  let next = 0;
  let owed = 0;
  let from = 0;
  return {
    step(pairs: Float32Array, elapsedMs: number): Float32Array {
      const sent = Math.floor(pairs.length / 2);
      if (sent > 0) {
        owed += (Math.min(elapsedMs, PAIR_MS) * CLOUD_PAIRS) / PAIR_MS;
        // Far apart in what was sent: neighbours are one moment of the sound.
        // Odd, so that a cloud of a power of two is gone through whole.
        const stride = 2 * Math.round(sent * 0.309) + 1;
        while (owed >= 1) {
          owed -= 1;
          from = (from + stride) % sent;
          ring[next * 2] = pairs[from * 2];
          ring[next * 2 + 1] = pairs[from * 2 + 1];
          next = (next + 1) % CLOUD_PAIRS;
          held = Math.min(CLOUD_PAIRS, held + 1);
        }
      }
      const out = new Float32Array(held * 2);
      const oldest = held < CLOUD_PAIRS ? 0 : next * 2;
      out.set(ring.subarray(oldest, held * 2));
      out.set(ring.subarray(0, oldest), held * 2 - oldest);
      return out;
    },
    reset() {
      held = 0;
      next = 0;
      owed = 0;
    },
  };
};

const startEqReader = (page: () => IEqPage): TDeviceReader => {
  const responsesFor = createEqResponses();
  const spectrum = createEqSpectrum();
  let shares: number[] = [];
  let levels: number[] = [];
  let light = 0;
  let phase = PHASE_AT_REST;
  /** The phase in figures, which a needle's pace would still blur. */
  const written = createSteadyReading('mean');
  let phaseFigure = PHASE_AT_REST;
  const cloud = createCloud();
  const music = createCalmLine();
  let before = Number.NEGATIVE_INFINITY;
  return (now, isPlaying) => {
    const elapsed = now - before;
    before = now;
    if (!isPlaying) {
      // At rest at once: in silence no later frame may come to settle them.
      shares = [];
      levels = [];
      light = 0;
      phase = PHASE_AT_REST;
      written.reset();
      cloud.reset();
      music.reset();
      return {
        curve: none(),
        right: none(),
        spectrum: none(),
        heard: NaN,
        light: 0,
        phase: NaN,
        phaseFigure: NaN,
        scatter: none(),
      };
    }

    const { eq, sampleRate, matched, picked } = page();
    const amounts = readDspBandAmounts();
    shares = eq.bands.map(({ dynamic }, index) => {
      const target = dynamic ? (amounts[index] ?? 0) : 1;
      return easeShare(shares[index] ?? target, target, elapsed);
    });
    const line = (ear: 'left' | 'right') =>
      Float32Array.from(
        eqLine(
          eq,
          responsesFor(eq, sampleRate, matched, CURVE_TONE_STEPS),
          ear,
          (_, index) => shares[index],
        ),
      );
    const isMoving = hasDynamicBand(eq);

    const band = eq.bands[picked];
    const level =
      band?.dynamic && band.enabled ? readDspBandLevels()[picked] : undefined;
    if (isHeard(level)) {
      levels[picked] = easeHeard(levels[picked] ?? level, level, elapsed);
    }
    light = easeLight(
      light,
      (levels[picked] ?? 0) - (band?.thresholdDb ?? 0),
      isHeard(level),
      elapsed,
    );

    const analyser = readDspAnalyser('eq');
    phase = easePhaseNeedle(phase, readDspCorrelation(), elapsed);
    phaseFigure = written.sample(now, phase) ?? phaseFigure;
    return {
      curve: isMoving ? line('left') : none(),
      right: isMoving && rackPlaysEars(eq) ? line('right') : none(),
      spectrum: analyser
        ? music.step(
            spectrumAtPoints(
              spectrum.read(analyser, sampleRate),
              CURVE_TONE_STEPS,
            ),
            elapsed,
          )
        : none(),
      // Where it last stood while its light goes out.
      heard: levels[picked] ?? NaN,
      light,
      phase: analyser ? phase : NaN,
      phaseFigure: analyser ? phaseFigure : NaN,
      scatter: cloud.step(readDspScatter(), elapsed),
    };
  };
};

export default startEqReader;
