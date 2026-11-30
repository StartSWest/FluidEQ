/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  FilterTypeEnum,
  getDefaultState,
  IAudioDevice,
  IDeviceProfileSettings,
  IFiltersMap,
  ISmartEqSettings,
} from '../../../common/constants';
import { clampDspSettings } from '../../../common/dsp/chain';
import { flushPendingWrites } from '../../../main/asyncWriter';
import { savePreset } from '../../../main/flush';
import type { IMainSession } from '../../../main/mainSession';
import { createUpdatePath } from '../../../main/updatePath';
import { registerLayersIpc } from '../../../main/ipc/layers';
import { registerSmartEqStepIpc } from '../../../main/ipc/smartEqStep';

/**
 * Ivan, 2026-11-27: "make smart EQ light, it blocks the app". Each step of
 * Smart correction coming in while a song is measured (up to two a second)
 * went through the same path as an edit: the output's profile and the state
 * file rewritten, the output rendered from the profile just written. A step
 * is now heard and nothing else (`handleLiveUpdate`): only the engine files
 * it changes are written, and the curve that lands saves the profile and
 * the state once. The control: the landing, like any edit, still saves at
 * once.
 */

const handlers = new Map<string, (event: unknown, arg: unknown) => unknown>();
jest.mock('electron', () => ({ app: { getPath: () => '' } }));
jest.mock('../../../main/registry', () => ({
  isEngineInstalled: async () => true,
  getConfigPath: async () => 'unused',
}));
jest.mock('../../../main/ipc/windowMessages', () => ({
  __esModule: true,
  default: (channel: string, fn: (event: unknown, arg: unknown) => unknown) =>
    handlers.set(channel, fn),
}));

const OUTPUTS = 3;

const bands: IFiltersMap = {
  low: {
    id: 'low',
    frequency: 80,
    gain: 2,
    quality: 1,
    type: FilterTypeEnum.PK,
  },
  high: {
    id: 'high',
    frequency: 6000,
    gain: -1,
    quality: 1,
    type: FilterTypeEnum.PK,
  },
};

/** A Smart layer half a decibel further along at each step. */
const layerAt = (step: number): ISmartEqSettings => ({
  status: 'ready',
  filters: {
    'smart-250': {
      id: 'smart-250',
      frequency: 250,
      gain: -0.5 * step,
      quality: 1.4,
      type: FilterTypeEnum.PK,
    },
    'smart-3000': {
      id: 'smart-3000',
      frequency: 3000,
      gain: 0.5 * step,
      quality: 1.4,
      type: FilterTypeEnum.PK,
    },
  },
});

let root: string;
let configDir: string;
let userData: string;

/** Every file under the test's folder, by its path there, with its text. */
const snapshot = () => {
  const files = new Map<string, string>();
  const walk = (dir: string) =>
    fs.readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else {
        files.set(path.relative(root, full), fs.readFileSync(full, 'utf8'));
      }
    });
  walk(root);
  return files;
};

/** The paths whose text differs between two snapshots, or that appeared. */
const changedBetween = (
  before: Map<string, string>,
  after: Map<string, string>,
) =>
  [...after]
    .filter(([name, text]) => before.get(name) !== text)
    .map(([name]) => name)
    .sort();

const setUp = async () => {
  handlers.clear();
  const presetDir = (deviceId: string) => {
    const dir = path.join(root, 'presets', deviceId);
    fs.mkdirSync(dir, { recursive: true });
    return dir;
  };
  const devices: IAudioDevice[] = [];
  const settings: IDeviceProfileSettings = { version: 1, assignments: {} };
  const rack = clampDspSettings({ enabled: true });
  for (let index = 0; index < OUTPUTS; index += 1) {
    const id = `output-${index}`;
    const guid = `{0.0.0.00000000}.{${String(index).padStart(8, '0')}-1111-2222-3333-444455556666}`;
    devices.push({
      id,
      name: `Output ${index}`,
      guid,
      isDefault: index === 0,
      isActive: true,
    });
    settings.assignments[id] = {
      deviceId: id,
      deviceName: `Output ${index}`,
      deviceGuid: guid,
      presetName: `Profile ${index}`,
    };
    // eslint-disable-next-line no-await-in-loop
    await savePreset(
      `Profile ${index}`,
      { preAmp: 0, filters: bands, dsp: rack },
      presetDir(id),
    );
  }
  const state = { ...getDefaultState(), filters: bands, dsp: rack };
  const session = {
    audioEngine: 'fluid',
    configPath: configDir,
    activeAudioDeviceId: 'output-0',
    activeAudioDevice: devices[0],
    audioDevices: devices,
    engineSwitching: false,
    hasActiveSessionOverride: false,
    installedEngineVersion: async () => '1.33.0',
    systemRackEnabled: () => true,
  } as unknown as IMainSession;
  const update = createUpdatePath({
    state,
    session,
    deviceProfileSettings: settings,
    userDataDir: userData,
    diskSync: {
      configInclude: { ensure: async () => undefined, forget: () => undefined },
      startApoConfigWatcher: () => undefined,
      whileAppWrites: async (work) => work(),
      stop: () => undefined,
    },
    presetDirForDevice: presetDir,
    getCurrentPreset: () => ({
      preAmp: state.preAmp,
      filters: state.filters,
      dsp: state.dsp,
      smartEq: state.smartEq,
    }),
    sessionHeadroom: () => ({ reserveDb: 0 }) as never,
    attachPresetToActiveDevice: () => false,
  });
  const deps = {
    state,
    handleError: () => undefined,
    applyingLayer: () => undefined,
  };
  registerLayersIpc({ ...deps, handleUpdate: update.handleUpdate });
  registerSmartEqStepIpc({
    ...deps,
    handleLiveUpdate: update.handleLiveUpdate,
  });
  const send = async (channel: string, layer: ISmartEqSettings) => {
    const handler = handlers.get(channel);
    if (!handler) {
      throw new Error(`nothing listens on ${channel}`);
    }
    const replies: unknown[] = [];
    await handler({ reply: (...args: unknown[]) => replies.push(args) }, [
      layer,
    ]);
    await flushPendingWrites();
    return replies;
  };
  // Everything on disk once, as a launch leaves it.
  await send('setSmartEq', layerAt(0));
  return { send, session };
};

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'smart-steps-'));
  configDir = path.join(root, 'config');
  userData = path.join(root, 'user');
  fs.mkdirSync(configDir);
  fs.mkdirSync(userData);
});

afterEach(async () => {
  await flushPendingWrites();
  fs.rmSync(root, { recursive: true, force: true });
});

const PROFILE = path.join('presets', 'output-0', 'Profile 0');
const STATE = path.join('user', 'state.txt');

const isSmartFile = (name: string) => /-smart\.txt$/.test(name);

describe('a run of Smart steps', () => {
  it('is heard step by step, and saves the profile and the state once it lands', async () => {
    const { send } = await setUp();
    const steps: string[][] = [];
    let smartTexts: string[] = [];
    const start = snapshot();
    for (let step = 1; step <= 5; step += 1) {
      const before = snapshot();
      // eslint-disable-next-line no-await-in-loop
      const replies = await send('playSmartEqStep', layerAt(step));
      expect(replies).toEqual([['playSmartEqStep', { result: undefined }]]);
      const after = snapshot();
      const changed = changedBetween(before, after);
      steps.push(changed);
      smartTexts = [
        ...smartTexts,
        ...changed.filter(isSmartFile).map((name) => after.get(name) ?? ''),
      ];
    }

    // Each step is heard: the active output's Smart file carries it, a new
    // text at every step, and its 3 kHz band at the step's gain.
    expect(new Set(smartTexts).size).toBe(5);
    expect(smartTexts[4]).toMatch(/Fc 3000 Hz Gain 2\.5 dB/);

    // ...and nothing else is written: no profile, no state file, no rack,
    // no other output's file. Each step writes the active output's own two
    // files, its Smart layer and its device file (whose preamp follows the
    // chain); the first one also the root, which from then on names the
    // output's live session in place of its profile.
    const ROOT = path.join('config', 'fluideq.txt');
    const ownFiles = (changed: string[]) =>
      changed.filter((name) => /fluideq-(device-)?[0-9a-f]{12}/.test(name));
    steps.forEach((changed, index) => {
      expect(changed).not.toContain(PROFILE);
      expect(changed).not.toContain(STATE);
      expect(changed.filter(isSmartFile)).toHaveLength(1);
      const others = changed.filter(
        (name) => !ownFiles(changed).includes(name),
      );
      expect(others).toEqual(index === 0 ? [ROOT] : []);
    });
    const outputsWritten = new Set(
      ownFiles(steps.flat()).map((name) => name.match(/[0-9a-f]{12}/)?.[0]),
    );
    expect(outputsWritten.size).toBe(1);
    expect(new Set(steps.slice(1).map((changed) => changed.length))).toEqual(
      new Set([2]),
    );
    // The profile and state still hold the curve that last landed.
    const midway = snapshot();
    expect(midway.get(PROFILE)).toBe(start.get(PROFILE));
    expect(midway.get(STATE)).toBe(start.get(STATE));

    // The curve lands: the profile and the state are written, once, with it.
    const landed = layerAt(5);
    await send('setSmartEq', landed);
    const end = snapshot();
    expect(changedBetween(midway, end)).toEqual(
      expect.arrayContaining([PROFILE, STATE]),
    );
    expect(JSON.parse(end.get(PROFILE) ?? '{}').smartEq.filters).toEqual(
      landed.filters,
    );
    // The landing heard is the last step heard: the same filters in the
    // Smart file (only its heading names the profile again).
    const filtersOf = (text: string | undefined) =>
      (text ?? '').split(/\r?\n/).filter((line) => line.startsWith('Filter'));
    const smartFile = [...end.keys()].find(isSmartFile);
    expect(smartFile).toBeDefined();
    expect(filtersOf(end.get(smartFile ?? ''))).toEqual(
      filtersOf(midway.get(smartFile ?? '')),
    );
    expect(filtersOf(end.get(smartFile ?? ''))).toHaveLength(2);
  });

  it('control: the same layer sent as an edit saves the profile and the state at once', async () => {
    const { send, session } = await setUp();
    const before = snapshot();
    await send('setSmartEq', layerAt(1));
    const changed = changedBetween(before, snapshot());
    expect(changed).toEqual(expect.arrayContaining([PROFILE, STATE]));
    expect(changed.some(isSmartFile)).toBe(true);
    // Played from the profile it saved, not held apart from it.
    expect(session.hasActiveSessionOverride).toBe(false);
  });

  it('plays from the live state while steps come, and from the profile once one lands', async () => {
    const { send, session } = await setUp();
    await send('playSmartEqStep', layerAt(1));
    expect(session.hasActiveSessionOverride).toBe(true);
    expect(
      session.outputStateOverrides?.get('output-0')?.smartEq?.filters,
    ).toEqual(layerAt(1).filters);
    await send('setSmartEq', layerAt(1));
    expect(session.hasActiveSessionOverride).toBe(false);
    expect(session.outputStateOverrides?.has('output-0')).toBe(false);
  });
});
