/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import path from 'path';

/**
 * A scene plays its latest version only (Ivan, 2026-11-28: "only last
 * version can be loaded"). FluidEQ 2.4 and 2.5 kept every version a scene
 * replaced beside its file, in `<scene file>.versions/<version>`, and could
 * play one of them again through a pin per look in `version-pins.json`; both
 * are gone, and what an earlier FluidEQ left of them is taken away here so
 * it stops taking room on the member's disk.
 *
 * Never a recursive delete: only the plain files such a folder holds are
 * removed, then the folder if it is empty. A link found anywhere on the way
 * is left alone, so nothing outside the folder can be reached through one.
 */

/** The file an earlier FluidEQ kept each look's played version in. */
export const VERSION_PINS_FILE = 'version-pins.json';

const readEntries = (directory: string): fs.Dirent[] => {
  try {
    return fs.readdirSync(directory, { withFileTypes: true });
  } catch {
    return [];
  }
};

/** Empties one `.versions` folder of its files and removes it if that left it empty. */
const forgetFolder = (folder: string) => {
  readEntries(folder)
    .filter((entry) => entry.isFile())
    .forEach((entry) =>
      fs.rmSync(path.join(folder, entry.name), { force: true }),
    );
  try {
    fs.rmdirSync(folder);
  } catch {
    // Not there, or something other than an older copy is in it: left.
  }
};

/** Takes away the older versions an earlier FluidEQ kept beside a scene file. */
export const forgetKeptVersions = (sceneFile: string) => {
  const folder = `${sceneFile}.versions`;
  try {
    if (!fs.lstatSync(folder).isDirectory()) {
      return;
    }
  } catch {
    return;
  }
  forgetFolder(folder);
};

/** Takes away every `*.versions` folder directly in `directory`. */
export const forgetKeptVersionsIn = (directory: string) =>
  readEntries(directory)
    .filter((entry) => entry.isDirectory() && entry.name.endsWith('.versions'))
    .forEach((entry) => forgetFolder(path.join(directory, entry.name)));
