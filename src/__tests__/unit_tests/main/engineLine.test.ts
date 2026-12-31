/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Who holds the engine's line for this FluidEQ: the sound core where it
 * runs, main where it does not, decided at the launch and not again. The
 * core is stood in for as the link main is handed; main's own pipe as the
 * function that serves it.
 */

import { ENGINE_OWNER_PIPE } from '../../../main/engineOwnerPipe';
import { quitRecipe } from '../../../main/engineQuitReset';
import type { ISoundCoreLink } from '../../../main/soundCore/coreProcess';
import type { IQuitRecipe } from '../../../main/soundCore/coreWire';
import { holdEngineLine } from '../../../main/soundCore/engineLine';

const FOLDER = 'C:\\ProgramData\\FluidEQ\\engine\\config';

const aCore = (holdsEngineLine: boolean) => {
  const recipes: (IQuitRecipe | undefined)[] = [];
  const taken: (() => void)[] = [];
  const lost: (() => void)[] = [];
  const link: ISoundCoreLink = {
    pid: 9,
    holdsEngineLine,
    setRecipe: (recipe) => recipes.push(recipe),
    onEngineLineTaken: (listener) => taken.push(listener),
    holdsKeys: true,
    holdKey: async () => false,
    onKeyPressed: () => undefined,
    onLost: (listener) => lost.push(listener),
  };
  return { link, recipes, taken, lost };
};

/** Everything `holdEngineLine` is handed, and what each part was asked. */
const aLaunch = (core: ISoundCoreLink | undefined, configPath = '') => {
  const serveHere = jest.fn(async () => ({ close: async () => undefined }));
  const announce = jest.fn();
  const writeSoundAgain = jest.fn();
  const startCore = jest.fn(async () => core);
  let quitting = false;
  return {
    serveHere,
    announce,
    writeSoundAgain,
    startCore,
    quit: () => {
      quitting = true;
    },
    deps: {
      userDataDir: 'C:\\Users\\Ana\\AppData\\Roaming\\fluideq-app',
      configPath: () => configPath,
      writeSoundAgain,
      isQuitting: () => quitting,
      startCore,
      serveHere,
      announce,
    },
  };
};

describe('holding the engine line at the launch', () => {
  it('leaves it to the sound core, tells the engine, and serves nothing here', async () => {
    const core = aCore(true);
    const launch = aLaunch(core.link, FOLDER);

    await holdEngineLine(launch.deps);

    expect(launch.startCore).toHaveBeenCalledWith({
      userDataDir: launch.deps.userDataDir,
      ownerPipe: ENGINE_OWNER_PIPE,
    });
    expect(launch.announce).toHaveBeenCalledTimes(1);
    expect(launch.serveHere).not.toHaveBeenCalled();
    // Nothing was emptied: there is nothing to write again.
    expect(launch.writeSoundAgain).not.toHaveBeenCalled();
  });

  it('hands the core what a quit undoes, at once and at every change of folder', async () => {
    const core = aCore(true);
    const launch = aLaunch(core.link, FOLDER);

    const line = await holdEngineLine(launch.deps);
    line.setConfigPath('D:\\other\\config');
    line.setConfigPath('');

    expect(core.recipes).toEqual([
      quitRecipe(FOLDER),
      quitRecipe('D:\\other\\config'),
      // No folder: a quit has nothing to undo.
      undefined,
    ]);
  });

  it('hands over no recipe before this run has an engine folder', async () => {
    const core = aCore(true);
    const launch = aLaunch(core.link, '');

    await holdEngineLine(launch.deps);

    expect(core.recipes).toEqual([undefined]);
  });

  it('holds it here, as before, where the core cannot run', async () => {
    const launch = aLaunch(undefined, FOLDER);

    const line = await holdEngineLine(launch.deps);
    // Nobody to tell: a change of folder is nothing.
    line.setConfigPath('D:\\other\\config');

    expect(launch.serveHere).toHaveBeenCalledTimes(1);
    // Main's own pipe writes the sound again itself when it takes over.
    expect(launch.serveHere).toHaveBeenCalledWith(
      undefined,
      undefined,
      launch.writeSoundAgain,
    );
    expect(launch.announce).not.toHaveBeenCalled();
  });
});

describe('another FluidEQ holding the engine first', () => {
  it('does not tell the engine until the core has the line, and then writes the sound again', async () => {
    const core = aCore(false);
    const launch = aLaunch(core.link, FOLDER);

    await holdEngineLine(launch.deps);
    expect(launch.announce).not.toHaveBeenCalled();
    expect(launch.writeSoundAgain).not.toHaveBeenCalled();

    core.taken.forEach((listener) => listener());

    expect(launch.announce).toHaveBeenCalledTimes(1);
    expect(launch.writeSoundAgain).toHaveBeenCalledTimes(1);
    expect(launch.serveHere).not.toHaveBeenCalled();
  });
});

describe('the sound core lost while FluidEQ runs', () => {
  it('holds the line here from then on and writes the sound again', async () => {
    const core = aCore(true);
    const launch = aLaunch(core.link, FOLDER);
    const written = new Promise<void>((resolve) => {
      launch.writeSoundAgain.mockImplementation(resolve);
    });
    const line = await holdEngineLine(launch.deps);

    core.lost.forEach((listener) => listener());
    await written;

    expect(launch.serveHere).toHaveBeenCalledTimes(1);
    expect(launch.writeSoundAgain).toHaveBeenCalledTimes(1);
    // And the core that is gone is told nothing more.
    line.setConfigPath('D:\\other\\config');
    expect(core.recipes).toEqual([quitRecipe(FOLDER)]);
  });

  it('is FluidEQ quitting when FluidEQ is quitting: nothing is taken up', async () => {
    const core = aCore(true);
    const launch = aLaunch(core.link, FOLDER);
    await holdEngineLine(launch.deps);

    launch.quit();
    core.lost.forEach((listener) => listener());

    expect(launch.serveHere).not.toHaveBeenCalled();
    expect(launch.writeSoundAgain).not.toHaveBeenCalled();
  });
});
