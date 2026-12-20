/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The games a Mac has: `gameScan.ts`'s answer where there is no registry and
 * no Xbox app to ask.
 *
 * Steam and the Epic launcher keep the same files here as on Windows, in the
 * user's Library. Everything else — the App Store's, and any game dragged
 * into Applications — says that it is one in its own property list, which
 * the game watcher reads (`FluidEQ-Games --installed`, `native/mac-games`).
 *
 * A launcher's row is the game's folder and an application's is the
 * application, as `gamePathHolds` wants them: the watcher reports the
 * application that came to the front, which is one or is inside the other.
 */

import { execFile } from 'child_process';
import { existsSync, readdirSync, readFileSync } from 'fs';
import os from 'os';
import path from 'path';
import { promisify } from 'util';
import log from 'electron-log';
import {
  epicGame,
  mergeGamePrograms,
  steamGame,
  steamLibraries,
} from '../common/gameLibraries';
import { isMacApp } from '../common/gameProgramsMac';
import type { IGameProgram } from '../common/games';
import { findGameWatchExecutable } from './gameWatch';

const execFileAsync = promisify(execFile);

const support = (...parts: string[]): string =>
  path.join(os.homedir(), 'Library', 'Application Support', ...parts);

const filesIn = (directory: string, extension: string): string[] => {
  try {
    return readdirSync(directory)
      .filter((name) => name.toLowerCase().endsWith(extension))
      .map((name) => path.join(directory, name));
  } catch {
    // Not installed: the launcher has no games here.
    return [];
  }
};

const textOf = (file: string): string | undefined => {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return undefined;
  }
};

const steamGames = (): IGameProgram[] => {
  const client = support('Steam');
  const list = textOf(path.join(client, 'steamapps', 'libraryfolders.vdf'));
  const libraries = new Set([client, ...(list ? steamLibraries(list) : [])]);
  return [...libraries].flatMap((library) =>
    filesIn(path.join(library, 'steamapps'), '.acf').flatMap((manifest) => {
      const written = textOf(manifest);
      const game = written ? steamGame(written, library) : undefined;
      if (!game) {
        return [];
      }
      // The shared reader joins its folders as Windows does.
      const folder = game.path.replace(/\\/g, '/');
      return existsSync(folder) ? [{ ...game, path: folder }] : [];
    }),
  );
};

const epicGames = (): IGameProgram[] =>
  filesIn(
    support('Epic', 'EpicGamesLauncher', 'Data', 'Manifests'),
    '.item',
  ).flatMap((manifest) => {
    const written = textOf(manifest);
    const game = written ? epicGame(written) : undefined;
    return game && existsSync(game.path) ? [game] : [];
  });

/** `game <tab> name <tab> path` a line, as the watcher prints them. */
export const parseInstalledGames = (said: string): IGameProgram[] =>
  said.split('\n').flatMap((line): IGameProgram[] => {
    const [kind, name, ...rest] = line.split('\t');
    const file = rest.join('\t');
    return kind === 'game' && name && file
      ? [{ name, path: file, source: 'file' }]
      : [];
  });

const applications = async (): Promise<IGameProgram[]> => {
  const executable = findGameWatchExecutable();
  if (!executable) {
    return [];
  }
  try {
    const { stdout } = await execFileAsync(executable, ['--installed'], {
      maxBuffer: 4 * 1024 * 1024,
    });
    return parseInstalledGames(stdout);
  } catch (error) {
    log.info(
      'Game libraries: the Applications folder could not be read',
      error,
    );
    return [];
  }
};

export const scanMacGames = async (): Promise<IGameProgram[]> =>
  mergeGamePrograms([
    ...steamGames(),
    ...epicGames(),
    ...(await applications()),
  ]);

/** The application whose icon is a game's: itself, or the one in its folder. */
export const macGameIconSource = (entry: string): string | undefined =>
  isMacApp(entry) ? entry : filesIn(entry, '.app')[0];
