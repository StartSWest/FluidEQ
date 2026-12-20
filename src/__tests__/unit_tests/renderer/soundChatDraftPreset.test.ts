/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The sound chat's draft is kept among the listener's presets, so that it
 * plays and comes back like any chain, and is in none of their lists:
 * nothing reads as saved before Keep.
 */
import { DSP_DEFAULTS } from 'common/dsp/chain';
import { SOUND_DRAFT_ID } from 'common/soundChat/soundChat';

let mockMain: unknown[] = [];
jest.mock('renderer/utils/equalizerApi', () => ({
  readUserPresets: jest.fn(async () => mockMain),
  writeUserPresets: jest.fn(async (presets: unknown[]) => {
    mockMain = JSON.parse(JSON.stringify(presets));
    return true;
  }),
}));

type TStore = typeof import('renderer/dsp/userDspPresets');

const fresh = async (): Promise<TStore> => {
  let store: TStore | undefined;
  await jest.isolateModulesAsync(async () => {
    store = await import('renderer/dsp/userDspPresets');
  });
  if (!store) {
    throw new Error('The store did not load');
  }
  return store;
};

beforeEach(() => {
  localStorage.clear();
  mockMain = [];
});

it('plays from its own id and is in no list', async () => {
  const store = await fresh();
  await store.saveUserDspPreset('Mine', DSP_DEFAULTS);
  await store.putUserDspPresetAt(
    SOUND_DRAFT_ID,
    'Warm 70s Studio',
    DSP_DEFAULTS,
    undefined,
  );
  // What plays has to resolve...
  expect(store.findUserDspPreset(SOUND_DRAFT_ID)?.name).toBe('Warm 70s Studio');
  // ...and what every picker lists is what the listener saved.
  expect(store.readUserDspPresets().map((preset) => preset.name)).toEqual([
    'Mine',
  ]);
});

it('is replaced whole by the next draft, never kept twice', async () => {
  const store = await fresh();
  await store.putUserDspPresetAt(
    SOUND_DRAFT_ID,
    'First',
    DSP_DEFAULTS,
    undefined,
  );
  await store.putUserDspPresetAt(
    SOUND_DRAFT_ID,
    'Second',
    DSP_DEFAULTS,
    undefined,
  );
  expect(
    (mockMain as { id: string }[]).filter(({ id }) => id === SOUND_DRAFT_ID),
  ).toHaveLength(1);
  expect(store.findUserDspPreset(SOUND_DRAFT_ID)?.name).toBe('Second');
});

it("is not written away by a save of the listener's own", async () => {
  // The lists leave it out; the file must not.
  const store = await fresh();
  await store.putUserDspPresetAt(
    SOUND_DRAFT_ID,
    'Draft',
    DSP_DEFAULTS,
    undefined,
  );
  await store.saveUserDspPreset('Mine', DSP_DEFAULTS);
  expect((mockMain as { id: string }[]).map(({ id }) => id)).toContain(
    SOUND_DRAFT_ID,
  );
});

it('comes back hidden after a restart', async () => {
  const first = await fresh();
  await first.putUserDspPresetAt(
    SOUND_DRAFT_ID,
    'Draft',
    DSP_DEFAULTS,
    undefined,
  );
  const next = await fresh();
  await next.ensureUserDspPresetsLoaded();
  expect(next.readUserDspPresets()).toEqual([]);
  expect(next.findUserDspPreset(SOUND_DRAFT_ID)?.name).toBe('Draft');
});

it('is kept under its own name, in one write, and is the draft no more', async () => {
  // Saved first and removed after, the draft's own name counted as taken:
  // "Warm" was kept as "Warm (2)".
  const store = await fresh();
  await store.putUserDspPresetAt(
    SOUND_DRAFT_ID,
    'Warm',
    DSP_DEFAULTS,
    undefined,
  );
  const kept = await store.keepUserDspPresetAs(SOUND_DRAFT_ID, 'Warm');
  expect(kept?.name).toBe('Warm');
  expect(kept?.id).not.toBe(SOUND_DRAFT_ID);
  expect(store.findUserDspPreset(SOUND_DRAFT_ID)).toBeUndefined();
  expect(store.readUserDspPresets().map((preset) => preset.name)).toEqual([
    'Warm',
  ]);
});

it('never takes the name of a preset the listener already has', async () => {
  const store = await fresh();
  await store.saveUserDspPreset('Warm', DSP_DEFAULTS);
  await store.putUserDspPresetAt(
    SOUND_DRAFT_ID,
    'Warm',
    DSP_DEFAULTS,
    undefined,
  );
  const kept = await store.keepUserDspPresetAs(SOUND_DRAFT_ID, 'Warm');
  expect(kept?.name).not.toBe('Warm');
  expect(store.readUserDspPresets()).toHaveLength(2);
});

it('keeps nothing where there is no draft', async () => {
  const store = await fresh();
  expect(await store.keepUserDspPresetAs(SOUND_DRAFT_ID, 'Warm')).toBe(
    undefined,
  );
});
