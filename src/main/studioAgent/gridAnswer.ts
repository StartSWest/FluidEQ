/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type {
  IGridCaseReading,
  IGridToneReading,
} from '../../common/sceneGridCheck';
import type {
  IGridEdgeReading,
  TGridEdgeSide,
} from '../../common/sceneGridEdges';
import type { IGridLevelReading } from '../../common/sceneGridHeights';
import type { ISceneWave } from '../../common/sceneWave';
import { isStudioAgentShape } from '../../common/studioAgent';

/**
 * The grid check's readings as the window sent them
 * (`studio/studioGridCheck.ts`), read as a stranger's before the judge
 * (`common/sceneGridCheck.ts`) or the member's AI sees any of it: the page
 * runs other people's shaders.
 *
 * Every part the window measures is read, not only the tones: until
 * 2026-12-09 the heights and a case's own wave were dropped here, so the
 * AI's check_grid judged the frequencies alone and called a scene done that
 * Publish then held back for its heights - the opposite of the one judge
 * both are meant to share.
 */

/** Far more than the check draws; past it the window is saying too much. */
const MOST_CASES = 32;
const MOST_TONES = 32;
const MOST_LEVELS = 8;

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

const readLevel = (raw: unknown): IGridLevelReading | undefined => {
  const level = fields(raw);
  if (!level || !finite(level.db)) {
    return undefined;
  }
  if (level.reach === undefined) {
    return { db: level.db };
  }
  return finite(level.reach) ? { db: level.db, reach: level.reach } : undefined;
};

const EDGE_SIDES: readonly TGridEdgeSide[] = ['low', 'high'];

const readEdge = (raw: unknown): IGridEdgeReading | undefined => {
  const edge = fields(raw);
  const side = EDGE_SIDES.find((each) => each === edge?.side);
  if (!edge || !side) {
    return undefined;
  }
  if (edge.covered === undefined) {
    return { side };
  }
  return finite(edge.covered) && edge.covered >= 0 && edge.covered <= 1
    ? { side, covered: edge.covered }
    : undefined;
};

/**
 * A list of `read` items no longer than `most`: absent stays absent, and
 * anything malformed is `false`, which fails the whole case.
 */
const readList = <TItem>(
  raw: unknown,
  most: number,
  read: (item: unknown) => TItem | undefined,
): TItem[] | undefined | false => {
  if (raw === undefined) {
    return undefined;
  }
  if (!Array.isArray(raw) || raw.length > most) {
    return false;
  }
  const items = raw.map(read);
  return items.every((item): item is TItem => item !== undefined)
    ? items
    : false;
};

const readWave = (raw: unknown): ISceneWave | undefined | false => {
  if (raw === undefined) {
    return undefined;
  }
  const wave = fields(raw);
  return wave && finite(wave.height) && finite(wave.position)
    ? { height: wave.height, position: wave.position }
    : false;
};

const readCase = (raw: unknown): IGridCaseReading | undefined => {
  const reading = fields(raw);
  if (!reading || !isStudioAgentShape(reading.shape)) {
    return undefined;
  }
  const range = readPair(reading.range);
  const rect = reading.spectrumRect;
  if (
    !range ||
    !Array.isArray(rect) ||
    rect.length !== 4 ||
    !rect.every(finite) ||
    !Array.isArray(reading.tones) ||
    reading.tones.length === 0 ||
    reading.tones.length > MOST_TONES
  ) {
    return undefined;
  }
  const tones = reading.tones.map(readTone);
  const levels = readList(reading.levels, MOST_LEVELS, readLevel);
  const edges = readList(reading.edges, EDGE_SIDES.length, readEdge);
  const wave = readWave(reading.wave);
  if (
    !tones.every((tone): tone is IGridToneReading => tone !== undefined) ||
    levels === false ||
    edges === false ||
    wave === false ||
    (reading.slope !== undefined && !finite(reading.slope))
  ) {
    return undefined;
  }
  return {
    shape: reading.shape,
    range,
    ...(wave ? { wave } : {}),
    ...(finite(reading.slope) ? { slope: reading.slope } : {}),
    spectrumRect: [rect[0], rect[1], rect[2], rect[3]],
    tones,
    ...(levels ? { levels } : {}),
    ...(edges ? { edges } : {}),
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
