/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A copy run beside the FluidEQ in use is a development thing, asked for by
 * name. Anything else is the one copy, with the engine in its hands.
 */

import path from 'path';
import onWindows from '../../utils/onWindows';

// Joined once, and handed to the app as it is: written out a second time
// with Windows' separators, the two were one folder on Windows alone.
const mockUserData = path.join('X:', 'data', 'FluidEQ-beside');

jest.mock('electron', () => ({
  app: {
    getPath: (name: string) =>
      name === 'exe' ? 'X:\\app\\electron.exe' : mockUserData,
  },
}));

// Where Windows' engine keeps its statuses: a Mac's are in its own data
// folder, and "the engine's folder apart from the copy's" means nothing there.
onWindows();

const asked = {
  nodeEnv: process.env.NODE_ENV,
  flag: process.env.FLUIDEQ_BESIDE,
  engine: process.env.FLUIDEQ_BESIDE_ENGINE,
};

const run = (nodeEnv: string, flag: string | undefined, engine?: string) => {
  process.env.NODE_ENV = nodeEnv;
  if (engine === undefined) {
    delete process.env.FLUIDEQ_BESIDE_ENGINE;
  } else {
    process.env.FLUIDEQ_BESIDE_ENGINE = engine;
  }
  if (flag === undefined) {
    delete process.env.FLUIDEQ_BESIDE;
  } else {
    process.env.FLUIDEQ_BESIDE = flag;
  }
};

afterEach(() => {
  run(asked.nodeEnv ?? 'test', asked.flag, asked.engine);
});

describe('a copy beside the one in use', () => {
  it('is only ever a development copy that was asked for', async () => {
    const { besideCopyAsked } = await import('main/besideCopy');
    expect(besideCopyAsked('development', '1')).toBe(true);
    expect(besideCopyAsked('production', '1')).toBe(false);
    expect(besideCopyAsked('development', undefined)).toBe(false);
    expect(besideCopyAsked('development', 'true')).toBe(false);
  });

  it('keeps the engine’s configuration inside its own data folder', async () => {
    const { getFluidEngineConfigDir, getFluidEngineRoot } =
      await import('main/registry');
    run('development', '1');
    expect(getFluidEngineConfigDir()).toBe(
      path.join(mockUserData, 'beside-engine', 'config'),
    );
    // The statuses are still read where the engine writes them.
    expect(getFluidEngineRoot()).toMatch(/FluidEQ[\\/]engine$/);
    expect(getFluidEngineRoot()).not.toContain('beside');
    // The control: the one copy writes where the engine reads.
    run('development', undefined);
    expect(getFluidEngineConfigDir()).toBe(
      path.join(getFluidEngineRoot(), 'config'),
    );
  });

  it('runs no setup helper command', async () => {
    const { runEngineSetup } = await import('main/engineSetup');
    const { BESIDE_SETUP_REFUSAL } = await import('main/besideCopy');
    run('development', '1');
    // A path that exists would be started; the refusal comes before it.
    const result = await runEngineSetup('restart-audio', [], process.execPath);
    expect(result).toEqual({
      ok: false,
      declined: false,
      error: BESIDE_SETUP_REFUSAL,
      endpoints: [],
    });
  });

  // Refused there too, it offered an engine of its own and answered the press
  // with "The engine couldn't be updated" (Ivan, 2026-12-24).
  it('has the engine for its own when it is the one FluidEQ open', async () => {
    const { getFluidEngineConfigDir, getFluidEngineRoot } =
      await import('main/registry');
    const { runEngineSetup } = await import('main/engineSetup');
    const { BESIDE_SETUP_REFUSAL } = await import('main/besideCopy');
    run('development', '1', '1');
    expect(getFluidEngineConfigDir()).toBe(
      path.join(getFluidEngineRoot(), 'config'),
    );
    // Nothing stands at this path: the helper is asked for and not found,
    // which is as far as a test may go.
    const result = await runEngineSetup(
      'restart-audio',
      [],
      path.join(mockUserData, 'no-helper-here.exe'),
    );
    expect(result.ok).toBe(false);
    expect(result.error).not.toBe(BESIDE_SETUP_REFUSAL);
  });
});
