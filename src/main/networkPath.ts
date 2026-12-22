/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import path from 'path';

/**
 * Whether asking the disk about a path would ask another computer.
 *
 * Only looking whether `\\host\share\x` is there waits on that host, for some
 * twenty seconds when it does not answer. So a path that did not come from the
 * member's own picker is judged here by its name, link by link, before
 * anything follows it.
 *
 * A project kept on a network drive is the member's own choice: what lies
 * inside it is reached as always (`own`).
 *
 * The rule is FluidWallpapers' too, whose Studio opens the same projects.
 */

/** `\\?\C:\...` or `\\.\C:\...`: a drive of this computer, spelled at length. */
const LOCAL_DEVICE = /^\\\\[?.]\\[A-Za-z]:(?:\\|$)/;

/**
 * A path the window names (`rendererPaths.ts`) that is on another computer, by
 * its text alone. Two leading separators are the whole signature, in every
 * spelling Windows takes; only a drive letter behind `\\?\` or `\\.\` is
 * local, which a file dropped on the window may well be.
 */
export const isNetworkPath = (value: string): boolean => {
  const normalized = value.replace(/\//g, '\\');
  return normalized.startsWith('\\\\') && !LOCAL_DEVICE.test(normalized);
};

/** Links followed before a path is taken for one that never ends. */
const MOST_LINKS = 40;

/**
 * A name on another computer: `\\host\share`, by either slash, and Windows'
 * other spellings of one (`\\?\UNC\…`, `\\.\…`). A device's name and a drive's
 * long one (`\\?\C:\…`) start the same and are held to the same: no project
 * names its files so.
 */
const isNetworkName = (target: string): boolean =>
  process.platform === 'win32' && /^[\\/]{2}/.test(target);

/** `file://host/x`, `smb://…`: an address, which is no path of a project. */
export const isAddress = (text: string): boolean =>
  /^[a-z][a-z0-9+.-]+:[\\/]{2}/i.test(text);

const folded = (target: string): string =>
  process.platform === 'win32' ? target.toLowerCase() : target;

/** Whether `target` is `folder` or lies inside it, by name alone. */
const isWithin = (folder: string, target: string): boolean => {
  const base = folded(folder).replace(/[\\/]+$/, '');
  const here = folded(target).replace(/[\\/]+$/, '');
  return here === base || here.startsWith(`${base}${path.sep}`);
};

/**
 * What stands at a path, its own name alone: where its link leads, if one.
 * Only a link is one. OneDrive keeps every file as something Windows calls by
 * the same name, and the disk says of those that they are plain (3,188 of
 * them asked on 2026-12-22, the online-only ones too).
 */
type TStands = { leads: string } | 'plain' | 'nothing' | 'unreadable';

/**
 * The judging itself, one part of the path at a time: each part is asked of
 * the disk without being followed, by whichever caller (`reachesNetwork`,
 * `leavesForNetwork`); a link is read, and judged by where it leads. What is
 * not there leads nowhere.
 */
function* judge(
  target: string,
  own: readonly string[],
): Generator<string, boolean, TStands> {
  let at = path.resolve(target);
  for (let followed = 0; followed <= MOST_LINKS; followed += 1) {
    const whole = at;
    const home = own.find((folder) => isWithin(folder, whole));
    if (home === undefined && isNetworkName(whole)) {
      return true;
    }
    let here = home ?? path.parse(whole).root;
    const parts = path.relative(here, whole).split(path.sep).filter(Boolean);
    let next: string | undefined;
    for (let index = 0; index < parts.length; index += 1) {
      here = path.join(here, parts[index]);
      const stands = yield here;
      if (stands === 'nothing') {
        return false;
      }
      if (stands === 'unreadable') {
        // A link that will not say where it leads is not followed.
        return true;
      }
      if (stands !== 'plain') {
        next = path.resolve(
          path.dirname(here),
          stands.leads,
          ...parts.slice(index + 1),
        );
        break;
      }
    }
    if (next === undefined) {
      return false;
    }
    at = next;
  }
  // Links that never end.
  return true;
}

const standsNow = (target: string): TStands => {
  try {
    if (!fs.lstatSync(target).isSymbolicLink()) {
      return 'plain';
    }
  } catch {
    return 'nothing';
  }
  try {
    return { leads: fs.readlinkSync(target) };
  } catch {
    return 'unreadable';
  }
};

/**
 * Whether reaching `target`, a whole path, would reach another computer
 * anywhere but inside one of the `own` folders.
 */
export const reachesNetwork = (
  target: string,
  own: readonly string[] = [],
): boolean => {
  const steps = judge(target, own);
  let step = steps.next();
  while (!step.done) {
    step = steps.next(standsNow(step.value));
  }
  return step.value;
};

/** A project's folder by its two names: as it is listed, and where it is. */
export const namesOfFolder = (folder: string): string[] => {
  const listed = path.resolve(folder);
  try {
    return [listed, fs.realpathSync.native(listed)];
  } catch {
    return [listed];
  }
};

const standsAt = async (target: string): Promise<TStands> => {
  try {
    if (!(await fs.promises.lstat(target)).isSymbolicLink()) {
      return 'plain';
    }
  } catch {
    return 'nothing';
  }
  try {
    return { leads: await fs.promises.readlink(target) };
  } catch {
    return 'unreadable';
  }
};

/**
 * Whether the file `relative` of the project in `folder` is a link, or lies
 * behind one, that leads to another computer. For the readers that follow a
 * name to its real path and judge it after.
 */
export const leavesForNetwork = async (
  folder: string,
  relative: string,
): Promise<boolean> => {
  const listed = path.resolve(folder);
  const target = path.join(listed, relative);
  const judged = async (own: readonly string[]): Promise<boolean> => {
    const steps = judge(target, own);
    let step = steps.next();
    while (!step.done) {
      // eslint-disable-next-line no-await-in-loop -- each part is asked only once the one before it is known
      step = steps.next(await standsAt(step.value));
    }
    return step.value;
  };
  if (!(await judged([listed]))) {
    return false;
  }
  // The project on a network drive, and a link in it by the share's name.
  const really = await fs.promises.realpath(listed).catch(() => listed);
  return judged([listed, really]);
};
