/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type {
  IGridCaseReading,
  IGridToneReading,
} from '../../common/sceneGridCheck';
import { isStudioAgentShape } from '../../common/studioAgent';

/**
 * The grid check's readings as the window sent them
 * (`studio/studioGridCheck.ts`), read as a stranger's before the judge
 * (`common/sceneGridCheck.ts`) or the member's AI sees any of it: the page
 * runs other people's shaders.
 */

/** Far more than the check draws; past it the window is saying too much. */
const MOST_CASES = 32;
const MOST_TONES = 32;

const finite = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const positive = (value: unknown): value is number =>
  finite(value) && value > 0;

const fields = (raw: unknown): Record<string, unknown> | undefined =>
  typeof raw === 'object' && raw !== null && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : undefined;

const readTone = (raw: unknown): IGridToneReading | undefined => {
  const tone = fields(raw);
  if (!tone || !positive(tone.hz)) {
    return undefined;
  }
  if (tone.lit === undefined) {
    return { hz: tone.hz };
  }
  const lit = fields(tone.lit);
  return lit && finite(lit.x) && finite(lit.width) && lit.width >= 0
    ? { hz: tone.hz, lit: { x: lit.x, width: lit.width } }
    : undefined;
};

const readPair = (raw: unknown): readonly [number, number] | undefined =>
  Array.isArray(raw) &&
  raw.length === 2 &&
  positive(raw[0]) &&
  positive(raw[1]) &&
  raw[0] < raw[1]
    ? [raw[0], raw[1]]
    : undefined;

const readCase = (raw: unknown): IGridCaseReading | undefined => {
  const reading = fields(raw);
  if (!reading || !isStudioAgentShape(reading.shape)) {
    return undefined;
  }
  const range = readPair(reading.range);
  const rect = reading.spectrumRect;
  const closer = fields(reading.closer);
  if (
    !range ||
    !Array.isArray(rect) ||
    rect.length !== 4 ||
    !rect.every(finite) ||
    (reading.closer !== undefined &&
      !(closer && positive(closer.hz) && positive(closer.times))) ||
    !Array.isArray(reading.tones) ||
    reading.tones.length === 0 ||
    reading.tones.length > MOST_TONES
  ) {
    return undefined;
  }
  const tones = reading.tones.map(readTone);
  if (!tones.every((tone): tone is IGridToneReading => tone !== undefined)) {
    return undefined;
  }
  return {
    shape: reading.shape,
    range,
    ...(closer && positive(closer.hz) && positive(closer.times)
      ? { closer: { hz: closer.hz, times: closer.times } }
      : {}),
    spectrumRect: [rect[0], rect[1], rect[2], rect[3]],
    tones,
  };
};

/** Every case whole, or nothing: a judge of half the check would pass it. */
const readGridReadings = (raw: unknown): IGridCaseReading[] | undefined => {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MOST_CASES) {
    return undefined;
  }
  const cases = raw.map(readCase);
  return cases.every((reading): reading is IGridCaseReading => !!reading)
    ? cases
    : undefined;
};

export default readGridReadings;
