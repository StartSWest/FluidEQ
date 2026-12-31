/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import path from 'path';

/**
 * Takes away a file, or a folder and all it holds, one thing at a time.
 * Nothing there is nothing to do.
 *
 * For the Studio's chats, which live in the member's own folder and not in
 * the app's data, instead of `fs.rmSync(..., { recursive: true })`:
 *
 * - **A link goes as a link.** What it points at is never touched: a
 *   recursive delete that followed links once emptied this project's own
 *   checkout.
 * - **A read-only folder goes too.** A folder can carry that mark with nobody
 *   having set it: OneDrive puts it on the ones it keeps. The Node inside
 *   Electron 43.9.2 (24.23) refuses one: `rmSync` holds main for a tenth of a
 *   second and throws EPERM, with the folder still there. Plain Node 24.18,
 *   which runs the tests, takes it, so no test saw it. `unlinkSync` and
 *   `rmdirSync` take it in both.
 */
const removeWithoutFollowing = (target: string): void => {
  let stats: fs.Stats;
  try {
    stats = fs.lstatSync(target);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return;
    }
    throw error;
  }
  if (stats.isSymbolicLink()) {
    try {
      fs.unlinkSync(target);
    } catch {
      // A directory link Windows will only remove as a directory.
      fs.rmdirSync(target);
    }
    return;
  }
  if (!stats.isDirectory()) {
    fs.unlinkSync(target);
    return;
  }
  fs.readdirSync(target).forEach((name) =>
    removeWithoutFollowing(path.join(target, name)),
  );
  fs.rmdirSync(target);
};

export default removeWithoutFollowing;
