/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import path from 'path';
import { ipcMain } from 'electron';
import log from 'electron-log';
import {
  LIBRARY_LEFT_AT_CHANNEL,
  parseLibraryLeftAt,
  type ILibraryLeftAt,
} from '../common/libraryPlaysOn';
import writeFileAtomically from './atomicWrite';

/**
 * Where the Library stood as FluidEQ was closed with its window's page let go
 * (`libraryPlaysOn.ts`). The page keeps its queue in its own storage, and
 * main carried it on from there: closed from the tray three songs later,
 * FluidEQ opened again on the song it was minimised in. Kept in a file for
 * the next page to read, once, and move its queue by.
 */
const FILE = 'library-left.json';

const registerLibraryLeft = (
  userDataDir: string,
  leftAt: () => ILibraryLeftAt | undefined,
): (() => void) => {
  const file = path.join(userDataDir, FILE);
  ipcMain.handle(LIBRARY_LEFT_AT_CHANNEL, (): ILibraryLeftAt | undefined => {
    try {
      if (!fs.existsSync(file)) {
        return undefined;
      }
      const kept: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
      fs.unlinkSync(file);
      return parseLibraryLeftAt(kept);
    } catch (error) {
      log.warn('Where the Library was left could not be read', error);
      return undefined;
    }
  });
  /** As FluidEQ closes. Nothing to keep while a page keeps its own. */
  return () => {
    const at = leftAt();
    if (at) {
      writeFileAtomically(file, JSON.stringify(at));
    }
  };
};

export default registerLibraryLeft;
