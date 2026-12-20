/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import path from 'path';

/**
 * Where FluidEQ kept the desktop backgrounds it played, monitor by monitor,
 * until they moved to FluidWallpapers. Nothing reads it for that any more; it
 * is only how a listener who had one playing is told once where they went.
 */
export const DESKTOP_BACKGROUNDS_FILE = 'desktop-backgrounds.json';

/**
 * The same file once its notice has been answered. Kept rather than deleted:
 * it is the listener's own record of what played on which monitor, and
 * renaming it is what makes the notice say itself once, across "Reset all
 * settings" and every launch after.
 */
export const DESKTOP_BACKGROUNDS_ANSWERED = 'desktop-backgrounds.moved.json';

export interface IMovedNotice {
  /** A desktop background was set on at least one monitor, and nobody has been told. */
  due(): boolean;
  /** Told: the record is put aside and the notice never comes back. */
  answered(): void;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const createMovedNotice = (
  userDataDir: string,
  logger: { warn(message: string): void },
): IMovedNotice => {
  const file = path.join(userDataDir, DESKTOP_BACKGROUNDS_FILE);
  // Answered this session: a rename refused (the file held open, a folder
  // gone read-only) still never asks twice before the next launch.
  let told = false;
  return {
    due: () => {
      if (told) {
        return false;
      }
      let text: string;
      try {
        text = fs.readFileSync(file, 'utf8');
      } catch {
        // No file: this listener never set a desktop background here.
        return false;
      }
      try {
        const saved: unknown = JSON.parse(text);
        // Only a monitor that was showing a scene; a file with every
        // monitor stopped left nothing on anybody's desktop to miss.
        return (
          isRecord(saved) &&
          Array.isArray(saved.screens) &&
          saved.screens.length > 0
        );
      } catch {
        // Unreadable: nothing in it can be said to have been playing.
        return false;
      }
    },
    answered: () => {
      told = true;
      try {
        // A rename on the same volume: the record is never half-written, and
        // `rename` moves a link rather than what it points at.
        fs.renameSync(
          file,
          path.join(userDataDir, DESKTOP_BACKGROUNDS_ANSWERED),
        );
      } catch (error) {
        logger.warn(
          `The desktop backgrounds' record could not be put aside: ${String(error)}`,
        );
      }
    },
  };
};
