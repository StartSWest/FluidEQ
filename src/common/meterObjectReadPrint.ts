/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  MAX_SCALE_LABELS,
  isRecord,
  numberIn,
  oneOf,
  readArtColour,
  readPicture,
} from './instrumentArt';
import {
  METER_OBJECT_WIDTH,
  type IMeterObjectLabel,
  type IMeterObjectLetters,
  type IMeterObjectScale,
  type IMeterTickRun,
} from './meterObject';

/** Reads what an object meter prints: its scale and its channels' letters. */

const MAX_TICK_RUNS = 4;

type TPictures = Record<string, string>;

/** The entries of a list that can be read, as many as are allowed. */
export const readList = <T>(
  value: unknown,
  most: number,
  read: (one: unknown) => T | undefined,
): T[] =>
  (Array.isArray(value) ? value.slice(0, most) : [])
    .map(read)
    .filter((one): one is T => one !== undefined);

const readLabel = (
  value: unknown,
  pictures: TPictures,
): IMeterObjectLabel | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const db = numberIn(value.db, -60, 0, 0);
  const picture = readPicture(value.picture, pictures);
  const aspect = numberIn(value.aspect, 0.1, 8);
  const from = numberIn(value.from, 0, 1, 0);
  const to = numberIn(value.to, 0, 1, 1);
  return db === undefined ||
    picture === undefined ||
    aspect === undefined ||
    from === undefined ||
    to === undefined ||
    to <= from
    ? undefined
    : { db, picture, aspect, from, to };
};

const readRuns = (value: unknown): IMeterTickRun[] =>
  readList(value, MAX_TICK_RUNS, (run): IMeterTickRun | undefined => {
    if (!isRecord(run)) {
      return undefined;
    }
    const x = numberIn(run.x, 0, METER_OBJECT_WIDTH);
    const length = numberIn(run.length, -16, 16);
    return x === undefined || length === undefined ? undefined : { x, length };
  });

const readAlign = (value: unknown) =>
  oneOf(value, ['left', 'center', 'right'] as const, 'center');

const readTwin = (value: unknown): IMeterObjectScale['twin'] => {
  if (!isRecord(value)) {
    return undefined;
  }
  const x = numberIn(value.x, 0, METER_OBJECT_WIDTH);
  const align = readAlign(value.align);
  return x === undefined || align === undefined ? undefined : { x, align };
};

export const readScale = (
  value: unknown,
  pictures: TPictures,
): IMeterObjectScale | undefined => {
  if (!isRecord(value) || !Array.isArray(value.labels)) {
    return undefined;
  }
  const labels = value.labels
    .slice(0, MAX_SCALE_LABELS)
    .map((label) => readLabel(label, pictures))
    .filter((label): label is IMeterObjectLabel => label !== undefined);
  const size = numberIn(value.size, 5, 16);
  const x = numberIn(value.x, 0, METER_OBJECT_WIDTH);
  const align = readAlign(value.align);
  const ink = readArtColour(value.ink);
  const zero = value.zero === undefined ? ink : readArtColour(value.zero);
  const ticks = value.ticks === undefined ? ink : readArtColour(value.ticks);
  if (
    labels.length === 0 ||
    size === undefined ||
    x === undefined ||
    align === undefined ||
    ink === undefined ||
    zero === undefined ||
    ticks === undefined
  ) {
    return undefined;
  }
  const relief = readArtColour(value.relief);
  const twin = readTwin(value.twin);
  const zones = isRecord(value.zones) ? value.zones : {};
  const hot = readArtColour(zones.hot);
  const over = readArtColour(zones.over);
  return {
    labels,
    size,
    x,
    align,
    ink,
    zero,
    ticks,
    runs: readRuns(value.runs),
    ...(twin === undefined ? {} : { twin }),
    ...(relief === undefined ? {} : { relief }),
    ...(hot === undefined || over === undefined
      ? {}
      : { zones: { hot, over, runs: readRuns(zones.runs) } }),
  };
};

export const readLetters = (
  value: unknown,
  pictures: TPictures,
): IMeterObjectLetters | undefined => {
  if (!isRecord(value) || !Array.isArray(value.pictures)) {
    return undefined;
  }
  const [left, right] = value.pictures.map((one) => readLabel(one, pictures));
  const size = numberIn(value.size, 5, 16);
  const foot = numberIn(value.foot, 0, 80);
  const ink = readArtColour(value.ink);
  const relief = readArtColour(value.relief);
  return !left ||
    !right ||
    size === undefined ||
    foot === undefined ||
    ink === undefined
    ? undefined
    : {
        pictures: [left, right],
        size,
        foot,
        ink,
        ...(relief === undefined ? {} : { relief }),
      };
};
