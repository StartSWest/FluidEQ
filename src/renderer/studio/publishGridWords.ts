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
import type { IGridEdgesVerdict } from 'common/sceneGridEdges';
import {
  BAND_DEPTH_DB,
  type IGridHeightsVerdict,
} from 'common/sceneGridHeights';
import type { ISceneWave } from 'common/sceneWave';
import {
  DEFAULT_GRAPH_FREQUENCY_RANGE,
  GRAPH_FREQUENCY_SPANS,
  SPECTRUM_END,
  SPECTRUM_START,
} from '../graph/graphFrequencyRanges';
import { frequencyGridFor } from '../graph/frequencyGrid';
import signedTick from '../graph/signedTick';

/**
 * The grid check's verdict as the publish dialog says and draws it
 * (`StudioPublishGrid.tsx`): one case — the first that failed, or the graph
 * itself when every case passed — on a ruler of the EQ's own lines, with
 * where each tone lit, and on a strip of the dB scale, with how high each
 * level stood (`common/sceneGridHeights.ts`), with the plot's strips past
 * the spectrum shaded in (`common/sceneGridEdges.ts`), and what is wrong in
 * one sentence.
 */

type TTranslate = (key: TranslationKey, vars?: TranslateVars) => string;

/** How many octaves a case's plot spans. */
const octavesOf = ({ case: { range } }: IGridCaseVerdict) =>
  Math.log2(range[1] / range[0]);

/**
 * The case the dialog shows: the first that failed, or, when every case
 * passed, the graph at its widest span, whose ruler has every tone on it -
 * the two past 20 Hz and 20 kHz included, which the sentence under it says
 * the scene reaches and the graph's own span leaves one of out. Of two as
 * wide, the one measured for heights, which the dB strip needs.
 */
export const shownCase = (
  verdict: IGridVerdict,
): IGridCaseVerdict | undefined =>
  verdict.cases.find(({ ok }) => !ok) ??
  verdict.cases.reduce<IGridCaseVerdict | undefined>(
    (widest, each) =>
      each.case.shape === 'graph' &&
      each.heights &&
      (!widest || octavesOf(each) > octavesOf(widest))
        ? each
        : widest,
    undefined,
  ) ??
  verdict.cases[0];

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

const percentWords = (share: number, locale: string) =>
  new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 0,
  }).format(share);

const tenthsWords = (value: number, locale: string) =>
  new Intl.NumberFormat(locale, {
    maximumFractionDigits: 1,
    minimumFractionDigits: 1,
  }).format(value);

/** The wave a case set, by the names of the graph's own two sliders. */
const waveWords = (wave: ISceneWave, t: TTranslate, locale: string) => {
  const height = `${t('graph.waveHeight')} ${percentWords(wave.height, locale)}`;
  return wave.position > 0
    ? `${height} · ${t('graph.wavePosition')} ${percentWords(wave.position, locale)}`
    : height;
};

/**
 * Where the case was drawn: the panel by its Studio name, the graph at a
 * span other than its own with that span, a wave of its own by its two
 * sliders, and the analyser slope by the View menu's own row.
 */
export const whereOf = (
  { shape, range, wave, slope }: IGridCase,
  t: TTranslate,
  locale: string,
): string => {
  const named = SHAPE_NAME.get(shape);
  const parts = [named ? t(named) : t('studio.publish.gridOnGraph')];
  if (
    !named &&
    !sameSpan(range, GRAPH_FREQUENCY_SPANS[DEFAULT_GRAPH_FREQUENCY_RANGE])
  ) {
    parts.push(`${hzWords(range[0])} – ${hzWords(range[1])}`);
  }
  if (wave) {
    parts.push(waveWords(wave, t, locale));
  }
  if (slope !== undefined) {
    parts.push(
      `${t('graph.analyserSlope')} ${t('graph.analyserSlopeValue', { value: String(slope) })}`,
    );
  }
  return parts.join(' · ');
};

/** A sentence or a status: its key and the values it carries. */
type TWords = { key: TranslationKey; values?: TranslateVars };

/**
 * Under this share of the scale a squashed scene is said not to rise at all:
 * "rises only 3% as far" reads as a number to fix, while what a scene that
 * barely moves needs is to draw the levels in the first place.
 */
const STILL_SHARE = 0.1;

/** What is wrong with the heights, in one sentence. */
const heightsProblemOf = (
  { diagnosis, offsetDb, scale }: IGridHeightsVerdict,
  locale: string,
): TWords => {
  switch (diagnosis) {
    case 'flat':
      return { key: 'studio.publish.gridHeightsFlat' };
    case 'low':
    case 'high':
      return {
        key:
          diagnosis === 'low'
            ? 'studio.publish.gridHeightsLow'
            : 'studio.publish.gridHeightsHigh',
        // Called only past the 2 dB a level may miss by: never "0.0".
        values: { db: tenthsWords(Math.abs(offsetDb), locale) },
      };
    case 'squashed':
      return scale < STILL_SHARE
        ? { key: 'studio.publish.gridHeightsStill' }
        : {
            key: 'studio.publish.gridHeightsSquashed',
            values: { percent: percentWords(scale, locale) },
          };
    case 'stretched':
      return {
        key: 'studio.publish.gridHeightsStretched',
        values: { percent: percentWords(scale, locale) },
      };
    default:
      return { key: 'studio.publish.gridHeightsUneven' };
  }
};

/**
 * Where the scene stops, in one sentence, by the spectrum's ends it stops
 * at. No figures for the plot's own ends: the ruler above shades the empty
 * strip, and each language writes its own units for 20 Hz and 20 kHz.
 */
const edgesProblemOf = ({ strips }: IGridEdgesVerdict): TWords | undefined => {
  const low = strips.some(({ side, ok }) => side === 'low' && !ok);
  const high = strips.some(({ side, ok }) => side === 'high' && !ok);
  if (low && high) {
    return { key: 'studio.publish.gridStopsBoth' };
  }
  if (low) {
    return { key: 'studio.publish.gridStopsLow' };
  }
  return high ? { key: 'studio.publish.gridStopsHigh' } : undefined;
};

/**
 * What is wrong, in one sentence, with the values it carries: across first,
 * because a scene drawn at the wrong frequencies is read at the wrong
 * heights as well; then where it stops short of the plot's ends, which the
 * same ruler shows; and the heights once those are right.
 */
export const problemOf = (shown: IGridCaseVerdict, locale: string): TWords => {
  const edges =
    shown.diagnosis === 'pass' && shown.edges && !shown.edges.ok
      ? edgesProblemOf(shown.edges)
      : undefined;
  if (edges) {
    return edges;
  }
  if (shown.diagnosis === 'pass' && shown.heights && !shown.heights.ok) {
    return heightsProblemOf(shown.heights, locale);
  }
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
          octaves: tenthsWords(
            Math.max(0.2, Math.abs(shown.shiftOctaves)),
            locale,
          ),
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

/** A strip of the plot past the spectrum, on the frequency ruler. */
export interface IRulerStrip {
  key: string;
  /** Its ends across the ruler, 0..1. */
  left: number;
  right: number;
  ok: boolean;
}

/** A tone on the frequency ruler, or a level on the dB strip. */
export interface IRulerTone {
  key: string;
  /** As the graph labels it: "1k", "−15 dB". */
  name: string;
  /** Its line across the ruler, 0..1. */
  at: number;
  /** Where it lit, 0..1, held to the ruler; absent when nothing lit. */
  lit?: number;
  ok: boolean;
}

export type TToneProgress = 'waiting' | 'trying' | 'done';

export interface ICheckingTone {
  key: string;
  name: string;
  at: number;
  state: TToneProgress;
}

/**
 * The state of the check's `index`th tone or level, `done` of them finished:
 * done, the one being tried, or still waiting.
 */
const progressOf = (index: number, done: number): TToneProgress => {
  if (done >= index + 1) {
    return 'done';
  }
  return done === index ? 'trying' : 'waiting';
};

const linesOver = (low: number, high: number) => {
  const across = (hz: number) =>
    Math.min(1, Math.max(0, Math.log(hz / low) / Math.log(high / low)));
  const grid = frequencyGridFor(low, high);
  return {
    across,
    lines: { major: grid.major.map(across), minor: grid.minor.map(across) },
  };
};

/**
 * The case's plot as a ruler: its lines, its tones and where they lit, and
 * its strips past the spectrum, each passed or not.
 */
export const rulerOf = ({
  case: drawn,
  tones,
  edges,
}: IGridCaseVerdict): IRulerLines & {
  tones: IRulerTone[];
  strips: IRulerStrip[];
} => {
  const { across, lines } = linesOver(drawn.range[0], drawn.range[1]);
  return {
    ...lines,
    strips: (edges?.strips ?? []).map(({ side, fromHz, toHz, ok }) => ({
      key: side,
      left: across(fromHz),
      right: across(toHz),
      ok,
    })),
    tones: tones.map(({ hz, litHz, ok }) => ({
      key: String(hz),
      name: hzName(hz),
      at: across(hz),
      ...(litHz === undefined ? {} : { lit: across(litHz) }),
      ok,
    })),
  };
};

/**
 * How many tones of the pass with the slope on are done, `done` builds of
 * the whole check in, or undefined before that pass: it follows the tones
 * and the levels, and needs no build without a tone of its own
 * (`sceneStillGrid.ts`).
 */
const slopeDoneOf = (
  tones: readonly number[],
  levels: readonly number[],
  done: number,
) => {
  const slopeDone = done - tones.length - levels.length - 1;
  return slopeDone >= 0 ? slopeDone : undefined;
};

/**
 * The graph's ruler while the check runs, each tone done once its build is.
 * The build without a tone comes first (`sceneStillGrid.ts`); the levels
 * leave it whole; and the pass with the slope on sweeps it again. Over every
 * span the graph has, 10 Hz to 30 kHz, so the tones past 20 Hz and 20 kHz
 * stand where they are played rather than piled on an end.
 */
export const checkingRuler = (
  tones: readonly number[],
  levels: readonly number[],
  done: number,
): IRulerLines & { tones: ICheckingTone[] } => {
  const { across, lines } = linesOver(SPECTRUM_START, SPECTRUM_END);
  const slopeDone = slopeDoneOf(tones, levels, done);
  return {
    ...lines,
    tones: tones.map((hz, index) => ({
      key: String(hz),
      name: hzName(hz),
      at: across(hz),
      state: progressOf(index, slopeDone ?? done - 1),
    })),
  };
};

/**
 * The dB strip's ends: the scale's forty decibels, with 4 dB either side so
 * the 0 dB name is not cut at the end and a level drawn past the scale still
 * shows its miss.
 */
const STRIP_LOW_DB = -BAND_DEPTH_DB - 4;
const STRIP_HIGH_DB = 4;

const acrossScale = (db: number) =>
  Math.min(
    1,
    Math.max(0, (db - STRIP_LOW_DB) / (STRIP_HIGH_DB - STRIP_LOW_DB)),
  );

/** The scale's ticks as the graph draws them: every 10 dB, and the fives. */
const SCALE_LINES: IRulerLines = {
  major: Array.from({ length: BAND_DEPTH_DB / 10 + 1 }, (_, i) =>
    acrossScale(-10 * i),
  ),
  minor: Array.from({ length: BAND_DEPTH_DB / 10 }, (_, i) =>
    acrossScale(-10 * i - 5),
  ),
};

/** As the dB scale beside the graph writes it, true minus sign and all. */
const levelName = (db: number) => `${signedTick(db)} dB`;

/** The case's heights on a strip of the dB scale, -40 dB on its left. */
export const heightRulerOf = ({
  levels,
}: IGridHeightsVerdict): IRulerLines & { tones: IRulerTone[] } => ({
  ...SCALE_LINES,
  tones: levels.map(({ db, drawnDb, ok }) => ({
    key: String(db),
    name: levelName(db),
    at: acrossScale(db),
    ...(drawnDb === undefined ? {} : { lit: acrossScale(drawnDb) }),
    ok,
  })),
});

/**
 * The dB strip while the check runs. The levels are built after every tone
 * (`sceneStillGrid.ts`), so `done` counts the builds of the whole check.
 */
export const checkingHeightRuler = (
  levels: readonly number[],
  tones: readonly number[],
  done: number,
): IRulerLines & { tones: ICheckingTone[] } => ({
  ...SCALE_LINES,
  tones: levels.map((db, index) => ({
    key: String(db),
    name: levelName(db),
    at: acrossScale(db),
    state: progressOf(index, done - tones.length - 1),
  })),
});

/**
 * What the status says while the check runs: the tone being tried of the
 * tones the ruler draws, then the level being tried of the levels the strip
 * draws, then the tone being tried again with the slope on. "4 of 12" builds
 * beside eight tone lines read as a miscount; the first build is the silent
 * reference, counted with tone 1.
 */
export const checkingStatus = (
  tones: readonly number[],
  levels: readonly number[],
  done: number,
): TWords => {
  const slopeDone = slopeDoneOf(tones, levels, done);
  if (slopeDone !== undefined) {
    return {
      key: 'studio.publish.gridCheckingSlope',
      values: {
        done: String(Math.min(tones.length, slopeDone + 1)),
        total: String(tones.length),
      },
    };
  }
  const levelsDone = done - tones.length - 1;
  if (levelsDone >= 0 && levels.length > 0) {
    return {
      key: 'studio.publish.gridCheckingHeights',
      values: {
        done: String(Math.min(levels.length, levelsDone + 1)),
        total: String(levels.length),
      },
    };
  }
  return {
    key: 'studio.publish.gridChecking',
    values: {
      done: String(Math.min(tones.length, Math.max(1, done))),
      total: String(tones.length),
    },
  };
};
