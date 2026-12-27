/* FluidEQ — GPL-3.0-or-later */
import type { ILibraryNormalizationAnalysis, ILibraryTrack } from './types';

/** Whether the player folds a file of this many channels (`stereoFold.ts`). */
export const isFoldedSong = (channels: number | undefined): boolean =>
  (channels ?? 2) > 2;

/**
 * Whether a song's kept levels are of the song as it plays now, for a file of
 * this many channels.
 *
 * Those of a folded song say what they were measured under (`foldTrimDb`). One
 * kept without it was measured when its fold was played 7.7 to 9.9 dB lower:
 * used for even the second it takes to measure it again, it would raise the
 * song by all of that over what it needs. It is no measurement at all.
 */
export const isNormalizationAsPlayed = (
  analysis: ILibraryNormalizationAnalysis,
  channels: number | undefined,
): boolean =>
  !isFoldedSong(channels) || typeof analysis.foldTrimDb === 'number';

/** Whether a song needs no measuring. */
export const hasCurrentNormalization = (
  analysis: ILibraryNormalizationAnalysis | undefined,
): boolean =>
  analysis?.version === 3 &&
  typeof analysis.maxShortTermLufs === 'number' &&
  Number.isFinite(analysis.maxShortTermLufs);

/**
 * How much leading silence is worth a seek.
 *
 * Below this the jump costs a decoder re-sync for something nobody could hear
 * missing, and the incoming deck is better off simply starting at the file's
 * first sample.
 */
export const MIN_LEAD_IN_TRIM_MS = 250;

/** Where a song that follows another begins: at its music. */
export const leadInToTrimMs = (
  analysis: ILibraryNormalizationAnalysis | undefined,
): number => {
  const leadInMs = analysis?.edges?.leadInMs ?? 0;
  return leadInMs >= MIN_LEAD_IN_TRIM_MS ? leadInMs : 0;
};

type TSignature = Pick<ILibraryTrack, 'sizeBytes' | 'mtimeMs'>;

/** A meter upgrade must not erase valid noise facts, or borrow them from a
 * different file that happened to replace the cached path, or from the same
 * one played at another level: a floor is in dB. */
export const mergeNormalizationAnalysis = (
  measured: ILibraryNormalizationAnalysis | undefined,
  cached: ILibraryNormalizationAnalysis | undefined,
  signature: TSignature | undefined,
  expected: TSignature,
): ILibraryNormalizationAnalysis | undefined => {
  if (!measured) {
    return undefined;
  }
  const unchanged =
    signature?.sizeBytes === expected.sizeBytes &&
    signature?.mtimeMs === expected.mtimeMs &&
    cached?.foldTrimDb === measured.foldTrimDb;
  return {
    ...measured,
    noise: measured.noise ?? (unchanged ? cached?.noise : undefined),
  };
};
