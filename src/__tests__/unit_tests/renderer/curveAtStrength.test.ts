/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The Curve card's graph shows its Strength (Ivan, 2026-12-22): the picture is
 * scaled by the rule the sound is, and a dot put down on it is written as the
 * gain that is heard there.
 */

import { FilterTypeEnum } from '../../../common/constants';
import type { IEqSettings } from '../../../common/dsp/chain';
import { DSP_PRESETS, dspPresetCurve } from '../../../common/dsp/presets';
import {
  dspPresetVoicing,
  dspVoicingCurve,
} from '../../../common/dsp/presetVoicing';
import {
  curveAtStrength,
  writtenGain,
} from '../../../renderer/dsp/curveAtStrength';

const gains = (curve: IEqSettings | undefined) =>
  curve?.bands.map((band) => [band.type, band.frequency, band.gainDb]);

/** Every preset with a tone, its layer and the curve it plays at full. */
const tones = DSP_PRESETS.flatMap((preset) => {
  const settings = dspPresetCurve(preset.id);
  const voicing = settings ? dspPresetVoicing(preset.id, settings) : undefined;
  const curve = voicing && dspVoicingCurve({ ...voicing, intensity: 1 });
  return voicing && curve ? [{ id: preset.id, voicing, curve }] : [];
});

describe('the curve on the graph at a strength', () => {
  it('stands where the sound plays it, for every preset', () => {
    // POSITIVE CONTROL: there are tones to read, and a strength moves them.
    expect(tones.length).toBeGreaterThan(10);
    expect(
      tones.some(
        ({ curve }) =>
          JSON.stringify(gains(curveAtStrength(curve, 1.4))) !==
          JSON.stringify(gains(curve)),
      ),
    ).toBe(true);
    tones.forEach(({ id, voicing, curve }) =>
      [0.35, 1, 1.4].forEach((intensity) =>
        expect([
          id,
          intensity,
          gains(curveAtStrength(curve, intensity)),
        ]).toEqual([
          id,
          intensity,
          gains(dspVoicingCurve({ ...voicing, intensity })),
        ]),
      ),
    );
  });

  it('is the curve itself at full, so nothing is drawn twice', () => {
    const [{ curve }] = tones;
    expect(curveAtStrength(curve, 1)).toBe(curve);
  });

  it('leaves a filter with no gain as it is', () => {
    const [{ curve }] = tones;
    const cut = { ...curve.bands[0], type: FilterTypeEnum.HPQ, gainDb: 3 };
    expect(curveAtStrength({ ...curve, bands: [cut] }, 1.4).bands[0]).toBe(cut);
  });
});

describe('a dot put down on that picture', () => {
  it('writes the gain that is heard where it was dropped', () => {
    expect(writtenGain(6.9, 1.43)).toBe(4.8);
    expect(writtenGain(-3, 0.5)).toBe(-6);
    expect(writtenGain(2.5, 1)).toBe(2.5);
  });

  it('writes none at no strength, where every dot is on the zero line', () => {
    expect(writtenGain(4, 0)).toBeUndefined();
  });
});
