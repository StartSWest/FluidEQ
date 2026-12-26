/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ILibraryNormalizationAnalysis } from '../../common/library/types';
import readWholeSong from './wholeSongReader';

const NUMBERS = [
  'integratedLufs',
  'truePeakDbtp',
  'maxShortTermLufs',
  'foldTrimDb',
  'leadInMs',
  'endMs',
] as const;

type TTrackLevel = Record<(typeof NUMBERS)[number], number>;

const isTrackLevel = (value: unknown): value is TTrackLevel =>
  typeof value === 'object' &&
  value !== null &&
  NUMBERS.every((name) =>
    Number.isFinite((value as Record<string, unknown>)[name]),
  );

/** `song_level_json` in native/dsp-host/src/song_level.cpp. */
export const parseTrackLevel = (
  text: string,
): ILibraryNormalizationAnalysis | undefined => {
  let level: unknown;
  try {
    level = JSON.parse(text);
  } catch {
    // A host built before it could measure answers as itself.
    return undefined;
  }
  if (!isTrackLevel(level)) {
    return undefined;
  }
  const { leadInMs, endMs, ...levels } = level;
  return { version: 3, ...levels, edges: { leadInMs, endMs } };
};

/** How loud a song is as the player plays it, read by the player's own
 * program; nothing for a file it could not read or was told to leave. */
const readTrackLevel = async (
  executablePath: string,
  trackPath: string,
  signal: AbortSignal,
): Promise<ILibraryNormalizationAnalysis | undefined> => {
  const bytes = await readWholeSong(
    executablePath,
    '--song-level',
    trackPath,
    signal,
  );
  return bytes && parseTrackLevel(bytes.toString('utf8'));
};

export default readTrackLevel;
