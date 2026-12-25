/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Whether Equalizer APO is there is asked only where it can be. Away from
 * Windows the registry's answer is yes, so that nothing waits for an install,
 * and a Mac's report repeated it as a fact (issue 111).
 */

import fs from 'fs';
import os from 'os';
import path from 'path';

const mockUserData = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-report-'));

jest.mock('electron', () => ({
  app: { getPath: () => mockUserData },
}));
jest.mock('electron-log', () => ({
  __esModule: true,
  default: { warn: jest.fn() },
}));
jest.mock('../../../main/appVersion', () => ({ appVersion: () => '3.0.0' }));
jest.mock('../../../main/registry', () => ({
  getFluidEngineConfigDir: () => path.join(mockUserData, 'engine', 'config'),
  isEngineInstalled: () => Promise.resolve(true),
  isEqualizerAPOInstalled: () => Promise.resolve(true),
}));
jest.mock('../../../main/audioDevices', () => ({
  discoverAudioDevices: () => Promise.resolve([]),
}));
jest.mock('../../../main/engineStatus', () => ({
  readFluidEngineStatus: () => Promise.resolve(undefined),
}));
jest.mock('../../../main/engineHealth', () => ({
  readEngineHealth: () => Promise.resolve(undefined),
}));

// eslint-disable-next-line import/first -- the mocks above are installed first
import gatherBugReportFacts from '../../../main/bugReportFacts';

const realPlatform = Object.getOwnPropertyDescriptor(process, 'platform');

const runAs = (platform: NodeJS.Platform) =>
  Object.defineProperty(process, 'platform', { value: platform });

afterEach(() => {
  if (realPlatform) {
    Object.defineProperty(process, 'platform', realPlatform);
  }
});

afterAll(() => {
  fs.rmSync(mockUserData, { recursive: true, force: true });
});

it('says nothing of Equalizer APO on a Mac', async () => {
  runAs('darwin');
  const facts = await gatherBugReportFacts('fluid', mockUserData);
  expect(facts.isEqualizerApoInstalled).toBeNull();
  expect(facts.fluidEngineInstalled).toBe(true);
});

it('gives the registry’s answer on Windows', async () => {
  runAs('win32');
  const facts = await gatherBugReportFacts('fluid', mockUserData);
  expect(facts.isEqualizerApoInstalled).toBe(true);
});
