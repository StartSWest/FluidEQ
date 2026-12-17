/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createHash } from 'crypto';
import fs from 'fs';
import path from 'path';
import { readLookPack, type ILookPack } from '../../common/lookPack';

/**
 * THE LOOKS THAT COME WITH FLUIDEQ (Ivan, 2026-12-17: "I want this as a
 * default theme ... when the users install new app or even after they
 * update"). A look in the app's own resources is everybody's, signed in or
 * not, with Plus or without, offline from the first launch: nothing is
 * asked of the server for it. It is read by the same reader as a Store
 * pack, so it draws exactly as one would.
 *
 * Its file is not in the public source (a look's recipe never is): it is
 * put in `assets/looks/` of the checkout an installer is built from, which
 * the installer carries as it carries the rest of `assets` (git-ignored, as
 * `vendor/` is). A build without it simply has none, and wears the window's
 * own look.
 *
 * ONLY THE LOOKS THIS APP WAS BUILT TO BRING (Ivan, 2026-12-17: nobody gets
 * a paid theme free). The folder is on the member's own disk, so a Store
 * pack copied into it, a bought one shared by its owner, would otherwise be
 * worn by anybody, signed out. Each look that comes with the app is pinned
 * here by its file's name, its pack's id and the SHA-256 of its exact bytes
 * (which says nothing of the recipe); any other file, and a pinned name
 * with other bytes or another id, is refused.
 */

export interface IBundledLookPin {
  /** The file's name in the folder. */
  file: string;
  /** The pack's id it must say it is. */
  id: string;
  /** SHA-256 of the file's exact bytes, lowercase hex. */
  sha256: string;
}

/** The looks this FluidEQ brings. A new version of one is a new hash here. */
export const BUNDLED_LOOKS: readonly IBundledLookPin[] = [
  {
    file: 'blued-steel.look-pack.json',
    id: 'blued-steel',
    sha256: '1b2269b1431b12ffad437e51b723ee98931e5e757c02a0f051a8687cc75cd0bb',
  },
];

/** The folder, under the app's resources, a bundled look is kept in. */
export const BUNDLED_LOOKS_FOLDER = path.join('assets', 'looks');

/** The folders looked in, the installed app's first, then the checkout's in development. */
export const bundledLookFolders = (resourcesPath: string | undefined) => [
  ...(resourcesPath ? [path.join(resourcesPath, BUNDLED_LOOKS_FOLDER)] : []),
  path.join(__dirname, '..', '..', '..', BUNDLED_LOOKS_FOLDER),
];

/** Reads one file's bytes; rejects when it is not there. */
export type TReadBytes = (file: string) => Promise<Buffer>;

const readBytes: TReadBytes = (file) => fs.promises.readFile(file);

/** The pinned file from the first folder that has it, or none. */
const firstOf = async (
  folders: readonly string[],
  file: string,
  read: TReadBytes,
): Promise<Buffer | undefined> =>
  folders.reduce<Promise<Buffer | undefined>>(async (earlier, folder) => {
    const found = await earlier;
    if (found) {
      return found;
    }
    try {
      return await read(path.join(folder, file));
    } catch {
      return undefined;
    }
  }, Promise.resolve(undefined));

/**
 * Every pinned look found in `folders` (each from the first folder that has
 * it), read as a Store pack is. One whose bytes are not the pinned ones, or
 * that is not the pack it is pinned as, is left out and logged; one missing
 * is simply not brought by this build.
 */
export const readBundledLooks = async (
  folders: readonly string[],
  logger?: { warn(message: string): void },
  read: TReadBytes = readBytes,
  pins: readonly IBundledLookPin[] = BUNDLED_LOOKS,
): Promise<ILookPack[]> => {
  const packs = await Promise.all(
    pins.map(async (pin): Promise<ILookPack | undefined> => {
      const bytes = await firstOf(folders, pin.file, read);
      if (!bytes) {
        return undefined;
      }
      if (createHash('sha256').update(bytes).digest('hex') !== pin.sha256) {
        logger?.warn(`Bundled look ${pin.file} is not the one this app brings`);
        return undefined;
      }
      const outcome = readLookPack(bytes.toString('utf8'));
      if (!outcome.ok || outcome.pack.id !== pin.id) {
        logger?.warn(`Bundled look ${pin.file} was not read as ${pin.id}`);
        return undefined;
      }
      return outcome.pack;
    }),
  );
  return packs.filter((pack): pack is ILookPack => pack !== undefined);
};
