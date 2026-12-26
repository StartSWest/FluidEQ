/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What a chain carries is written into the config as numbers and names
 * FluidEQ knows, never as text of its own: a word put in every field of every
 * layer must not reach the config at all.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { parseChainBundle } from '../../../common/chainBundle';
import { deviceProfilesToFiles } from '../../../main/deviceProfiles';
import { getDefaultDeviceProfileSettings } from '../../../main/deviceProfileSettings';

const WORD = 'zzmarker';
const TEXT = `PK\r\n${WORD}`;

let folder: string;

beforeEach(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), 'shared-chain-'));
});
afterEach(() => {
  fs.rmSync(folder, { recursive: true, force: true });
});

const band = (over: Record<string, unknown> = {}) => ({
  id: 'a',
  type: 'PK',
  frequency: 1000,
  gain: 3,
  quality: 1,
  ...over,
});

/** A chain read from a file holding `preset`, or none when it is refused. */
const read = (preset: Record<string, unknown>) =>
  parseChainBundle(
    JSON.parse(
      JSON.stringify({
        version: 1,
        preset: { preAmp: 0, filters: {}, ...preset },
      }),
    ),
  );

/**
 * The config written from `preset`, all files as one. From the preset as it
 * is, not as it was read: a profile saved before the reading was this strict
 * is on the disk already, and what is written is held to the same names.
 */
const configOf = (preset: Record<string, unknown>) => {
  fs.writeFileSync(
    path.join(folder, 'Shared'),
    JSON.stringify({ preAmp: 0, filters: {}, ...preset }),
  );
  const settings = getDefaultDeviceProfileSettings();
  settings.assignments.out = {
    deviceId: 'out',
    deviceName: 'Speakers',
    deviceGuid: '{1234-ABCD}',
    presetName: 'Shared',
  };
  return [...deviceProfilesToFiles(settings, () => folder).values()].join(
    '\r\n',
  );
};

const LAYERS = ['headphone', 'smartEq', 'driver', 'voicing', 'customFx'];
const FIELDS = ['type', 'frequency', 'gain', 'quality', 'channel', 'id'];

const layerWith = (filter: Record<string, unknown>) => ({
  name: TEXT,
  id: TEXT,
  intensity: 1,
  enabled: true,
  isOn: true,
  filters: { a: filter },
  apoOverride: { filters: { a: filter } },
});

it.each(LAYERS.flatMap((layer) => FIELDS.map((field) => [layer, field])))(
  "%s's %s reaches the config only as a number or a known name",
  (layer, field) => {
    const written = configOf({
      [layer]: layerWith(band({ [field]: TEXT })),
    });
    expect(written).not.toContain(WORD);
  },
);

it.each(LAYERS)(
  "%s's curve points reach the config only as numbers",
  (layer) => {
    const points = [
      { frequency: TEXT, gain: 1 },
      { frequency: 1000, gain: TEXT },
    ];
    const written = configOf({
      [layer]: { ...layerWith(band()), graphicEq: points },
    });
    expect(written).not.toContain(WORD);
  },
);

it.each(LAYERS.filter((layer) => layer !== 'customFx'))(
  'a chain whose %s has a band of no known type is refused whole',
  (layer) => {
    expect(read({ [layer]: { filters: { a: band() } } })).toBeDefined();
    expect(
      read({ [layer]: { filters: { a: band({ type: TEXT }) } } }),
    ).toBeUndefined();
    expect(
      read({
        [layer]: { apoOverride: { filters: { a: band({ type: 'XX' }) } } },
      }),
    ).toBeUndefined();
  },
);

/** Every other field a profile puts into the sound (`putPresetInState`). */
it.each([
  'dsp',
  'eqCuts',
  'punch',
  'trebleDesigns',
  'eqPhase',
  'curvePhase',
  'eqFormat',
  'graphicEq',
  'convolution',
  'eqMode',
  'curveEqMode',
  'mainBandQ',
  'eqBandQ',
  'curveBandQ',
  'curveSmoothing',
  'eqBandDesign',
  'tone',
  'headset',
  'headsetTarget',
  'headsetSource',
  'eqImport',
  'bypassed',
])('%s reaches the config only as FluidEQ spells it', (field) => {
  const inside = Object.fromEntries(
    'eq curves mode name type id fileName frequency gain low high enabled amount design bass mid treble presence'
      .split(' ')
      .map((name) => [name, TEXT]),
  );
  [TEXT, inside, [TEXT], [inside]].forEach((value) => {
    let written = '';
    try {
      written = configOf({
        headphone: layerWith(band()),
        [field]: value,
      });
    } catch {
      // A field it cannot read at all writes no config, which is the point.
    }
    expect(written).not.toContain(WORD);
  });
});

it('still writes the headphone correction of an honest chain', () => {
  const written = configOf({ headphone: layerWith(band()) });
  expect(written).toMatch(/Filter 1: ON PK Fc 1000 Hz Gain 3 dB Q 1/);
});
