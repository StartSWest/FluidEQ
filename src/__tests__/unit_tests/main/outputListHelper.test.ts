/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Which helper the output list's script is given (`src/main/audioDevices.ts`).
 *
 * One compiled on the user's PC is signed by nobody: Smart App Control refused
 * it at every read of the outputs and told people that part of FluidEQ had
 * been blocked. An installed copy has to use the one it came with, always.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';

import {
  OUTPUT_LIST_FOLDER as BUILT_INTO,
  OUTPUT_LIST_HELPER as BUILT_AS,
} from '../../../../.erb/scripts/release-files';

let mockUserData = '';
jest.mock('electron', () => ({ app: { getPath: () => mockUserData } }));
jest.mock('electron-log', () => ({
  __esModule: true,
  default: { error: jest.fn(), info: jest.fn(), warn: jest.fn() },
}));

const resourcesBefore = process.resourcesPath;
const setResources = (at: string | undefined) =>
  Object.defineProperty(process, 'resourcesPath', {
    value: at,
    configurable: true,
    writable: true,
  });

let root: string;
let helpers: string;
beforeEach(() => {
  jest.resetModules();
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-output-helper-'));
  mockUserData = path.join(root, 'userData');
  helpers = path.join(mockUserData, 'helpers');
  fs.mkdirSync(helpers, { recursive: true });
  fs.writeFileSync(path.join(helpers, 'audio-devices-0123.dll'), 'old');
  fs.writeFileSync(path.join(helpers, 'something-else.dll'), 'not ours');
  setResources(path.join(root, 'resources'));
});
afterEach(() => {
  setResources(resourcesBefore);
  fs.rmSync(root, { recursive: true, force: true });
});

const load = () => import('../../../main/audioDevices');

describe('the output list’s helper', () => {
  it('is the installation’s own where there is one', async () => {
    const { helperArguments, OUTPUT_LIST_FOLDER, OUTPUT_LIST_HELPER } =
      await load();
    expect(OUTPUT_LIST_HELPER).toBe(BUILT_AS);
    expect(OUTPUT_LIST_FOLDER).toBe(BUILT_INTO);
    const shipped = path.join(root, 'resources', BUILT_INTO, BUILT_AS);
    fs.mkdirSync(path.dirname(shipped), { recursive: true });
    fs.writeFileSync(shipped, 'signed');

    const given = await helperArguments();
    expect(given).toEqual(['-ShippedAssemblyPath', shipped]);
    expect(await helperArguments()).toEqual(given);
    // What earlier versions compiled there goes, and nothing else does.
    expect(fs.readdirSync(helpers)).toEqual(['something-else.dll']);
  });

  it('is its own compile only where there is none', async () => {
    const { helperArguments } = await load();
    const [flag, at] = await helperArguments();
    expect(flag).toBe('-AssemblyPath');
    expect(path.dirname(at)).toBe(helpers);
    expect(path.basename(at)).toMatch(/^audio-devices-[0-9a-f]{16}\.dll$/);
  });
});

describe('the script', () => {
  const script = fs.readFileSync('assets/windows-audio-devices.ps1', 'utf8');

  it('never removes the installation’s helper', () => {
    const block = /if \(\$ShippedAssemblyPath\) \{[\s\S]*?\n\}/.exec(script);
    expect(block?.[0]).toContain('Add-Type -LiteralPath $ShippedAssemblyPath');
    expect(block?.[0]).not.toContain('Remove-Item');
  });

  it('compiles one on the PC only when none is loaded', () => {
    expect(script).toContain(
      "if ($AssemblyPath -and -not ('AquaAudioDevices' -as [type])) {",
    );
  });
});
