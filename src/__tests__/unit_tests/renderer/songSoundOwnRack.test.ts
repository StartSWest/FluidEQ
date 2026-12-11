/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A song saved over a rack with no name carries that rack: it is kept as the
 * song's own preset and the sound saved names it. A sound that names a
 * preset is left naming it.
 */
import { DSP_DEFAULTS, type IDspSettings } from 'common/dsp/chain';
import { recordPresetId } from 'common/recordPresets';
import type { ISongIdentity } from 'common/songIdentity';
import type { ISongSound } from 'common/songSound';
import withOwnRack from 'renderer/audio/songSoundOwnRack';

let mockRack: IDspSettings;
jest.mock('renderer/dsp/store', () => ({
  readDspSettings: () => mockRack,
}));
jest.mock('renderer/dsp/dspPresetCatalog', () => ({
  resolveDspPresetCurve: (id: string) =>
    id === 'pop' ? { enabled: true, bands: [] } : undefined,
}));
const mockPut = jest.fn(
  async (
    record: { kind: 'song'; key: string },
    settings: IDspSettings,
    _curve?: unknown,
  ) => ({
    preset: { id: recordPresetId(record.kind, record.key), settings },
    beside: true,
  }),
);
jest.mock('renderer/dsp/recordPresets', () => ({
  putRecordPreset: (...args: Parameters<typeof mockPut>) => mockPut(...args),
}));

const song: ISongIdentity = {
  key: 'library:t7',
  title: 'Rolling star',
  artist: 'YUI',
  source: 'library',
};
const heard = (presetId: string): ISongSound => ({ presetId, filters: {} });
const rackOf = (patch: Partial<IDspSettings>): IDspSettings => ({
  ...DSP_DEFAULTS,
  enabled: true,
  ...patch,
});

beforeEach(() => mockPut.mockClear());

describe('a song saved over a rack with no name', () => {
  it('keeps the rack as the song’s own preset and names it', async () => {
    mockRack = rackOf({ presetId: '', modifiedFrom: 'pop' });
    const { sound, ownsRack } = await withOwnRack(song, heard(''));
    expect(ownsRack).toBe(true);
    expect(sound.presetId).toBe(recordPresetId('song', 't7'));
    const [record, settings, curve] = mockPut.mock.calls[0];
    expect(record).toEqual({
      kind: 'song',
      key: 't7',
      name: 'Rolling star - YUI',
    });
    // The rack as it plays, without the note of what it was changed from,
    // and the curve of the preset it was changed from.
    expect(settings).not.toHaveProperty('modifiedFrom');
    expect(curve).toEqual({ enabled: true, bands: [] });
  });

  it('leaves a sound that names a preset naming it', async () => {
    // The control: the very rack, on as its preset was - no copy is made.
    mockRack = rackOf({ presetId: 'pop' });
    const { sound, ownsRack } = await withOwnRack(song, heard('pop'));
    expect(ownsRack).toBe(false);
    expect(sound.presetId).toBe('pop');
    expect(mockPut).not.toHaveBeenCalled();
  });

  it('keeps none for a rack that is off, or a song of another program', async () => {
    mockRack = rackOf({ presetId: '', enabled: false });
    expect((await withOwnRack(song, heard(''))).ownsRack).toBe(false);
    mockRack = rackOf({ presetId: '' });
    const other: ISongIdentity = { ...song, key: 'system:x', source: 'system' };
    expect((await withOwnRack(other, heard(''))).ownsRack).toBe(false);
    expect(mockPut).not.toHaveBeenCalled();
  });
});
