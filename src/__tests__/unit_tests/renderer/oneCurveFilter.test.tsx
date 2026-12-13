/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Curve filter (Ivan, 2026-12-02, "One Curve filter"): a preset's or a
 * game's tone shown as a filter of its own, just before the Equaliser on the
 * DSP page and in the Gaming Lab; "changed from" read against the curve and
 * the chain it came from; and a copy of a preset edited on the DSP page
 * alone.
 */

import { act, renderHook } from '@testing-library/react';
import type { IEqSettings } from '../../../common/dsp/chain';
import {
  curveGainsOf,
  editableCurve,
  originCurve,
  sameCurve,
} from '../../../common/dsp/curveOrigin';
import {
  GAME_CURVE_IDS,
  gameCurveOfVoicing,
  gameCurveVoicing,
  gameCurveVoicingId,
} from '../../../common/dsp/gameCurves';
import { DSP_PRESETS, dspPresetSettings } from '../../../common/dsp/presets';
import { dspPresetVoicing } from '../../../common/dsp/presetVoicing';
import { editedRack } from '../../../common/dsp/rackEdited';
import changedDspStages from '../../../renderer/dsp/changedStages';
import {
  dspSectionOf,
  OPEN_DSP_SECTION_EVENT,
} from '../../../renderer/dsp/openSection';
import { DSP_SECTIONS, isRackStage } from '../../../renderer/dsp/sections';
import {
  OPEN_PRESET_EDIT_PAGE_EVENT,
  presetEditPageOf,
} from '../../../renderer/eq/ownPresets/presetEditPages';
import {
  endPresetEditSession,
  readPresetEditSession,
} from '../../../renderer/eq/ownPresets/presetEditSession';
import usePresetEditActions from '../../../renderer/eq/ownPresets/usePresetEditActions';
import {
  GAMING_GROUPS,
  GAMING_STAGES,
  gamingStageSection,
} from '../../../renderer/games/gamingStages';

jest.mock('../../../renderer/utils/FluidEqContext', () => ({
  useFluidEqLayers: () => ({
    voicing: undefined,
    setVoicing: jest.fn(),
    setGlobalError: jest.fn(),
  }),
}));
jest.mock('../../../renderer/utils/equalizerApi', () => ({
  setVoicing: jest.fn(() => Promise.resolve()),
}));
jest.mock('../../../renderer/dsp/rackHeldForApo', () => ({
  releaseRackHold: jest.fn(),
}));
jest.mock('../../../renderer/eq/ownPresets/draftCurveSend', () => ({
  queueDraftCurve: jest.fn(),
  settleDraftCurve: jest.fn(() => Promise.resolve()),
}));
jest.mock('../../../renderer/dsp/store', () => ({
  ...jest.requireActual('../../../renderer/dsp/store'),
  applyDspSettings: jest.fn(),
  persistDspSettings: jest.fn(),
}));

const presetWithCurve = DSP_PRESETS.find(
  (preset) => (preset.curve?.bands.length ?? 0) > 3,
);

const moved = (curve: IEqSettings): IEqSettings => ({
  ...curve,
  bands: curve.bands.map((band, at) =>
    at === 0 ? { ...band, gainDb: band.gainDb + 2 } : band,
  ),
});

describe('the Curve on the rails', () => {
  it('stands just before the Equaliser on the DSP page', () => {
    const ids = DSP_SECTIONS.map(({ id }) => id);
    expect(ids.indexOf('curve')).toBe(ids.indexOf('eq') - 1);
    // Its switch is its layer's, not the rack's.
    expect(isRackStage('curve')).toBe(false);
    expect(isRackStage('eq')).toBe(true);
  });

  it('groups the Lab’s rail as the DSP page’s, with no Sound group left', () => {
    expect(GAMING_GROUPS).toEqual(['game', 'level', 'filters', 'output']);
    const filters = GAMING_STAGES.filter(({ group }) => group === 'filters');
    const ids = filters.map(({ id }) => id);
    expect(ids.indexOf('curve')).toBe(ids.indexOf('eq') - 1);
    // The filters are the DSP page's, in its order, after the headphone
    // correction the Lab has and the DSP page does not (Ivan, 2026-12-13).
    expect(ids).toEqual(['headset', ...DSP_SECTIONS.map(({ id }) => id)]);
    expect(GAMING_STAGES.map(({ id }) => id)).not.toContain('mainEq');
    expect(GAMING_STAGES[0].id).toBe('footsteps');
    expect(gamingStageSection('curve')).toBeUndefined();
    expect(gamingStageSection('eq')).toBe('eq');
  });
});

describe('a curve changed from where it came', () => {
  it('has a preset with a curve to measure', () => {
    expect(presetWithCurve?.curve).toBeDefined();
  });

  it('reads as its origin until a band moves, whatever its strength', () => {
    if (!presetWithCurve?.curve) {
      return;
    }
    const resolve = (id: string) =>
      id === presetWithCurve.id ? presetWithCurve.curve : undefined;
    const voicing = {
      ...dspPresetVoicing(presetWithCurve.id, presetWithCurve.curve),
      intensity: 0.5,
    };
    const playing = editableCurve(voicing);
    const origin = originCurve(voicing, resolve);
    expect(playing && origin && sameCurve(playing, origin)).toBe(true);
    // CONTROL: a band two decibels up is a changed curve.
    const changed = editableCurve(
      dspPresetVoicing(presetWithCurve.id, moved(presetWithCurve.curve)),
    );
    expect(changed && origin && sameCurve(changed, origin)).toBe(false);
  });

  it('draws an untouched game curve as its table, a tuned one as its bands', () => {
    const id = gameCurveVoicingId(GAME_CURVE_IDS[0]);
    const voicing = gameCurveVoicing(id);
    const table = gameCurveOfVoicing(id)?.gains;
    expect(voicing).toBeDefined();
    expect(curveGainsOf(voicing)).toEqual(table);
    const curve = voicing && editableCurve(voicing);
    if (!curve || !table) {
      return;
    }
    const tuned = dspPresetVoicing(id, moved(curve));
    expect(curveGainsOf(tuned)).not.toEqual(table);
  });
});

describe('the rail’s mark on a changed filter', () => {
  it('marks nothing on a chain as it was picked', () => {
    if (!presetWithCurve?.curve) {
      return;
    }
    const picked = dspPresetSettings(presetWithCurve.id);
    if (!picked) {
      throw new Error('no rack');
    }
    expect(
      changedDspStages(
        picked,
        dspPresetVoicing(presetWithCurve.id, presetWithCurve.curve),
      ),
    ).toEqual([]);
  });

  it('marks the stage switched and the curve moved, and nothing else', () => {
    if (!presetWithCurve?.curve) {
      return;
    }
    const picked = dspPresetSettings(presetWithCurve.id);
    if (!picked) {
      throw new Error('no rack');
    }
    const edited = {
      ...picked,
      ...editedRack(picked),
      exciter: { ...picked.exciter, enabled: !picked.exciter.enabled },
    };
    expect(changedDspStages(edited, undefined)).toEqual(['exciter']);
    expect(
      changedDspStages(
        picked,
        dspPresetVoicing(presetWithCurve.id, moved(presetWithCurve.curve)),
      ),
    ).toEqual(['curve']);
  });
});

describe('a copy of a preset, edited on the DSP page alone', () => {
  afterEach(() => endPresetEditSession());

  it('opens on the DSP page’s Curve, and Save or Discard ends on the presets beside it', async () => {
    const opened: string[] = [];
    const onSection = (event: Event) =>
      opened.push(`section:${dspSectionOf(event) ?? '?'}`);
    const onPage = (event: Event) =>
      opened.push(`page:${presetEditPageOf(event) ?? '?'}`);
    window.addEventListener(OPEN_DSP_SECTION_EVENT, onSection);
    window.addEventListener(OPEN_PRESET_EDIT_PAGE_EVENT, onPage);
    try {
      const rack = dspPresetSettings(DSP_PRESETS[0].id);
      if (!rack) {
        throw new Error('no rack');
      }
      const { result } = renderHook(() => usePresetEditActions());
      act(() => {
        result.current.begin({
          presetId: 'user-mine',
          name: 'Mine',
          isNew: true,
          curve: { ...rack.eq, bands: [] },
          rack,
        });
      });
      expect(opened).toEqual(['section:curve', 'page:dsp']);
      expect(readPresetEditSession()?.name).toBe('Mine');
      // Nothing sends it anywhere else while it is open.
      expect(opened).toHaveLength(2);
      await act(async () => {
        await result.current.discard();
      });
      expect(readPresetEditSession()).toBeUndefined();
      expect(opened[opened.length - 1]).toBe('page:presets');
    } finally {
      window.removeEventListener(OPEN_DSP_SECTION_EVENT, onSection);
      window.removeEventListener(OPEN_PRESET_EDIT_PAGE_EVENT, onPage);
    }
  });
});
