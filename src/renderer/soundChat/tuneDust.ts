/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';
import { SOUND_BAND_HZ } from '../../common/soundChat/soundChat';
import { smartBalance } from '../../common/smartPreset/smartBalance';
import {
  SMART_MOST_CUT_DB,
  SMART_MOST_LIFT_DB,
  SMART_STRENGTH,
} from '../../common/smartPreset/smartPreset';
import type {
  IDustRange,
  IDustReading,
  IDustSource,
  TDustCurve,
} from '../graph/dustSource';
import {
  getSmartEqPreview,
  subscribeSmartEqPreview,
} from '../utils/smartEqPreview';

/**
 * A record being measured for a preset, as the settling dust on the EQ
 * graph draws it (Ivan, 2026-12-10: "show in the graph while doing smart eq
 * and AI ? if the graph is open"). Smart EQ publishes here as its
 * measurement comes in (`SmartEqRunner.tsx`), and Tune with AI's measuring
 * may the same way: each says who it is, and the graph's word names it.
 *
 * Nothing here opens the graph. The dust is a part of the chart, so a
 * closed graph draws none of this.
 *
 * WHAT THE POINTS GATHER ONTO. While a song is read, the correction its
 * tone asks for from what has been read of it so far: each third octave's
 * distance from the balance (`smartBalance`), turned the way the preset's
 * curve turns it (`SMART_STRENGTH`, the most it cuts and lifts). It is not
 * the preset - the style is not known until the measuring ends - and it is
 * drawn as loose points for that reason. Once the preset is built the
 * points go to its own curve, and close into it when the draft plays.
 *
 * HOW SURE A RANGE IS. As much as has been read of the whole measurement,
 * less wherever the last piece still moved that range: a bass that keeps
 * changing as the song goes on stays scattered while a settled middle draws
 * in. An album's next song starts from other music, so the cloud opens
 * again and moves to it.
 */

/** Who is measuring, for the word on the graph. */
export type TTuneBy = 'smart' | 'ai';

export interface ITuneDust extends IDustReading {
  by: TTuneBy;
  /** 0..1 of the measurement read so far. */
  share: number;
}

/** A range that moved this far between two pieces is not settled at all. */
const UNSETTLED_DB = 2;
/** A range read once: nothing to compare it with yet. */
const FIRST_READ = 0.4;

const IDLE: ITuneDust = {
  by: 'smart',
  phase: 'idle',
  ranges: [],
  curve: undefined,
  holdId: 0,
  departing: undefined,
  departId: 0,
  share: 0,
};

let state: ITuneDust = IDLE;
/** The correction the piece before asked for, to tell what still moves. */
let wantedBefore: number[] | undefined;
const listeners = new Set<() => void>();

const set = (next: ITuneDust) => {
  state = next;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const readTuneDust = (): ITuneDust => state;

const LOG_HZ = SOUND_BAND_HZ.map((hz) => Math.log(hz));

/** A third-octave line as a curve: straight between bands on a log axis. */
const curveOfBands = (bandsDb: readonly number[]): TDustCurve => {
  const last = LOG_HZ.length - 1;
  return (frequencies, into) => {
    let band = 0;
    for (let index = 0; index < frequencies.length; index += 1) {
      const at = Math.log(frequencies[index]);
      while (band < last - 1 && at > LOG_HZ[band + 1]) {
        band += 1;
      }
      const along = Math.max(
        0,
        Math.min(1, (at - LOG_HZ[band]) / (LOG_HZ[band + 1] - LOG_HZ[band])),
      );
      // eslint-disable-next-line no-param-reassign -- the dust's scratch buffer is the point
      into[index] =
        (bandsDb[band] ?? 0) +
        ((bandsDb[band + 1] ?? 0) - (bandsDb[band] ?? 0)) * along;
    }
  };
};

/**
 * What a spectrum read so far asks of the curve, band by band, and how far
 * each band has settled since `before`. Nothing where too little was heard.
 */
export const tuneDustOf = (
  spectrumDb: readonly number[],
  share: number,
  before: readonly number[] | undefined,
): { wantedDb: number[]; ranges: IDustRange[] } | undefined => {
  const balance = smartBalance(spectrumDb);
  if (!balance) {
    return undefined;
  }
  const wantedDb = balance.deviationDb.map((deviation) =>
    Math.max(
      -SMART_MOST_CUT_DB,
      Math.min(SMART_MOST_LIFT_DB, -deviation * SMART_STRENGTH),
    ),
  );
  const read = Math.max(0, Math.min(1, share));
  const ranges = SOUND_BAND_HZ.map((hz, band) => {
    const settled =
      before === undefined
        ? FIRST_READ
        : 1 -
          Math.min(
            1,
            Math.abs(wantedDb[band] - (before[band] ?? 0)) / UNSETTLED_DB,
          );
    return {
      centreFrequency: hz,
      confidence: balance.judged[band] ? read * settled : 0,
    };
  });
  return { wantedDb, ranges };
};

/** A measurement begins: loose points round 0 dB, nothing read yet. */
export const beginTuneDust = (by: TTuneBy): void => {
  wantedBefore = undefined;
  waiting = undefined;
  set({
    ...IDLE,
    by,
    phase: 'listening',
    holdId: state.holdId,
    departId: state.departId,
  });
};

/** A piece more of the record has been read: its spectrum so far. */
export const heardTuneDust = (
  spectrumDb: readonly number[],
  share: number,
): void => {
  if (state.phase !== 'listening') {
    return;
  }
  const heard = tuneDustOf(spectrumDb, share, wantedBefore);
  if (!heard) {
    set({ ...state, share });
    return;
  }
  wantedBefore = heard.wantedDb;
  set({
    ...state,
    share,
    ranges: heard.ranges,
    curve: curveOfBands(heard.wantedDb),
  });
};

const SURE: readonly IDustRange[] = SOUND_BAND_HZ.map((hz) => ({
  centreFrequency: hz,
  confidence: 1,
}));

/** The preset is built and being checked: the points go to its curve. */
export const settleTuneDust = (by: TTuneBy, curve: TDustCurve): void =>
  set({
    ...state,
    by,
    phase: 'settling',
    share: 1,
    ranges: SURE,
    curve,
  });

/** The draft plays: the points close into its curve, once. */
export const holdTuneDust = (by: TTuneBy, curve: TDustCurve): void =>
  set({
    ...state,
    by,
    phase: 'held',
    share: 1,
    ranges: SURE,
    curve,
    holdId: state.holdId + 1,
  });

/** Cancelled, failed, or the pane's run gone: nothing to draw. */
export const endTuneDust = (): void => {
  wantedBefore = undefined;
  if (state.phase !== 'idle') {
    set({ ...IDLE, holdId: state.holdId, departId: state.departId });
  }
};

/**
 * The graph is Smart correction's while it measures: its own points are on
 * it, and two clouds over one plot read as neither. This one waits, and is
 * drawn from where it has got to once that one holds.
 */
const isCorrectionMeasuring = (): boolean => {
  const { phase } = getSmartEqPreview();
  return phase === 'listening' || phase === 'settling';
};

let shownFor: ITuneDust | undefined;
let shown: ITuneDust = IDLE;
const onGraph = (): ITuneDust => {
  if (!isCorrectionMeasuring()) {
    return state;
  }
  if (shownFor !== state) {
    shownFor = state;
    shown = { ...IDLE, holdId: state.holdId, departId: state.departId };
  }
  return shown;
};

/** How many drawings of a graph on screen follow this measurement. */
let watchers = 0;
/** Who waits for the hold's arrival to have played (`whenTuneDustArrived`). */
let waiting: (() => void) | undefined;

/** A record's measurement: its points, and what the word over them says. */
export interface ITuneDustSource extends IDustSource {
  read(): ITuneDust;
}

export const tuneDustOnGraph: ITuneDustSource = {
  read: onGraph,
  subscribe: (listener) => {
    const offOwn = subscribe(listener);
    const offCorrection = subscribeSmartEqPreview(listener);
    watchers += 1;
    return () => {
      watchers -= 1;
      offOwn();
      offCorrection();
    };
  },
  arrived: () => {
    const told = waiting;
    waiting = undefined;
    told?.();
  },
};

/**
 * Whether a graph on screen is drawing this measurement now: one is out,
 * and it is not Smart correction's for the moment. What starts a run from
 * the graph's own page asks, to know whether there is anything to watch.
 */
export const isTuneDustDrawn = (): boolean =>
  watchers > 0 && !isCorrectionMeasuring();

/**
 * `then` once the hold's arrival has played on a graph. Never where no
 * graph is drawing it: the member has left the graph's page, and is not
 * taken from wherever they went. One waits at a time: a newer run's takes
 * its place.
 */
export const whenTuneDustArrived = (then: () => void): void => {
  waiting = state.phase === 'held' && isTuneDustDrawn() ? then : undefined;
};

/** The word on the graph: re-renders as the measurement moves on. */
export const useTuneDust = ({ subscribe: follow, read }: ITuneDustSource) =>
  useSyncExternalStore(follow, read, read);
