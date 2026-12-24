/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IVoiceSettings } from '../../../common/dsp/voiceStage';
import { createEqSpectrum, spectrumAtPoints } from '../../dsp/dspEqSpectrum';
import { readDspAnalyser, readDspSampleRate } from '../../dsp/store';
import {
  HUM_LIFT_DB,
  responseOf,
  rumbleTopOf,
  THIRD,
} from '../../mic/lowCutResponse';
import {
  LOW_CUT_TOP_HZ,
  lowCutPoint,
  LOW_CUT_STEPS,
} from '../../mic/lowCutTone';
import { createLowestNote, voicePitch } from '../../mic/micPitch';
import type { TDeviceReader } from '../deviceDesk';
import createCalmLine from './calmLine';
import { createEase, createElapsed, createFigure } from './easing';

/**
 * The Mic's Low cut's readings for a device: what `MicLowCutLive.tsx` reads
 * of the voice before the cut, at the points the page tells its curve by
 * (`mic/lowCutTone.ts`).
 *
 * - `arrive`: the voice as it arrives, followed calmly; none in silence. What
 *   is kept is this with the curve on it, and the device's own to draw;
 * - `taken`: what the cut takes of the rumble now, in dB, a figure that stands
 *   for a quarter of a second;
 * - `lowest`: the voice's lowest note, in Hz, until it is known none;
 * - `hum50`, `hum60`: how clearly each mains hum stands out, 0 to 1, so that
 *   its name comes and goes and never flickers.
 */

interface IMicLowCutHeard {
  voice: IVoiceSettings;
  /** The card's switch: cut, shelf or pop guard on. */
  on: boolean;
  /** The engine answering on this mic. */
  live: boolean;
}

const MAINS_HZ = [50, 60] as const;
/** A hum already named keeps its name until it is this much lower. */
const HUM_KEPT_DB = 2;
const HUM_S = 0.35;
/** Less than this is nothing taken: ten decimal orders under what arrived. */
const LEAST_SHARE = 1e-12;

const createHum = (mains: number) => {
  const ease = createEase(HUM_S);
  let named = false;
  return {
    step: (line: Float32Array, elapsed: number): number => {
      const at = (hz: number) => line[lowCutPoint(hz)];
      const lift = at(mains) - Math.max(at(mains / THIRD), at(mains * THIRD));
      named = lift > (named ? HUM_LIFT_DB - HUM_KEPT_DB : HUM_LIFT_DB);
      return ease.step(named ? 1 : 0, elapsed);
    },
    reset: () => {
      named = false;
      ease.reset();
    },
  };
};

/**
 * @param heard What the page knows of the cut now: a reader is begun once.
 */
const startMicLowCutReader = (heard: () => IMicLowCutHeard): TDeviceReader => {
  const spectrum = createEqSpectrum();
  const elapsedSince = createElapsed();
  const line = createCalmLine();
  const hums = MAINS_HZ.map(createHum);
  const takenFigure = createFigure('mean');
  const lowestFigure = createFigure('mean');
  const lowest = createLowestNote();
  let pitchFrom: Float32Array | undefined;

  const rest = () => {
    line.reset();
    hums.forEach((hum) => hum.reset());
    takenFigure.reset();
    return {
      arrive: new Float32Array(0),
      taken: NaN,
      hum50: 0,
      hum60: 0,
    };
  };

  return (now) => {
    const elapsed = elapsedSince(now);
    const { voice, on, live } = heard();
    const analyser = live ? readDspAnalyser('voiceIn') : undefined;
    if (!live) {
      lowest.reset();
      lowestFigure.reset();
      return { ...rest(), lowest: NaN };
    }
    const lowestHz = lowestFigure.say(now, lowest.read(now) ?? NaN);
    if (!analyser) {
      return { ...rest(), lowest: lowestHz };
    }

    const rate = readDspSampleRate();
    const reading = spectrum.read(analyser, rate);
    const arrive = line.step(
      spectrumAtPoints(reading, LOW_CUT_STEPS, LOW_CUT_TOP_HZ),
      elapsed * 1000,
    );

    // The voice's fundamental, once per long window: a frame without one
    // keeps the last, and the same moment read twice would count twice.
    const long = analyser.live;
    if (long?.detail && long.detail !== pitchFrom) {
      pitchFrom = long.detail;
      lowest.add(now, voicePitch(long.detail, rate / long.detailWindow));
    }

    const response = responseOf(voice, on, rate);
    const rumbleTop = rumbleTopOf(voice);
    let rumbleIn = 0;
    let rumbleKept = 0;
    reading.axis.forEach((hz, slice) => {
      const level = reading.levels[slice];
      if (hz <= rumbleTop && Number.isFinite(level)) {
        rumbleIn += 10 ** (level / 10);
        rumbleKept += 10 ** ((level + response(hz)) / 10);
      }
    });
    const share = on && rumbleIn > 0 ? rumbleKept / rumbleIn : NaN;
    const [hum50, hum60] = hums.map((hum) => hum.step(arrive, elapsed));
    return {
      arrive,
      taken: takenFigure.say(
        now,
        10 * Math.log10(Math.max(LEAST_SHARE, share)),
      ),
      lowest: lowestHz,
      hum50,
      hum60,
    };
  };
};

export default startMicLowCutReader;
