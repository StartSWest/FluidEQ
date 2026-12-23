/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IEqSettings } from '../../../common/dsp/chain';
import { CURVE_TONE_STEPS } from '../../dsp/curveTone';
import { rackPlaysEars } from '../../dsp/dspEqEars';
import { createEqResponses } from '../../dsp/dspEqResponses';
import { createEqSpectrum, spectrumAtPoints } from '../../dsp/dspEqSpectrum';
import {
  easeHeard,
  easeShare,
  hasDynamicBand,
  isHeard,
} from '../../dsp/eqEngagement';
import { eqLine } from '../../dsp/eqTone';
import { easePhaseNeedle, PHASE_AT_REST } from '../../dsp/phaseNeedle';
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

const startEqReader = (page: () => IEqPage): TDeviceReader => {
  const responsesFor = createEqResponses();
  const spectrum = createEqSpectrum();
  let shares: number[] = [];
  let levels: number[] = [];
  let phase = PHASE_AT_REST;
  let before = Number.NEGATIVE_INFINITY;
  return (now, isPlaying) => {
    const elapsed = now - before;
    before = now;
    if (!isPlaying) {
      // At rest at once: in silence no later frame may come to settle them.
      shares = [];
      levels = [];
      phase = PHASE_AT_REST;
      return {
        curve: none(),
        right: none(),
        spectrum: none(),
        heard: NaN,
        phase: NaN,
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

    const analyser = readDspAnalyser('eq');
    phase = easePhaseNeedle(phase, readDspCorrelation(), elapsed);
    return {
      curve: isMoving ? line('left') : none(),
      right: isMoving && rackPlaysEars(eq) ? line('right') : none(),
      spectrum: analyser
        ? spectrumAtPoints(
            spectrum.read(analyser, sampleRate),
            CURVE_TONE_STEPS,
          )
        : none(),
      heard: isHeard(level) ? levels[picked] : NaN,
      phase: analyser ? phase : NaN,
      scatter: readDspScatter().slice(),
    };
  };
};

export default startEqReader;
