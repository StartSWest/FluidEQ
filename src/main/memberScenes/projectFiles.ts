import fs from 'fs';
import path from 'path';
import type {
  TMemberProblemCode,
  TMemberSceneFile,
} from '../../common/memberScenes';
import { replaceBytesOverReaders } from '../atomicWrite';
import { leavesForNetwork } from '../networkPath';

/**
 * Every file a project folder hands the Studio, found and bounded before a
 * byte of it is read.
 *
 * The folder is the member's, but the files in it came from wherever their AI
 * or a forum post put them, so it is read as a stranger's. Only `pack.json`
 * and the names it declares are ever opened, and each name must be a plain
 * file name that resolves, links followed, to a file inside the folder.
 */

export const MANIFEST_FILE = 'pack.json';
export const MAX_MANIFEST_BYTES = 64 * 1024;
const PLAIN_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

export class ProjectProblem extends Error {
  constructor(
    readonly code: TMemberProblemCode,
    readonly file: TMemberSceneFile,
  ) {
    super(code);
  }
}

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * What each file `pack.json` names must be called. The Studio writes over
 * the source from its code pane and over the artwork from its Pictures card,
 * so a name is also a promise about what may be overwritten: a folder from
 * anywhere once named `thesis.docx` as its artwork, and the next picture
 * saved replaced that file with a WebP.
 */
const FILE_KINDS: Record<TMemberSceneFile, RegExp> = {
  'pack.json': /^pack\.json$/,
  source: /\.(?:frag|glsl)$/i,
  artwork: /\.webp$/i,
  world: /\.(?:frag|vert|glsl|glb|json)$/i,
};

/** A name `pack.json` may give a file: plain, in this folder, never a path. */
export const isPlainFileName = (name: string, file: TMemberSceneFile) =>
  PLAIN_NAME.test(name) && !name.includes('..') && FILE_KINDS[file].test(name);

/**
 * The real path of a file the manifest names, or a problem.
 *
 * `..` and separators are refused by the name pattern before the filesystem
 * is asked anything; the real-path comparison then catches the one route the
 * pattern cannot see — a plain name that is itself a link out of the folder.
 * One that leads to another computer is refused before it is followed
 * (`networkPath.ts`).
 */
export const resolveInside = async (
  folder: string,
  name: string,
  file: TMemberSceneFile,
): Promise<string> => {
  if (!isPlainFileName(name, file)) {
    throw new ProjectProblem('unsafe-path', file);
  }
  if (await leavesForNetwork(folder, name)) {
    throw new ProjectProblem('unsafe-path', file);
  }
  let real: string;
  try {
    real = await fs.promises.realpath(path.join(folder, name));
  } catch {
    throw new ProjectProblem('missing-file', file);
  }
  const home = await fs.promises.realpath(folder);
  const relative = path.relative(home, real);
  if (
    relative === '' ||
    relative.startsWith('..') ||
    path.isAbsolute(relative)
  ) {
    throw new ProjectProblem('unsafe-path', file);
  }
  const stats = await fs.promises.stat(real);
  if (!stats.isFile() || path.dirname(real) !== home) {
    throw new ProjectProblem('unsafe-path', file);
  }
  return real;
};

/** The last write asked of each project file still being written, by its path. */
const lastWrites = new Map<string, Promise<void>>();

/**
 * `write` once every write asked of this file before it has ended, well or
 * badly. Two at once stood in each other's way: each opens the file to check
 * it, and Windows refuses to replace a file somebody has open, so a save of
 * the member's was reported as failed over one of our own (2026-12-22). In
 * turn, the last one asked is also the one that is kept.
 */
const inTurn = (filePath: string, write: () => Promise<void>) => {
  // Windows takes two spellings of one name for the same file.
  const key = process.platform === 'win32' ? filePath.toLowerCase() : filePath;
  const before = lastWrites.get(key) ?? Promise.resolve();
  // One that failed told its own caller: the next only waits for its end.
  const mine = before.catch(() => undefined).then(write);
  lastWrites.set(key, mine);
  const forget = () => {
    if (lastWrites.get(key) === mine) {
      lastWrites.delete(key);
    }
  };
  mine.then(forget, forget);
  return mine;
};

/**
 * Writes a file in the project folder, and only there: created fresh when
 * nothing has the name (so nothing can be followed), otherwise only over the
 * plain file `resolveInside` found, with no second name and open to writing.
 * Written by path after a check instead, a link swapped in between them, or a
 * hard link to a file outside the folder, carried the write out of it.
 *
 * What is there is never emptied first. The new bytes are written whole
 * beside it and then take its place (`replaceBytesOverReaders`): it was cut
 * to nothing before it was written, so an app that ended there, or a full
 * disk, left the member's `pack.json`, shader or artwork empty. Taking a
 * name's place follows no link, and that the name is still that plain file
 * is asked again just before.
 */
const writeNow = async (
  folder: string,
  name: string,
  file: TMemberSceneFile,
  data: string | Uint8Array,
): Promise<void> => {
  let created: fs.promises.FileHandle | undefined;
  try {
    created = await fs.promises.open(path.join(folder, name), 'wx');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') {
      throw error;
    }
  }
  if (created) {
    try {
      await created.writeFile(data);
    } finally {
      await created.close();
    }
    return;
  }
  const real = await resolveInside(folder, name, file);
  const checked = await fs.promises.lstat(real, { bigint: true });
  // Opened to write, though nothing is written through it: a file that is
  // read-only, or that another program lets nobody write, is refused here.
  const handle = await fs.promises.open(real, 'r+');
  try {
    const opened = await handle.stat({ bigint: true });
    if (
      !checked.isFile() ||
      opened.ino !== checked.ino ||
      opened.dev !== checked.dev ||
      opened.nlink !== BigInt(1)
    ) {
      throw new ProjectProblem('unsafe-path', file);
    }
  } finally {
    await handle.close();
  }
  await replaceBytesOverReaders(
    real,
    typeof data === 'string' ? Buffer.from(data, 'utf8') : data,
    async () => {
      const still = await resolveInside(folder, name, file);
      const now = await fs.promises.lstat(still, { bigint: true });
      if (still !== real || !now.isFile() || now.nlink !== BigInt(1)) {
        throw new ProjectProblem('unsafe-path', file);
      }
    },
  );
};

/** `writeNow`, after every write already asked of the same file. */
export const writeInside = (
  folder: string,
  name: string,
  file: TMemberSceneFile,
  data: string | Uint8Array,
): Promise<void> =>
  inTurn(path.resolve(folder, name), () => writeNow(folder, name, file, data));

export const readBounded = async (
  real: string,
  limit: number,
  file: TMemberSceneFile,
): Promise<Buffer> => {
  const stats = await fs.promises.stat(real);
  if (stats.size > limit) {
    throw new ProjectProblem('file-too-large', file);
  }
  return fs.promises.readFile(real);
};

/**
 * Files read from the Code tab's unsaved text instead of the disk, by the
 * name the folder knows them by (`projectCodeDraft.ts`). Each is still found
 * and checked as a plain file inside the folder first, and held to its
 * file's limit, so a draft builds exactly as the same text saved would.
 */
export type TProjectDrafts = ReadonlyMap<string, string>;

/**
 * Unsaved text standing in for a file's bytes (`TProjectDrafts`), refused
 * past the same limit the file itself is read under.
 */
export const boundedDraft = (
  text: string,
  limit: number,
  file: TMemberSceneFile,
): Buffer => {
  const bytes = Buffer.from(text, 'utf8');
  if (bytes.byteLength > limit) {
    throw new ProjectProblem('file-too-large', file);
  }
  return bytes;
};

export const readManifest = async (
  folder: string,
): Promise<Record<string, unknown>> => {
  if (await leavesForNetwork(folder, MANIFEST_FILE)) {
    throw new ProjectProblem('unsafe-path', 'pack.json');
  }
  let real: string;
  try {
    real = await fs.promises.realpath(path.join(folder, MANIFEST_FILE));
  } catch {
    throw new ProjectProblem('missing-file', 'pack.json');
  }
  if (path.dirname(real) !== (await fs.promises.realpath(folder))) {
    throw new ProjectProblem('unsafe-path', 'pack.json');
  }
  const bytes = await readBounded(real, MAX_MANIFEST_BYTES, 'pack.json');
  let parsed: unknown;
  try {
    parsed = JSON.parse(bytes.toString('utf8'));
  } catch {
    throw new ProjectProblem('bad-json', 'pack.json');
  }
  if (!isRecord(parsed)) {
    throw new ProjectProblem('bad-json', 'pack.json');
  }
  return parsed;
};
