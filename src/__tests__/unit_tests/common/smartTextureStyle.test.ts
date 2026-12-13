/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  clampDspSettings,
  DSP_DEFAULTS,
  type IDspSettings,
} from '../../../common/dsp/chain';
import { dspPresetCurve, dspPresetSettings } from '../../../common/dsp/presets';
import {
  SOUND_BAND_HZ,
  type ISoundFigures,
} from '../../../common/soundChat/soundChat';
import { SMART_SLOPE_DB_PER_DECADE } from '../../../common/smartPreset/smartBalance';
import {
  buildSmartPreset,
  type ISmartPresetAsk,
} from '../../../common/smartPreset/smartPreset';
import { curveGainDb } from '../../../renderer/dsp/genreNotesModel';

/**
 * A Smart EQ preset made from a genre wears that style's own Texture
 * (`smartTexture.ts`, `genreTexture.ts`; Ivan, 2026-12-13, "Sí, todo"), unless
 * the record's figures speak against the voice, a retouch asks for another,
 * or the master is limited so hard that the amount is halved.
 */
const spectrum = (off: (hz: number) => number): number[] =>
  SOUND_BAND_HZ.map(
    (hz) => -30 + SMART_SLOPE_DB_PER_DECADE * Math.log10(hz) + off(hz),
  );

const figures = (
  off: (hz: number) => number = () => 0,
  more: Partial<ISoundFigures> = {},
): ISoundFigures => ({
  seconds: 60,
  spectrumDb: spectrum(off),
  integratedLufs: -12,
  truePeakDbtp: -0.5,
  crestDb: 11.5,
  sideDb: -14,
  ...more,
});

const DULL = (hz: number) => (hz >= 5_000 ? -6 : 0);
const HARSH = (hz: number) => (hz >= 5_000 ? 6 : 0);

const current: IDspSettings = clampDspSettings(DSP_DEFAULTS);

const fromGenre = (
  genre: string,
  ask: Partial<ISmartPresetAsk> & { figures: ISoundFigures },
) => {
  const settings = dspPresetSettings(genre, current);
  if (!settings) {
    throw new Error(`No genre preset ${genre}`);
  }
  return buildSmartPreset({
    current,
    start: { settings, curve: dspPresetCurve(genre) },
    gainAt: curveGainDb,
    genre,
    ...ask,
  });
};

describe("a Smart EQ preset made from a genre wears the style's Texture", () => {
  it('puts the style’s voice and amount on, and says it is the style’s', () => {
    const preset = fromGenre('lofi', { figures: figures() });
    expect(preset.settings.knobEq).toMatchObject({
      enabled: true,
      voice: 'tape',
      texture: 0.4,
      isolate: false,
    });
    [preset.settings.knobEq.bass, preset.settings.knobEq.mid].forEach((range) =>
      expect(range.gainDb).toBe(0),
    );
    expect(preset.filterWhys.knobEq).toEqual({ code: 'style', halved: false });
  });

  it('leaves it off for a style whose row has none', () => {
    const preset = fromGenre('jazz', { figures: figures() });
    expect(preset.settings.knobEq.enabled).toBe(false);
    expect(preset.filterWhys.knobEq).toBeUndefined();
  });

  it('halves it on a master limited hard', () => {
    const crushed = fromGenre('lofi', {
      figures: figures(undefined, { crestDb: 7 }),
    });
    expect(crushed.settings.knobEq.texture).toBeCloseTo(0.2, 6);
    expect(crushed.filterWhys.knobEq).toEqual({ code: 'style', halved: true });
  });

  it('adds no Silk to a top that is bright already', () => {
    expect(
      fromGenre('country', { figures: figures(HARSH) }).settings.knobEq.enabled,
    ).toBe(false);
    // Control: the same style on a record that is not bright.
    expect(
      fromGenre('country', { figures: figures(DULL) }).settings.knobEq,
    ).toMatchObject({ enabled: true, voice: 'silk', texture: 0.2 });
  });

  it('gives way to a retouch, and to a pressed word its figures took away', () => {
    const warmer = fromGenre('lofi', {
      figures: figures(),
      retouch: { tone: 'warmer' },
    });
    expect(warmer.settings.knobEq.voice).toBe('valve');
    expect(warmer.filterWhys.knobEq).toEqual({
      code: 'retouch',
      which: 'warmer',
    });
    // Brighter on a bright top asks for air, which is refused: the member did
    // not ask for the style's tape either.
    expect(
      fromGenre('lofi', {
        figures: figures(HARSH),
        retouch: { tone: 'brighter' },
      }).settings.knobEq.enabled,
    ).toBe(false);
    // Less bass asks nothing of Texture: the style's stays.
    expect(
      fromGenre('lofi', { figures: figures(), retouch: { bass: 'lessBass' } })
        .settings.knobEq.voice,
    ).toBe('tape');
  });

  it('wears none without a genre, from the same start', () => {
    const settings = dspPresetSettings('lofi', current);
    if (!settings) {
      throw new Error('No lofi preset');
    }
    const preset = buildSmartPreset({
      current,
      start: { settings, curve: dspPresetCurve('lofi') },
      gainAt: curveGainDb,
      figures: figures(),
    });
    expect(preset.settings.knobEq.enabled).toBe(false);
  });
});
