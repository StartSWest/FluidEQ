/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** Every processor-local profile must be exactly what the engine accepts. */
import { DSP_DEFAULTS, clampDspSettings } from '../../../common/dsp/chain';
import {
  DENOISE_PRESET_BY_ID,
  DENOISE_PRESETS,
  denoisePresetSettings,
  isDenoisePresetId,
} from '../../../common/dsp/denoisePresets';
import {
  DIMENSION_PRESETS,
  dimensionPresetSettings,
  isDimensionPresetId,
} from '../../../common/dsp/dimensionPresets';
import {
  EXCITER_PRESETS,
  exciterPresetSettings,
  isExciterPresetId,
} from '../../../common/dsp/exciterPresets';
import {
  MAXIMIZER_PRESETS,
  isMaximizerPresetId,
  maximizerPresetSettings,
} from '../../../common/dsp/maximizerPresets';

describe('denoise profiles', () => {
  it('every one survives the engine clamp unchanged', () => {
    DENOISE_PRESETS.forEach((preset) => {
      expect(isDenoisePresetId(preset.id)).toBe(true);
      const live = denoisePresetSettings(preset.id as never, true);
      const clamped = clampDspSettings({
        ...DSP_DEFAULTS,
        denoise: live,
      }).denoise;
      expect({ id: preset.id, clamped }).toEqual({
        id: preset.id,
        clamped: live,
      });
    });
  });

  /** General cleanup is spectral only; destructive repairs are opt-in. */
  it('never combines hum or click repair into a general profile', () => {
    DENOISE_PRESETS.filter((preset) => preset.group !== 'repair').forEach(
      (preset) => {
        expect({
          id: preset.id,
          hum: preset.settings.hum.enabled,
          click: preset.settings.click.enabled,
          voice: preset.settings.voice.enabled,
        }).toEqual({
          id: preset.id,
          hum: false,
          click: false,
          voice: false,
        });
      },
    );
  });

  // The depth is the floor dial's: the strength only says how much of it is
  // reached (`denoisePresets.ts`). The strength was held to 0.35 while the
  // floor read music as noise, and Strong then took out 3.4 dB of the 12 it
  // promised; no profile goes past -12.
  it('keeps spectral reduction within a -12 dB floor', () => {
    DENOISE_PRESETS.filter((preset) => preset.settings.hiss.enabled).forEach(
      (preset) => {
        expect({ id: preset.id, amount: preset.settings.hiss.amount }).toEqual({
          id: preset.id,
          amount: expect.any(Number),
        });
        expect(preset.settings.hiss.amount).toBeGreaterThan(0);
        expect(preset.settings.hiss.amount).toBeLessThanOrEqual(1);
        expect(preset.settings.hiss.floorDb).toBeGreaterThanOrEqual(-12);
      },
    );
  });

  it('starts the stage at the Default profile', () => {
    expect(DSP_DEFAULTS.denoise.hiss).toEqual(
      DENOISE_PRESET_BY_ID.default.settings.hiss,
    );
  });
});

describe('exciter profiles', () => {
  it('every one survives the engine clamp unchanged', () => {
    EXCITER_PRESETS.forEach((preset) => {
      expect(isExciterPresetId(preset.id)).toBe(true);
      const live = exciterPresetSettings(preset.id as never, true);
      const clamped = clampDspSettings({
        ...DSP_DEFAULTS,
        exciter: live,
      }).exciter;
      expect({ id: preset.id, clamped }).toEqual({
        id: preset.id,
        clamped: live,
      });
    });
  });
});

describe('maximizer profiles', () => {
  it('every one survives the engine clamp unchanged', () => {
    MAXIMIZER_PRESETS.forEach((preset) => {
      expect(isMaximizerPresetId(preset.id)).toBe(true);
      const live = maximizerPresetSettings(preset.id as never, true);
      const clamped = clampDspSettings({
        ...DSP_DEFAULTS,
        maximizer: live,
      }).maximizer;
      expect({ id: preset.id, clamped }).toEqual({
        id: preset.id,
        clamped: live,
      });
    });
  });

  /** Drive is what makes this stage a maximizer; a catalogue of zeroes is a
   * catalogue of limiters wearing the name. */
  it('at least one profile actually drives the ceiling', () => {
    const driven = MAXIMIZER_PRESETS.filter(
      (preset) => preset.settings.driveDb > 0,
    );
    expect(driven.length).toBeGreaterThan(0);
  });
});

describe('dimension profiles', () => {
  it('every one survives the engine clamp unchanged', () => {
    DIMENSION_PRESETS.forEach((preset) => {
      expect(isDimensionPresetId(preset.id)).toBe(true);
      const live = dimensionPresetSettings(preset.id as never, true);
      const clamped = clampDspSettings({
        ...DSP_DEFAULTS,
        dimension: live,
      }).dimension;
      expect({ id: preset.id, clamped }).toEqual({
        id: preset.id,
        clamped: live,
      });
    });
  });

  /**
   * Bass is never widened by any profile.
   *
   * The processor clamps it anyway, so this is about the catalogue rather than
   * the engine: a profile asking for something the engine refuses is a profile
   * that does not sound like its own numbers.
   */
  it('no profile asks to widen the bass', () => {
    const asking = DIMENSION_PRESETS.filter(
      (preset) => preset.settings.lowWidth > 1,
    );
    expect(asking).toEqual([]);
  });
});
