/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useRef, useState } from 'react';
import {
  FilterTypeEnum,
  type IFilter,
  type IVoicingSettings,
} from '../../../../common/constants';
import { SOUND_BAND_HZ } from '../../../../common/soundChat/soundChat';
import type { TDustCurve } from '../../../graph/dustSource';
import { cookbookGain } from '../../../graph/utils';
import type { ITuneDust, ITuneDustSource } from '../../../soundChat/tuneDust';
import useTourFrames from '../useTourFrames';

/**
 * The preset Smart EQ makes in its walk, and the measurement it is made
 * from: a made-up record short of bass and air and thick at 300 Hz, the
 * points gathering over the graph while it is measured and closing into the
 * preset's line once it plays.
 */

const PEAKS: readonly (readonly [hz: number, gain: number, q: number])[] = [
  [75, 5, 0.6],
  [310, -4, 0.8],
  [3200, -3, 1],
  [11000, 4.5, 0.7],
];

const FILTERS: readonly IFilter[] = PEAKS.map(
  ([frequency, gain, quality], at) => ({
    id: `tour-27-made-${at}`,
    type: FilterTypeEnum.PK,
    frequency,
    gain,
    quality,
  }),
);

/** The made preset's line on the graph. */
export const SMART_MADE: IVoicingSettings = {
  profileId: 'tour-27-made',
  intensity: 1,
  apoOverride: {
    filters: Object.fromEntries(FILTERS.map((filter) => [filter.id, filter])),
  },
};

const GAINS = FILTERS.map((filter) => cookbookGain(filter, 48000));
const CURVE: TDustCurve = (frequencies, into) =>
  frequencies.forEach((hz, at) => {
    // eslint-disable-next-line no-param-reassign -- written into, as every dust curve is
    into[at] = GAINS.reduce((sum, gainAt) => sum + gainAt(hz), 0);
  });

/** What the walk's picture is doing with the record. */
export type TSmartMoment = 'before' | 'measuring' | 'checking' | 'made';

const IDLE: ITuneDust = {
  by: 'smart',
  phase: 'idle',
  ranges: [],
  curve: undefined,
  holdId: 0,
  departId: 0,
  share: 0,
};

const createDust = () => {
  let dust = IDLE;
  const listeners = new Set<() => void>();
  const source: ITuneDustSource = {
    read: () => dust,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
  const say = (next: Partial<ITuneDust>) => {
    dust = { ...dust, ...next };
    listeners.forEach((listener) => listener());
  };
  return { source, say };
};

/** How sure each third octave is, `share` of the measuring read: the bass
 * is heard first and the top last, each gathering slowly. */
const rangesAt = (share: number) =>
  SOUND_BAND_HZ.map((hz, at) => ({
    centreFrequency: hz,
    confidence: Math.max(
      0,
      Math.min(1, (share * 1.6 - (at / SOUND_BAND_HZ.length) * 0.6) / 1),
    ),
  }));

/**
 * The measurement at one moment of the walk, for the graph's own points and
 * word: read over `seconds` from when it starts, on the clock the slide is
 * painted on.
 */
export default function useSmartDust(
  moment: TSmartMoment,
  seconds: number,
): ITuneDustSource {
  const [dust] = useState(createDust);
  const at = useRef(moment);
  at.current = moment;
  const began = useRef<number | undefined>(undefined);

  useEffect(() => {
    const { phase, holdId } = dust.source.read();
    if (moment === 'before') {
      dust.say({ ...IDLE, holdId });
    } else if (moment === 'measuring') {
      dust.say({ ...IDLE, holdId, phase: 'listening', curve: CURVE });
    } else if (phase === 'listening' || phase === 'settling') {
      // Never from a standing start: gone to by a press, or with Animations
      // off, the preset's line is there with no points to close into it.
      dust.say(
        moment === 'checking'
          ? { phase: 'settling', share: 1, ranges: rangesAt(1) }
          : {
              phase: 'held',
              share: 1,
              ranges: rangesAt(1),
              holdId: holdId + 1,
            },
      );
    }
  }, [dust, moment]);

  useTourFrames(
    (now) => {
      if (at.current !== 'measuring') {
        began.current = undefined;
        return;
      }
      began.current ??= now;
      const share = Math.min(1, (now - began.current) / seconds);
      dust.say({ share, ranges: rangesAt(share) });
    },
    { fps: 10, still: 0 },
  );
  return dust.source;
}
