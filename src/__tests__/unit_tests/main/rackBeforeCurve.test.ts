/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A flush that changes an output's rack lands the rack before the curves.
 *
 * The engine reloads on each file it sees. A rack that moves its delay
 * crosses over from the graph playing while the new one fills, and a write
 * landing during that fill is crossed to directly, so the graph between is
 * never heard. The curves used to land first: at a pick, the new curve
 * played under the old rack until the rack followed (engine.log,
 * 2026-12-14). A flush whose rack stays as it was keeps the curves first,
 * so an EQ drag never waits on the rack's engine reads.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  FilterTypeEnum,
  getDefaultState,
  type IState,
  IDeviceProfileSettings,
} from '../../../common/constants';
import { DSP_DEFAULTS, type IDspSettings } from '../../../common/dsp/chain';
import { DSP_PRESETS } from '../../../common/dsp/presets';
import { dspPresetVoicing } from '../../../common/dsp/presetVoicing';
import { flushDeviceProfiles } from '../../../main/deviceProfileFlush';
import { flushPendingWrites } from '../../../main/asyncWriter';
import { readEngineHealth } from '../../../main/engineHealth';

jest.mock('../../../main/engineHealth', () => ({
  readEngineHealth: jest.fn(async () => ({ outputs: [] })),
}));

const DEVICE = 'headphones';
const ENDPOINT = '{AAAAAAAA-1111-2222-3333-444455556666}';
const RACK_FILE = 'fluideq-dsp-aaaaaaaa-1111-2222-3333-444455556666.txt';

const ROCK_PRESET = DSP_PRESETS.find((candidate) => candidate.id === 'rock');
if (!ROCK_PRESET?.curve) {
  throw new Error('No Rock preset with a curve');
}
const ROCK = ROCK_PRESET.settings;
const ROCK_CURVE = ROCK_PRESET.curve;

let directory: string;
let presets: string;
/** Every file the flush put in place, by name, in the order it landed. */
let landed: string[] = [];
let rename: jest.SpyInstance;

const settings = (): IDeviceProfileSettings => ({
  version: 1,
  assignments: {
    [DEVICE]: {
      deviceId: DEVICE,
      deviceName: 'Headphones',
      deviceGuid: ENDPOINT,
      presetName: 'Studio',
    },
  },
});

/**
 * A sound whose curve differs by one band's gain, so its file is rewritten,
 * with Rock's curve as its Preset layer at `strength`: that curve also
 * rides the rack's line as its trailer (`presetTone.ts`).
 */
const stateWith = (gain: number, strength: number): IState => ({
  ...getDefaultState(),
  voicing: { ...dspPresetVoicing('rock', ROCK_CURVE), intensity: strength },
  filters: {
    band: {
      id: 'band',
      frequency: 1000,
      gain,
      quality: 1,
      type: FilterTypeEnum.PK,
    },
  },
});

const flush = async (
  gain: number,
  rack: IDspSettings,
  strength = 1,
): Promise<string[]> => {
  landed = [];
  await flushDeviceProfiles(
    settings(),
    () => presets,
    directory,
    {
      deviceId: DEVICE,
      devicePattern: ENDPOINT,
      state: stateWith(gain, strength),
    },
    true,
    undefined,
    [],
    {
      dspOverrides: new Map([[DEVICE, rack]]),
      engineVersion: async () => '1.36.0.0',
    },
  );
  await flushPendingWrites();
  return landed;
};

/**
 * The output's curve files: its layers (`fluideq-<digest>-eq.txt` and the
 * rest) and the device file that includes them. The rack's own Treble and
 * phase files are written with its line, so they are not counted.
 */
const CURVE_FILE = /^fluideq-(device-)?[0-9a-f]{12}[-.]/;

/** Where the rack landed against the first of the curve files that did. */
const rackAgainstCurve = (order: string[]) => ({
  rack: order.indexOf(RACK_FILE),
  curve: order.findIndex((name) => CURVE_FILE.test(name)),
});

beforeEach(() => {
  jest.mocked(readEngineHealth).mockReset().mockResolvedValue({ outputs: [] });
  directory = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-rack-first-'));
  presets = path.join(directory, 'presets');
  fs.mkdirSync(presets);
  fs.writeFileSync(
    path.join(presets, 'Studio'),
    JSON.stringify({ preAmp: 0, filters: {} }),
  );
  const realRename = fs.promises.rename.bind(fs.promises);
  rename = jest
    .spyOn(fs.promises, 'rename')
    .mockImplementation(async (from, to) => {
      await realRename(from, to);
      landed.push(path.basename(String(to)));
    });
});

afterEach(async () => {
  await flushPendingWrites().catch(() => undefined);
  rename.mockRestore();
  fs.rmSync(directory, { recursive: true, force: true });
});

describe('A flush and the order its files land in', () => {
  it('lands a changed rack before the curves it came with', async () => {
    await flush(-1, DSP_DEFAULTS);
    const order = await flush(-2, ROCK);
    const { rack, curve } = rackAgainstCurve(order);
    expect(rack).toBeGreaterThanOrEqual(0);
    expect(curve).toBeGreaterThanOrEqual(0);
    expect(rack).toBeLessThan(curve);
  });

  /**
   * The Curve card's Strength dragged: the preset's curve moves, and with it
   * the trailer it rides on the rack's line, while the rack itself stays.
   * That rewrite waits on the engine's version, so a rack first would hold
   * every step's curve behind it.
   */
  it('keeps the curves first where only the curve the rack carries moved, so a drag never waits on it', async () => {
    await flush(-1, ROCK, 1);
    const order = await flush(-1, ROCK, 0.5);
    const { rack, curve } = rackAgainstCurve(order);
    // Both did land: the control that the trailer moved and the curve with it.
    expect(rack).toBeGreaterThanOrEqual(0);
    expect(curve).toBeGreaterThanOrEqual(0);
    expect(rack).toBeGreaterThan(curve);
  });

  it('lands the rack first when it is switched off', async () => {
    await flush(-1, ROCK);
    const order = await flush(-2, { ...ROCK, enabled: false });
    const { rack, curve } = rackAgainstCurve(order);
    expect(rack).toBeGreaterThanOrEqual(0);
    expect(rack).toBeLessThan(curve);
  });
});
