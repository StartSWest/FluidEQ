/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Denoise page's live readings, each written where it is drawn.
 *
 * The engine publishes them with every host frame. Read at the top of
 * `DspDenoiseCard`, they re-rendered the whole page — four modules, a dozen
 * dials, the preset bar — a hundred times a second to change four numbers.
 * Rendered where they stand, they were still a figure rewritten with every
 * frame, which nobody can read: each says one value a quarter of a second
 * now (`steadyReading.ts`), written by the rack's frame loop and never by a
 * render.
 */

import { useEffect, useRef, useState } from 'react';
import { useTranslation } from '../utils/I18nContext';
import writeLiveText from '../utils/liveText';
import { startGraphLoop } from './graphLoop';
import { createSteadyReading, type ISteadyReading } from './steadyReading';
import { readDspDenoiseMeter, type IDspDenoiseMeter } from './store';

const NOTHING = '—';

const value = (input: number, unit: string) => `${input.toFixed(1)} ${unit}`;

/** One live figure: what it reads, how its quarter is said, and its text. */
interface IReading {
  kind: 'peak' | 'mean';
  read: (meter: IDspDenoiseMeter) => number;
  text: (figure: number) => string;
}

const FLOOR: readonly IReading[] = [
  {
    kind: 'mean',
    read: (meter) => meter.noiseFloorDb,
    text: (db) => (db > -120 ? value(db, 'dBFS') : NOTHING),
  },
];

/** The two counts only ever rise: a quarter's highest is its latest. */
const STATS: readonly IReading[] = [
  {
    kind: 'mean',
    read: (meter) => meter.reductionDb,
    text: (db) => value(db, 'dB'),
  },
  {
    kind: 'peak',
    read: (meter) => meter.clicksRepaired,
    text: (count) => count.toFixed(0),
  },
  {
    kind: 'peak',
    read: (meter) => meter.voiceUnderruns,
    text: (count) => count.toFixed(0),
  },
];

/**
 * The figures of `readings`, in order, for the `dd` each is given to
 * (`figure(at)`): as the meter stood when the page opened, then one figure a
 * quarter of a second while the stage is on; a dash while it is off.
 */
const useSteadyFigures = (
  readings: readonly IReading[],
  isEnabled: boolean,
) => {
  const elements = useRef<(HTMLElement | null)[]>([]);
  const [opening] = useState(() => {
    const meter = readDspDenoiseMeter();
    return readings.map(({ read, text }) => text(read(meter)));
  });
  useEffect(() => {
    if (!isEnabled) {
      return undefined;
    }
    const steady: ISteadyReading[] = readings.map(({ kind }) =>
      createSteadyReading(kind),
    );
    const loop = startGraphLoop(
      () => {
        const now = performance.now();
        const meter = readDspDenoiseMeter();
        readings.forEach(({ read, text }, at) => {
          const figure = steady[at].sample(now, read(meter));
          if (figure !== undefined) {
            writeLiveText(elements.current[at], text(figure));
          }
        });
      },
      { onEngineGone: () => steady.forEach((reading) => reading.reset()) },
    );
    return () => loop.stop();
  }, [isEnabled, readings]);
  return (at: number) => (
    <dd
      // The key takes the figure off the loop's hands when the stage goes
      // off: a new element, which React alone writes.
      key={isEnabled ? 'live' : 'off'}
      ref={(element) => {
        elements.current[at] = element;
      }}
    >
      {isEnabled ? opening[at] : NOTHING}
    </dd>
  );
};

interface IDspDenoiseReadoutProps {
  /** A stage that is off measures nothing, and says so with a dash. */
  isEnabled: boolean;
}

/** The floor the adaptive profile is tracking, under the FluidEQ Engine. */
export const DspDenoiseLiveFloor = ({ isEnabled }: IDspDenoiseReadoutProps) => {
  const { t } = useTranslation();
  const figure = useSteadyFigures(FLOOR, isEnabled);
  return (
    <dl className="dsp-normalizer-stats" aria-live="off">
      <div>
        <dt>{t('dsp.denoise.measuredFloor')}</dt>
        {figure(0)}
      </div>
    </dl>
  );
};

/** Reduction, clicks repaired and Voice underruns, under the modules. */
export const DspDenoiseLiveStats = ({ isEnabled }: IDspDenoiseReadoutProps) => {
  const { t } = useTranslation();
  const figure = useSteadyFigures(STATS, isEnabled);
  return (
    // The readings already carry their own three surfaces. A fourth card
    // around them added padding and a border but no grouping information.
    <dl className="dsp-normalizer-stats dsp-denoise-live" aria-live="off">
      <div>
        <dt>{t('dsp.denoise.liveReduction')}</dt>
        {figure(0)}
      </div>
      <div>
        <dt>{t('dsp.denoise.clicksRepaired')}</dt>
        {figure(1)}
      </div>
      <div>
        <dt>{t('dsp.denoise.voiceUnderruns')}</dt>
        {figure(2)}
      </div>
    </dl>
  );
};
