/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import * as d3 from 'd3';
import type { TranslateVars, TranslationKey } from 'common/i18n';
import type {
  IGridCase,
  IGridCaseVerdict,
  IGridVerdict,
} from 'common/sceneGridCheck';
import {
  DEFAULT_GRAPH_FREQUENCY_RANGE,
  GRAPH_FREQUENCY_SPANS,
} from '../graph/graphFrequencyRanges';
import { frequencyGridFor } from '../graph/frequencyGrid';

/**
 * The grid check's verdict as the publish dialog says and draws it
 * (`StudioPublishGrid.tsx`): one case — the first that failed, or the graph
 * itself when every case passed — on a ruler of the EQ's own lines, with
 * where each tone lit and what is wrong in one sentence.
 */

type TTranslate = (key: TranslationKey, vars?: TranslateVars) => string;

/** The case the dialog shows. */
export const shownCase = (
  verdict: IGridVerdict,
): IGridCaseVerdict | undefined =>
  verdict.cases.find(({ ok }) => !ok) ?? verdict.cases[0];

/** As the graph names its own lines: "50", "1k", "10k". */
export const hzName = (hz: number) => d3.format('~s')(hz);

/** A frequency in a sentence, as the graph's own labels write it. */
const hzWords = (hz: number) => `${hzName(hz)} Hz`;

/** The panels by the names the Studio's own size buttons give them. */
const SHAPE_NAME = new Map<string, TranslationKey>([
  ['ultra-wide-graph', 'studio.size.ultraWide'],
  ['compact-player', 'studio.size.player'],
  ['full-screen', 'studio.size.full'],
]);

const sameSpan = (range: IGridCase['range'], span: readonly [number, number]) =>
  range[0] === span[0] && range[1] === span[1];

/**
 * Where the case was drawn: the panel by its Studio name, the graph at a
 * span other than its own with that span, and a closer look with how much
 * closer and at what.
 */
export const whereOf = (
  { shape, range, closer }: IGridCase,
  t: TTranslate,
  locale: string,
): string => {
  const named = SHAPE_NAME.get(shape);
  if (named) {
    return t(named);
  }
  const graph = t('studio.publish.gridOnGraph');
  if (closer) {
    return `${graph} · ${t('studio.publish.gridCloser', {
      times: new Intl.NumberFormat(locale).format(closer.times),
      hz: hzWords(closer.hz),
    })}`;
  }
  if (sameSpan(range, GRAPH_FREQUENCY_SPANS[DEFAULT_GRAPH_FREQUENCY_RANGE])) {
    return graph;
  }
  return `${graph} · ${hzWords(range[0])} – ${hzWords(range[1])}`;
};

/** What is wrong, in one sentence, with the values it carries. */
export const problemOf = (
  shown: IGridCaseVerdict,
  locale: string,
): { key: TranslationKey; values?: TranslateVars } => {
  switch (shown.diagnosis) {
    case 'pass':
      return { key: 'studio.publish.gridPassedLine' };
    case 'dark':
      return { key: 'studio.publish.gridDark' };
    case 'shifted':
      return {
        key:
          shown.shiftOctaves > 0
            ? 'studio.publish.gridShiftedUp'
            : 'studio.publish.gridShiftedDown',
        values: {
          // A shift is only called one past a sixth of an octave: never "0.0".
          octaves: new Intl.NumberFormat(locale, {
            maximumFractionDigits: 1,
            minimumFractionDigits: 1,
          }).format(Math.max(0.2, Math.abs(shown.shiftOctaves))),
        },
      };
    case 'stretched':
      return {
        key:
          shown.stretch > 1
            ? 'studio.publish.gridStretchedWide'
            : 'studio.publish.gridStretchedNarrow',
      };
    default:
      return { key: 'studio.publish.gridUneven' };
  }
};

/** The EQ's own lines over a span, each across the ruler 0..1. */
export interface IRulerLines {
  major: number[];
  minor: number[];
}

export interface IRulerTone {
  hz: number;
  /** Its line across the ruler, 0..1. */
  at: number;
  /** Where it lit, 0..1, held to the ruler; absent when nothing lit. */
  lit?: number;
  ok: boolean;
}

export type TToneProgress = 'waiting' | 'trying' | 'done';

export interface ICheckingTone {
  hz: number;
  at: number;
  state: TToneProgress;
}

const linesOver = (low: number, high: number) => {
  const across = (hz: number) =>
    Math.min(1, Math.max(0, Math.log(hz / low) / Math.log(high / low)));
  const grid = frequencyGridFor(low, high);
  return {
    across,
    lines: { major: grid.major.map(across), minor: grid.minor.map(across) },
  };
};

/** The case's plot as a ruler: its lines, its tones and where they lit. */
export const rulerOf = ({
  case: drawn,
  tones,
}: IGridCaseVerdict): IRulerLines & { tones: IRulerTone[] } => {
  const { across, lines } = linesOver(drawn.range[0], drawn.range[1]);
  return {
    ...lines,
    tones: tones.map(({ hz, litHz, ok }) => ({
      hz,
      at: across(hz),
      ...(litHz === undefined ? {} : { lit: across(litHz) }),
      ok,
    })),
  };
};

/**
 * The graph's ruler while the check runs, each tone done once its build is.
 * The build without a tone comes first (`sceneStillGrid.ts`).
 */
export const checkingRuler = (
  tones: readonly number[],
  done: number,
): IRulerLines & { tones: ICheckingTone[] } => {
  const [low, high] = GRAPH_FREQUENCY_SPANS[DEFAULT_GRAPH_FREQUENCY_RANGE];
  const { across, lines } = linesOver(low, high);
  return {
    ...lines,
    tones: tones.map((hz, index) => {
      let state: TToneProgress = 'waiting';
      if (done >= index + 2) {
        state = 'done';
      } else if (done === index + 1) {
        state = 'trying';
      }
      return { hz, at: across(hz), state };
    }),
  };
};
