import { randomBytes } from 'crypto';
import fs from 'fs';
import path from 'path';
import { MAX_MEMBER_NAME_LENGTH } from '../../common/memberScenes';
import type { TProjectStart } from '../../common/studioProjectStart';
import { writeStarterProject } from './project';
import { MANIFEST_FILE } from './projectFiles';

/**
 * New Studio projects, made where the member keeps them.
 *
 * A member chooses one projects folder, once; "New project" then asks only
 * for a name and makes a folder of that name inside it, with a scene that
 * already moves. The page sends the name and nothing else: it becomes one
 * path segment here, cleaned until no operating system could read it as
 * anything but a folder name, and the folder is checked to sit directly in
 * the projects folder before a byte is written.
 */

/** Where projects go until the member chooses somewhere else. */
export const defaultProjectsRoot = (documentsDir: string) =>
  path.join(documentsDir, 'FluidEQ Studio');

// Names Windows keeps for devices, with or without an extension: a folder
// called "con" cannot be made, and "con.txt" is no better.
const RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;

// Characters no folder name may hold on Windows, plus the ASCII controls.
// Written as a class of escapes: the controls are invisible, and a visible
// backslash here is one people "tidy".
// eslint-disable-next-line no-control-regex -- the controls are what it removes
const FORBIDDEN = /[\u0000-\u001f<>:"/\\|?*\u007f]/g;

/**
 * `name` as a folder name every system accepts, or undefined when nothing of
 * it is left: separators, reserved names and the dots that mean "here" and
 * "up" can never come through.
 */
export const folderNameFor = (name: string): string | undefined => {
  const cleaned = name
    .normalize('NFC')
    .replace(FORBIDDEN, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    // Leading dots hide a folder on macOS and Linux, and are what was left
    // of a "../" once its slashes went.
    .replace(/^[. ]+/, '')
    .slice(0, MAX_MEMBER_NAME_LENGTH)
    // Windows drops a trailing dot or space, and the folder it made would
    // not be the one asked for.
    .replace(/[. ]+$/, '');
  if (!cleaned || RESERVED.test(cleaned)) {
    return undefined;
  }
  return cleaned;
};

/**
 * A pack id for a scene called `name`: lowercase letters, digits and dashes,
 * starting with a letter. A name an id cannot say whole (one written in
 * Japanese, one that starts with a number) gets a few letters of its own at
 * the end: two such names came out the same, and the second scene was taken
 * for a new version of the first by everybody who had it.
 */
export const sceneIdFor = (name: string): string => {
  const plain = name
    .normalize('NFD')
    // The combining marks an accented letter decomposes into.
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  const slug = plain
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^[^a-z]+/, '')
    .slice(0, 48)
    .replace(/-+$/, '');
  const isWhole =
    slug.length >= 2 &&
    // An emoji or a sign is part of the name and no id can hold it.
    !/\p{S}/u.test(plain) &&
    slug.replaceAll('-', '') === plain.replace(/[^\p{L}\p{N}]/gu, '');
  if (isWhole) {
    return slug;
  }
  const own = randomBytes(4).toString('hex');
  return `${slug.length >= 2 ? slug.slice(0, 39).replace(/-+$/, '') : 'scene'}-${own}`;
};

/** Whether `folder` holds a scene: a plain `pack.json` of its own. */
export const holdsScene = async (folder: string): Promise<boolean> => {
  try {
    return (await fs.promises.lstat(path.join(folder, MANIFEST_FILE))).isFile();
  } catch {
    return false;
  }
};

/**
 * Every folder directly inside `folder` that holds a scene, in name order,
 * or none when it holds none or cannot be read. One level down, and never
 * through a link: a junction in a projects folder can point anywhere, the
 * folder itself included.
 */
export const findScenesInside = async (folder: string): Promise<string[]> =>
  (await sortScenes(await foldersInside(folder))).scenes;

/** The plain folders directly inside `folder`, in name order; none when unread. */
const foldersInside = async (folder: string): Promise<string[]> => {
  let entries: fs.Dirent[];
  try {
    entries = await fs.promises.readdir(folder, { withFileTypes: true });
  } catch {
    return [];
  }
  return entries
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }),
    )
    .map((name) => path.join(folder, name));
};

/** `candidates` split into the scenes and the folders that are not one. */
const sortScenes = async (candidates: readonly string[]) => {
  const held = await Promise.all(candidates.map(holdsScene));
  return {
    scenes: candidates.filter((_, index) => held[index]),
    others: candidates.filter((_, index) => !held[index]),
  };
};

/**
 * The scenes of a folder of projects, and of the folders of projects inside
 * it: one level further down where a folder in it holds no scene itself.
 * FluidWallpapers keeps its projects that way (Ivan's `FluidWallpapers
 * StudioLilinWallpapers<scene>`): opened one level deep, that folder
 * held no scene and was listed as a broken project of its own. Never inside
 * a scene, and never through a link.
 */
export const findScenesBelow = async (folder: string): Promise<string[]> => {
  const top = await sortScenes(await foldersInside(folder));
  const deeper = await Promise.all(top.others.map(findScenesInside));
  return [...top.scenes, ...deeper.flat()];
};

/**
 * The projects a folder the member opened stands for: the folder itself when
 * it holds a scene, or when nothing in it does (an empty folder is where a
 * chat's files get saved); otherwise every folder directly inside it that
 * holds one, a level further down too (`findScenesBelow`). Opened as one
 * project, a folder of scenes showed nothing but "pack.json is missing".
 */
export const findProjectFolders = async (folder: string): Promise<string[]> => {
  if (await holdsScene(folder)) {
    return [folder];
  }
  const found = await findScenesBelow(folder);
  return found.length > 0 ? found : [folder];
};

export type TNewProjectOutcome =
  | { ok: true; folder: string }
  | { ok: false; reason: 'invalid' | 'exists' | 'failed' };

/**
 * Makes `root/<name>` with the starter scene in it, or a blank one, named
 * `name`. The
 * projects folder itself is made if it is not there yet; a folder of that
 * name already in it is never touched.
 */
export const createProjectFolder = async (
  root: string,
  name: string,
  start?: TProjectStart,
): Promise<TNewProjectOutcome> => {
  const folderName = folderNameFor(name);
  if (!folderName) {
    return { ok: false, reason: 'invalid' };
  }
  const folder = path.join(root, folderName);
  if (path.dirname(folder) !== path.normalize(root)) {
    return { ok: false, reason: 'invalid' };
  }
  try {
    await fs.promises.mkdir(root, { recursive: true });
    // Not recursive: this is what refuses a folder that already exists.
    await fs.promises.mkdir(folder);
  } catch (error) {
    return {
      ok: false,
      reason:
        (error as NodeJS.ErrnoException).code === 'EEXIST'
          ? 'exists'
          : 'failed',
    };
  }
  const written = await writeStarterProject(
    folder,
    { name: folderName, id: sceneIdFor(folderName) },
    start,
  );
  return written === 'written'
    ? { ok: true, folder }
    : { ok: false, reason: 'exists' };
};
