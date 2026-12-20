/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import path from 'path';
import { PREVIEW_FILE } from '../../common/memberScenes';

/**
 * What the Studio's project list knows of a project before it is opened:
 * when somebody last worked on it, so the list can lead with what is being
 * worked on, and whether it has a picture to be recognised by (Ivan,
 * 2026-12-10: "show recents on top ... so they are easy to find", "add
 * thumbnail so it is easy to recognise projects in that list").
 */
export interface IProjectGlance {
  /** When one of the scene's own files was last written, in milliseconds. */
  workedAt?: number;
  /** When its picture was drawn, which is also the picture's own name. */
  pictureAt?: number;
}

const writtenAt = async (file: string) =>
  Math.round((await fs.promises.lstat(file)).mtimeMs);

/**
 * Read from the folder itself, so work done anywhere counts: by the chat, by
 * the member's own editor, by a script.
 *
 * NEVER FROM WHEN IT WAS OPENED. Looking is not working, and the arrows
 * beside the list walk it in this order: if opening a project moved it to
 * the top, pressing Next twice would bounce between the same two. The
 * picture is left out of `workedAt` for that reason: FluidEQ draws it again
 * each time the project is opened.
 */
export const readProjectGlance = async (
  folder: string,
): Promise<IProjectGlance> => {
  try {
    const entries = await fs.promises.readdir(folder, { withFileTypes: true });
    const files = entries.filter(
      (entry) => entry.isFile() && !entry.name.startsWith('.'),
    );
    const times = await Promise.all(
      files.map(async ({ name }) => ({
        name,
        at: await writtenAt(path.join(folder, name)),
      })),
    );
    const picture = times.find(({ name }) => name === PREVIEW_FILE);
    const worked = times.filter(({ name }) => name !== PREVIEW_FILE);
    return {
      ...(worked.length > 0
        ? { workedAt: Math.max(...worked.map(({ at }) => at)) }
        : {}),
      ...(picture ? { pictureAt: picture.at } : {}),
    };
  } catch {
    // The folder is gone, or a file left it mid-read: it has no place among
    // the recent ones, and the next look finds what is there.
    return {};
  }
};
