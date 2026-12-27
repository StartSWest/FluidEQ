/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import log from 'electron-log';
import {
  announceEngineOwner,
  ENGINE_OWNER_PIPE,
  startEngineOwnerPipe,
} from '../engineOwnerPipe';
import { quitRecipe } from '../engineQuitReset';
import type { ISoundCoreLink } from './coreProcess';
import { startSoundCore } from './startSoundCore';

/**
 * Who holds the engine's line for this FluidEQ, decided once, at the
 * launch: the sound core where it runs, this process where it does not.
 *
 * Never one and then the other as a window comes and goes. The one change of
 * hands there can be is the core being lost while FluidEQ runs, which is a
 * fault and is treated as one: this process holds the line from then on and
 * writes the sound again, since a core that lost its line to main cannot
 * tell that from main ending and takes the sound off on its way out.
 */

export interface IEngineLineDeps {
  userDataDir: string;
  /** The engine's folder as the session knows it now; empty for none yet. */
  configPath: () => string;
  /**
   * Whoever held the line before this FluidEQ, or the core that was lost,
   * emptied the engine's folder as it left: everything is written again.
   */
  writeSoundAgain: () => void;
  isQuitting: () => boolean;
  startCore?: typeof startSoundCore;
  serveHere?: typeof startEngineOwnerPipe;
  announce?: typeof announceEngineOwner;
}

export interface IEngineLine {
  /** The engine's folder changed: what a quit would have to undo. */
  setConfigPath: (configPath: string) => void;
  /**
   * The sound core as it was started, for what else it does for FluidEQ
   * (its keys); undefined where it does not run. One that is lost says so
   * itself (`onLost`).
   */
  core: ISoundCoreLink | undefined;
}

const recipeFor = (configPath: string) =>
  configPath ? quitRecipe(configPath) : undefined;

/**
 * Awaited before the window, and so before anything writes an engine
 * configuration: an engine that wakes on that write finds the line already
 * held. Never rejects.
 */
export const holdEngineLine = async ({
  userDataDir,
  configPath,
  writeSoundAgain,
  isQuitting,
  startCore = startSoundCore,
  serveHere = startEngineOwnerPipe,
  announce = announceEngineOwner,
}: IEngineLineDeps): Promise<IEngineLine> => {
  const started = await startCore({
    userDataDir,
    ownerPipe: ENGINE_OWNER_PIPE,
  });
  let core = started;
  if (!core) {
    await serveHere(undefined, undefined, writeSoundAgain);
    return { setConfigPath: () => undefined, core: undefined };
  }
  // Only once this run has an engine folder, as main's own quit does
  // (`resetActiveEngineForQuit`).
  core.setRecipe(recipeFor(configPath()));
  if (core.holdsEngineLine) {
    announce();
  }
  // Another FluidEQ held it (somebody signed in beside this person) and has
  // ended: the engine is told to look for the line, and hears this sound.
  core.onEngineLineTaken(() => {
    announce();
    writeSoundAgain();
  });
  core.onLost(() => {
    core = undefined;
    if (isQuitting()) {
      return;
    }
    log.warn(
      'The sound core ended while FluidEQ runs; this process holds the engine line from here.',
    );
    serveHere(undefined, undefined, writeSoundAgain)
      .then(() => writeSoundAgain())
      .catch(() => undefined);
  });
  return {
    setConfigPath: (next) => core?.setRecipe(recipeFor(next)),
    core: started,
  };
};
