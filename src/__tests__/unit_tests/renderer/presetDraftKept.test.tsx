/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A preset's draft kept across closing FluidEQ (Ivan, 2026-12-15: it "must
 * survive closing FluidEQ and come back the same after reopening it"):
 * written down whole, read back bounded, and brought back playing only where
 * it still plays; parked where the output or what plays changed; dropped
 * when its preset is gone.
 */

import { act, render } from '@testing-library/react';
import type { IDspSettings } from 'common/dsp/chain';
import { DSP_PRESETS, dspPresetSettings } from 'common/dsp/presets';
import PresetDraftKeeper from 'renderer/eq/ownPresets/PresetDraftKeeper';
import {
  howDraftReturns,
  keptDraftOf,
  parseKeptDraft,
  PRESET_DRAFT_KEY,
  type IDraftReturnPlace,
  type IKeptDraft,
} from 'renderer/eq/ownPresets/presetDraftKept';
import {
  endPresetEditSession,
  parkPresetEdit,
  readPresetEditSession,
  startPresetEditSession,
} from 'renderer/eq/ownPresets/presetEditSession';

const mockWindow: {
  outputId: string | undefined;
  rack: IDspSettings | undefined;
  voicing: { profileId: string; intensity: number } | undefined;
  presetsLoaded: boolean;
  presetIds: string[];
} = {
  outputId: undefined,
  rack: undefined,
  voicing: undefined,
  presetsLoaded: false,
  presetIds: [],
};

jest.mock('renderer/utils/logger', () => ({
  ...jest.requireActual('renderer/utils/logger'),
  reportError: jest.fn(),
}));
jest.mock('renderer/utils/outputEditor', () => ({
  useOutputEditor: () => ({
    editor:
      mockWindow.outputId === undefined
        ? undefined
        : { device: { id: mockWindow.outputId }, generation: 1 },
  }),
}));
jest.mock('renderer/utils/FluidEqContext', () => ({
  useFluidEqLayers: () => ({ voicing: mockWindow.voicing }),
}));
jest.mock('renderer/dsp/store', () => ({
  ...jest.requireActual('renderer/dsp/store'),
  useDspSettings: () => mockWindow.rack,
}));
jest.mock('renderer/dsp/userDspPresets', () => ({
  ...jest.requireActual('renderer/dsp/userDspPresets'),
  useUserDspPresetsState: () => ({
    presets: [],
    isLoaded: mockWindow.presetsLoaded,
    isFailed: false,
  }),
  findUserDspPreset: (id: string) =>
    mockWindow.presetIds.includes(id) ? { id } : undefined,
}));

const rackOf = (at: number): IDspSettings => {
  const rack = dspPresetSettings(DSP_PRESETS[at].id);
  if (!rack) {
    throw new Error('no rack');
  }
  return rack;
};
const DRAFT_RACK = { ...rackOf(0), enabled: true, presetId: 'user-mine' };
const BEFORE_RACK = rackOf(1);
const PICKED_RACK = { ...rackOf(2), presetId: DSP_PRESETS[2].id };
const CURVE = (() => {
  const curve = DSP_PRESETS.find(
    (preset) => (preset.curve?.bands.length ?? 0) > 1,
  )?.curve;
  if (!curve) {
    throw new Error('no curve');
  }
  return curve;
})();
const DRAFT_VOICING = { profileId: 'dsp:user-mine', intensity: 1 };
const BEFORE = {
  dsp: BEFORE_RACK,
  voicing: { profileId: 'headphone', intensity: 0.5 },
};

const openDraft = () =>
  act(() =>
    startPresetEditSession(
      { presetId: 'user-mine', name: 'Mine', isNew: false, curve: CURVE },
      BEFORE,
    ),
  );

/** The draft as a live session writes it down. */
const keptLive = (): IKeptDraft => {
  openDraft();
  const kept = keptDraftOf(
    readPresetEditSession(),
    BEFORE,
    'headphones',
    DRAFT_RACK,
  );
  act(() => endPresetEditSession());
  if (!kept) {
    throw new Error('nothing kept');
  }
  return kept;
};

const herePlaying: IDraftReturnPlace = {
  outputId: 'headphones',
  rackPresetId: 'user-mine',
  voicing: DRAFT_VOICING,
  hasPreset: (id) => id === 'user-mine',
};

beforeEach(() => {
  window.localStorage.clear();
  mockWindow.outputId = undefined;
  mockWindow.rack = DRAFT_RACK;
  mockWindow.voicing = DRAFT_VOICING;
  mockWindow.presetsLoaded = false;
  mockWindow.presetIds = ['user-mine'];
});

afterEach(() => act(() => endPresetEditSession()));

describe('a kept draft, written down and read back', () => {
  it('keeps the curve, its start, the rack it is heard with and what Discard puts back', () => {
    const kept = keptLive();
    const back = parseKeptDraft(JSON.stringify(kept));
    expect(back).toEqual(kept);
    expect(back?.rack).toEqual(DRAFT_RACK);
    expect(back?.before?.voicing).toEqual(BEFORE.voicing);
    expect(back?.isParked).toBe(false);
  });

  it('keeps a parked draft with its own rack and nothing to put back', () => {
    openDraft();
    act(() => parkPresetEdit(DRAFT_RACK));
    const kept = keptDraftOf(
      readPresetEditSession(),
      undefined,
      'headphones',
      PICKED_RACK,
    );
    expect(kept?.isParked).toBe(true);
    expect(kept?.rack).toEqual(DRAFT_RACK);
    expect(kept?.before).toBeUndefined();
  });

  it('reads anything that is not a draft as none', () => {
    expect(parseKeptDraft(null)).toBeUndefined();
    expect(parseKeptDraft('{"outputId":')).toBeUndefined();
    expect(parseKeptDraft('{"presetId":"user-mine"}')).toBeUndefined();
    expect(parseKeptDraft('[]')).toBeUndefined();
    const kept = keptLive();
    expect(
      parseKeptDraft(JSON.stringify({ ...kept, presetId: '' })),
    ).toBeUndefined();
    // POSITIVE CONTROL: the same draft naming its preset reads back.
    expect(parseKeptDraft(JSON.stringify(kept))?.presetId).toBe('user-mine');
  });
});

describe('how a kept draft comes back', () => {
  it('plays on where it still plays, with what Discard puts back', () => {
    expect(howDraftReturns(keptLive(), herePlaying)).toEqual({
      kind: 'playing',
      before: BEFORE,
    });
    // Its rack edited on the DSP page names no preset, and is still its own.
    expect(
      howDraftReturns(keptLive(), { ...herePlaying, rackPresetId: '' }).kind,
    ).toBe('playing');
  });

  it('is parked with its own rack on another output', () => {
    expect(
      howDraftReturns(keptLive(), { ...herePlaying, outputId: 'speakers' }),
    ).toEqual({ kind: 'parked', rack: DRAFT_RACK });
  });

  it('is parked when something else plays now', () => {
    const otherPlays = {
      ...herePlaying,
      rackPresetId: PICKED_RACK.presetId,
      voicing: { profileId: `dsp:${PICKED_RACK.presetId}`, intensity: 1 },
    };
    expect(howDraftReturns(keptLive(), otherPlays)).toEqual({
      kind: 'parked',
      rack: DRAFT_RACK,
    });
  });

  it('is parked when its curve is no longer the Preset layer', () => {
    // The Preset layer switched off, the rack still the draft's own.
    expect(
      howDraftReturns(keptLive(), { ...herePlaying, voicing: undefined }),
    ).toEqual({ kind: 'parked', rack: DRAFT_RACK });
  });

  it('is dropped when its preset is gone', () => {
    expect(
      howDraftReturns(keptLive(), { ...herePlaying, hasPreset: () => false }),
    ).toEqual({ kind: 'drop' });
  });

  it('POSITIVE CONTROL: a new preset, never in the list, still comes back', () => {
    const fresh = { ...keptLive(), isNew: true };
    expect(
      howDraftReturns(fresh, { ...herePlaying, hasPreset: () => false }).kind,
    ).toBe('playing');
  });
});

describe('the keeper at launch and after', () => {
  const store = (kept: IKeptDraft) =>
    window.localStorage.setItem(PRESET_DRAFT_KEY, JSON.stringify(kept));

  it('writes nothing, and erases nothing, until the window can judge the draft', () => {
    const kept = keptLive();
    store(kept);
    const { rerender } = render(<PresetDraftKeeper />);
    expect(window.localStorage.getItem(PRESET_DRAFT_KEY)).not.toBeNull();
    expect(readPresetEditSession()).toBeUndefined();
    // The output known but the presets still being read: still waiting.
    mockWindow.outputId = 'headphones';
    rerender(<PresetDraftKeeper />);
    expect(readPresetEditSession()).toBeUndefined();
    expect(window.localStorage.getItem(PRESET_DRAFT_KEY)).not.toBeNull();
  });

  it('brings the draft back playing, as it was, once output and presets are in', () => {
    const kept = keptLive();
    store(kept);
    mockWindow.outputId = 'headphones';
    mockWindow.presetsLoaded = true;
    render(<PresetDraftKeeper />);
    const back = readPresetEditSession();
    expect(back?.name).toBe('Mine');
    expect(back?.parked).toBeUndefined();
    expect(back?.bands.map((one) => one.band)).toEqual(kept.curve.bands);
  });

  it('brings it back parked on another output, its rack kept', () => {
    store(keptLive());
    mockWindow.outputId = 'speakers';
    mockWindow.presetsLoaded = true;
    render(<PresetDraftKeeper />);
    expect(readPresetEditSession()?.parked?.rack).toEqual(DRAFT_RACK);
    expect(readPresetEditSession()?.isAside).toBe(true);
  });

  it('drops and forgets a draft whose preset is gone', () => {
    store(keptLive());
    mockWindow.outputId = 'headphones';
    mockWindow.presetsLoaded = true;
    mockWindow.presetIds = [];
    render(<PresetDraftKeeper />);
    expect(readPresetEditSession()).toBeUndefined();
    expect(window.localStorage.getItem(PRESET_DRAFT_KEY)).toBeNull();
  });

  it('keeps every change written down, and forgets the draft once it closes', () => {
    mockWindow.outputId = 'headphones';
    mockWindow.presetsLoaded = true;
    render(<PresetDraftKeeper />);
    expect(window.localStorage.getItem(PRESET_DRAFT_KEY)).toBeNull();
    openDraft();
    const written = parseKeptDraft(
      window.localStorage.getItem(PRESET_DRAFT_KEY),
    );
    expect(written?.name).toBe('Mine');
    expect(written?.outputId).toBe('headphones');
    act(() => endPresetEditSession());
    expect(window.localStorage.getItem(PRESET_DRAFT_KEY)).toBeNull();
  });
});
