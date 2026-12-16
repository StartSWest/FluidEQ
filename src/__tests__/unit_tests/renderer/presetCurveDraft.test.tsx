/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A preset's curve being edited, kept as a draft (Ivan, 2026-12-15).
 *
 * With the DSP part switched off ("editing the curve without dsp, how do we
 * save the change??"): Edit opens nothing and moves no page, Save keeps the
 * curve and the rack the preset had, Discard puts back the sound from
 * before. And with DSP on or off ("not switching to other presets ... while
 * editing the curve, not good, we need something there to keep the draft
 * but be able to navigate"): a preset picked over a changed draft plays,
 * and the draft is kept, parked, to be saved into its own preset alone,
 * played again, or dropped.
 */

import { act, render, renderHook } from '@testing-library/react';
import type { IDspSettings, IEqSettings } from 'common/dsp/chain';
import { DSP_PRESETS, dspPresetSettings } from 'common/dsp/presets';
import { OPEN_DSP_SECTION_EVENT } from 'renderer/dsp/openSection';
import PresetEditLive from 'renderer/eq/ownPresets/PresetEditLive';
import { OPEN_PRESET_EDIT_PAGE_EVENT } from 'renderer/eq/ownPresets/presetEditPages';
import {
  endPresetEditSession,
  readPresetEditSession,
  setDraftCurve,
} from 'renderer/eq/ownPresets/presetEditSession';
import usePresetEditActions from 'renderer/eq/ownPresets/usePresetEditActions';
import { setFeaturesOff } from 'renderer/utils/features';

const mockStore: { rack: IDspSettings | undefined; heard: Set<() => void> } = {
  rack: undefined,
  heard: new Set(),
};
const mockVoicing = { profileId: 'headphone-before', intensity: 0.6 };
const mockSetVoicingApi = jest.fn<Promise<void>, unknown[]>(() =>
  Promise.resolve(),
);
const mockUpdate = jest.fn<Promise<{ id: string }>, [string, ...unknown[]]>(
  (id) => Promise.resolve({ id }),
);
const mockAdd = jest.fn();

jest.mock('renderer/utils/FluidEqContext', () => ({
  useFluidEqLayers: () => ({
    voicing: mockVoicing,
    setVoicing: jest.fn(),
    setGlobalError: jest.fn(),
  }),
}));
jest.mock('renderer/utils/equalizerApi', () => ({
  setVoicing: (...args: unknown[]) => mockSetVoicingApi(...args),
}));
jest.mock('renderer/dsp/rackHeldForApo', () => ({
  releaseRackHold: jest.fn(),
}));
jest.mock('renderer/eq/ownPresets/draftCurveSend', () => ({
  queueDraftCurve: jest.fn(),
  settleDraftCurve: jest.fn(() => Promise.resolve()),
}));
// The rack the window holds, as a value: what is put on is what is read,
// and what the live draft hears.
jest.mock('renderer/dsp/store', () => {
  const { useSyncExternalStore } = jest.requireActual('react');
  const read = () => mockStore.rack;
  const subscribe = (listener: () => void) => {
    mockStore.heard.add(listener);
    return () => mockStore.heard.delete(listener);
  };
  return {
    ...jest.requireActual('renderer/dsp/store'),
    applyDspSettings: (next: IDspSettings) => {
      mockStore.rack = next;
      mockStore.heard.forEach((listener) => listener());
    },
    readDspSettings: read,
    useDspSettings: () => useSyncExternalStore(subscribe, read, read),
    persistDspSettings: jest.fn(),
  };
});
jest.mock('renderer/dsp/userDspPresets', () => ({
  ...jest.requireActual('renderer/dsp/userDspPresets'),
  updateUserDspPreset: (id: string, ...rest: unknown[]) =>
    mockUpdate(id, ...rest),
  addUserDspPreset: (...args: unknown[]) => mockAdd(...args),
}));

const rackOf = (at: number): IDspSettings => {
  const rack = dspPresetSettings(DSP_PRESETS[at].id);
  if (!rack) {
    throw new Error('no rack');
  }
  return rack;
};
/** The rack of the preset edited, the one playing before Edit, a pick's. */
const PRESET_RACK = rackOf(0);
const BEFORE_RACK = { ...rackOf(1), enabled: false };
const PICKED_RACK = { ...rackOf(2), presetId: DSP_PRESETS[2].id };

/** A shipped preset's curve, as the copy starts from. */
const CURVE: IEqSettings = (() => {
  const curve = DSP_PRESETS.find(
    (preset) => (preset.curve?.bands.length ?? 0) > 1,
  )?.curve;
  if (!curve) {
    throw new Error('no curve');
  }
  return curve;
})();
/** The gains a curve's bands hold, which is what the draft shapes. */
const gainsOf = (curve: unknown) =>
  (curve as IEqSettings).bands.map((band) => band.gainDb);

const shaped = (gainDb: number): IEqSettings => ({
  ...CURVE,
  bands: CURVE.bands.map((band) => ({ ...band, gainDb })),
});

/** Every page and section the editing asks the shell for. */
const asked: string[] = [];
const onAsk = (event: Event) => asked.push(event.type);

beforeEach(() => {
  asked.length = 0;
  mockStore.rack = BEFORE_RACK;
  mockSetVoicingApi.mockClear();
  mockUpdate.mockClear();
  mockAdd.mockClear();
  window.addEventListener(OPEN_DSP_SECTION_EVENT, onAsk);
  window.addEventListener(OPEN_PRESET_EDIT_PAGE_EVENT, onAsk);
  act(() => setFeaturesOff(['dsp']));
});

afterEach(() => {
  window.removeEventListener(OPEN_DSP_SECTION_EVENT, onAsk);
  window.removeEventListener(OPEN_PRESET_EDIT_PAGE_EVENT, onAsk);
  act(() => setFeaturesOff([]));
  act(() => endPresetEditSession());
});

/** Edit on the listener's own preset, with what makes a draft heard mounted. */
const begin = (presetId = 'user-mine') => {
  render(<PresetEditLive />);
  const { result } = renderHook(() => usePresetEditActions());
  act(() => {
    result.current.begin({
      presetId,
      name: 'Mine',
      isNew: false,
      curve: CURVE,
      rack: PRESET_RACK,
    });
  });
  return result;
};

/** Another preset picked, as every picker puts one on. */
const pick = () =>
  act(() => {
    mockStore.rack = PICKED_RACK;
    mockStore.heard.forEach((listener) => listener());
  });

describe('a preset edited with the DSP part switched off', () => {
  it('opens in place: no DSP page, no other page, no graph asked for', () => {
    begin();
    expect(readPresetEditSession()?.name).toBe('Mine');
    expect(asked).toEqual([]);
  });

  it('Save keeps the curve as shaped and the rack the preset had, and closes in place', async () => {
    const result = begin();
    act(() => setDraftCurve(shaped(4)));
    let isClosed = false;
    await act(async () => {
      isClosed = await result.current.save();
    });
    expect(isClosed).toBe(true);
    expect(readPresetEditSession()).toBeUndefined();
    expect(mockUpdate).toHaveBeenCalledTimes(1);
    const [id, rack, curve] = mockUpdate.mock.calls[0];
    expect(id).toBe('user-mine');
    // The rack untouched: the preset's own, on, under its own id.
    expect(rack).toEqual({
      ...PRESET_RACK,
      enabled: true,
      presetId: 'user-mine',
    });
    expect(gainsOf(curve)).toEqual(gainsOf(shaped(4)));
    expect(asked).toEqual([]);
  });

  it('Discard puts back the rack and the curve from before, and closes in place', async () => {
    const result = begin();
    act(() => setDraftCurve(shaped(-3)));
    let isClosed = false;
    await act(async () => {
      isClosed = await result.current.discard();
    });
    expect(isClosed).toBe(true);
    expect(readPresetEditSession()).toBeUndefined();
    expect(mockStore.rack).toEqual(BEFORE_RACK);
    // The layer from before played again, by its own name and strength.
    expect(mockSetVoicingApi).toHaveBeenCalledTimes(1);
    expect(mockSetVoicingApi.mock.calls[0].slice(0, 2)).toEqual([
      'headphone-before',
      0.6,
    ]);
    expect(mockUpdate).not.toHaveBeenCalled();
    expect(asked).toEqual([]);
  });

  it('POSITIVE CONTROL: with DSP on, the same Edit and Save go by the DSP page', async () => {
    act(() => setFeaturesOff([]));
    const result = begin();
    expect(asked).toEqual([
      OPEN_DSP_SECTION_EVENT,
      OPEN_PRESET_EDIT_PAGE_EVENT,
    ]);
    await act(async () => {
      await result.current.save();
    });
    expect(asked).toHaveLength(3);
  });
});

describe.each([
  ['off', ['dsp'] as const],
  ['on', [] as const],
])('a draft kept while another preset is picked, DSP %s', (_dsp, off) => {
  beforeEach(() => act(() => setFeaturesOff([...off])));

  it('keeps the changed draft, parked, and the pick plays', () => {
    begin();
    act(() => setDraftCurve(shaped(5)));
    pick();
    const kept = readPresetEditSession();
    expect(kept?.parked?.rack).toEqual({
      ...PRESET_RACK,
      enabled: true,
      presetId: 'user-mine',
    });
    expect(mockStore.rack).toEqual(PICKED_RACK);
  });

  it('saves the parked draft into its own preset alone, and leaves the pick playing', async () => {
    const result = begin();
    act(() => setDraftCurve(shaped(5)));
    pick();
    const pages = asked.length;
    await act(async () => {
      await result.current.save();
    });
    expect(mockUpdate).toHaveBeenCalledTimes(1);
    const [id, rack, curve] = mockUpdate.mock.calls[0];
    expect(id).toBe('user-mine');
    expect(rack).toEqual({
      ...PRESET_RACK,
      enabled: true,
      presetId: 'user-mine',
    });
    expect(gainsOf(curve)).toEqual(gainsOf(shaped(5)));
    expect(mockAdd).not.toHaveBeenCalled();
    expect(mockStore.rack).toEqual(PICKED_RACK);
    expect(mockSetVoicingApi).not.toHaveBeenCalled();
    expect(readPresetEditSession()).toBeUndefined();
    expect(asked).toHaveLength(pages);
  });

  it('plays the draft again on Back to it, and Discard then puts back the pick', async () => {
    const result = begin();
    act(() => setDraftCurve(shaped(5)));
    pick();
    act(() => result.current.backTo());
    expect(readPresetEditSession()?.parked).toBeUndefined();
    expect(mockStore.rack?.presetId).toBe('user-mine');
    await act(async () => {
      await result.current.discard();
    });
    expect(readPresetEditSession()).toBeUndefined();
    expect(mockStore.rack).toEqual(PICKED_RACK);
  });

  it('drops a parked draft on Discard and leaves the pick playing', async () => {
    const result = begin();
    act(() => setDraftCurve(shaped(5)));
    pick();
    await act(async () => {
      await result.current.discard();
    });
    expect(readPresetEditSession()).toBeUndefined();
    expect(mockStore.rack).toEqual(PICKED_RACK);
    expect(mockSetVoicingApi).not.toHaveBeenCalled();
  });

  it('keeps the draft when Edit is pressed on another preset, and says to finish it first', () => {
    const result = begin();
    act(() => setDraftCurve(shaped(5)));
    act(() =>
      result.current.begin({
        presetId: 'user-other',
        name: 'Other',
        isNew: false,
        curve: CURVE,
        rack: PRESET_RACK,
      }),
    );
    expect(readPresetEditSession()?.presetId).toBe('user-mine');
    expect(readPresetEditSession()?.isAskedFirst).toBe(true);
  });

  it('POSITIVE CONTROL: a pick over a draft with nothing to keep closes it', () => {
    begin();
    pick();
    expect(readPresetEditSession()).toBeUndefined();
    expect(mockStore.rack).toEqual(PICKED_RACK);
  });
});
