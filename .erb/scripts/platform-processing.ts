/* FluidEQ — GPL-3.0-or-later */
import { existsSync, readFileSync } from 'fs';
import path from 'path';

/**
 * THE MEASURED RACKS ON A PLATFORM BRANCH.
 *
 * The DSP receipts (`docs/dsp/factory-rack-audit.json`,
 * `music-reference-audit.json`) say which sources they were measured with,
 * and their tests hold the tree to exactly those (`musicProcessingSources`):
 * every file the sound is built from, CMake lists and platform folders
 * included. They are rendered on main, from recordings that are in no
 * repository. A platform branch adds its own files to that tree (the Mac's
 * Core Audio backend, its number and path shims) and edits the build lists
 * for them, so on `macos` the tree is never the one main measured, and the
 * three tests that hold it failed there at every refresh.
 *
 * What a platform branch can prove is that ITS build of the same racks
 * comes out as main's did: the native fixture tests run the racks through
 * this platform's own build and compare them with numbers main recorded
 * (`VERIFIED_BY`). So the branch keeps one record of its own, made only
 * after those tests pass on this very tree (`record-platform-processing.ts`):
 * the tree's fingerprint, and the fingerprint the receipts were measured
 * with. While both still hold, the receipts' sources are the ones accepted
 * for this tree. A source that changes here, or receipts rendered again on
 * main, break the pair, and the tests fail until the racks are run again.
 *
 * Nothing here on main: without the record the tree is asked for itself.
 */
export const PLATFORM_RECORD = 'docs/dsp/platform-processing.json';
const RECEIPT = 'docs/dsp/music-reference-audit.json';

/** The native tests that put this platform's build of the racks beside main's numbers. */
export const VERIFIED_BY = ['music-factory', 'engine-gaming-stability'];

export interface IProcessingSources {
  files: string[];
  sha256: string;
}

export interface IPlatformProcessing {
  schema: 1;
  /** The fingerprint the receipts were measured with, on main. */
  measuredWith: string;
  /** This tree's own, as it stood when the racks were run on it. */
  tree: string;
  verifiedBy: string[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const readJson = (file: string): unknown => {
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as unknown;
  } catch {
    return undefined;
  }
};

export const readPlatformProcessing = (
  root: string,
): IPlatformProcessing | undefined => {
  const file = path.join(root, PLATFORM_RECORD);
  const value = existsSync(file) ? readJson(file) : undefined;
  return isRecord(value) &&
    value.schema === 1 &&
    typeof value.measuredWith === 'string' &&
    typeof value.tree === 'string' &&
    Array.isArray(value.verifiedBy) &&
    VERIFIED_BY.every((test) => (value.verifiedBy as unknown[]).includes(test))
    ? (value as unknown as IPlatformProcessing)
    : undefined;
};

/** The sources the receipts on disk say they were measured with. */
export const receiptProcessingSources = (
  root: string,
): IProcessingSources | undefined => {
  const receipt = readJson(path.join(root, RECEIPT));
  const sources = isRecord(receipt) ? receipt.processingSources : undefined;
  return isRecord(sources) &&
    typeof sources.sha256 === 'string' &&
    Array.isArray(sources.files) &&
    sources.files.every((file) => typeof file === 'string')
    ? { files: sources.files as string[], sha256: sources.sha256 }
    : undefined;
};

/**
 * The sources the receipts must name to stand for this tree: the tree's own,
 * or, on a platform branch whose racks were run on this exact tree, the ones
 * main measured.
 */
export const acceptedProcessingSources = (
  root: string,
  tree: IProcessingSources,
): IProcessingSources => {
  const record = readPlatformProcessing(root);
  const measured = receiptProcessingSources(root);
  return record &&
    measured &&
    record.tree === tree.sha256 &&
    record.measuredWith === measured.sha256
    ? measured
    : tree;
};
