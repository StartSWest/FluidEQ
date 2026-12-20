/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { spectrumU } from 'common/sceneGridCheck';
import {
  SPECTRUM_FULL_LOW_HZ,
  SPECTRUM_FULL_TEXELS,
  spectrumFullDataFor,
  spectrumFullTexelHz,
  type TSpectrumFullData,
} from 'common/sceneSpectrumFull';

/**
 * The Studio's made-up music and its parts on their own, across the whole
 * spectrum a scene hears (`common/sceneSpectrumFull.ts`), so the stage's
 * scene hears the same music past 20 Hz and 20 kHz as inside them.
 */

/**
 * The made-up music is played as at 48 kHz, the commonest output: measured,
 * it would stop at Nyquist, 24 kHz, and so does this. A scene the Studio
 * shows then meets the end of the measurement where a listener's graph
 * usually has it, and draws what it draws above it.
 */
export const MADE_UP_NYQUIST_HZ = 24000;

const MADE_UP_DATA: TSpectrumFullData = spectrumFullDataFor(
  SPECTRUM_FULL_LOW_HZ,
  MADE_UP_NYQUIST_HZ,
);

/** Each full texel's place along 20 Hz to 20 kHz, past its ends outside it. */
const BAND_PLACES = Float64Array.from(
  { length: SPECTRUM_FULL_TEXELS },
  (_, texel) => spectrumU(spectrumFullTexelHz(texel)),
);

/** The last full texel the made-up music carries. */
const LAST_MADE_UP = Math.round(MADE_UP_DATA[1] * SPECTRUM_FULL_TEXELS - 0.5);

/**
 * `out` holding the made-up music whose energy at a place along the band is
 * `energyAt` (0..1), from 10 Hz to its Nyquist and nothing above it; the
 * data it holds.
 */
export const fillMadeUpSpectrumFull = (
  out: Uint8Array,
  energyAt: (f: number) => number,
): TSpectrumFullData => {
  for (let texel = 0; texel < SPECTRUM_FULL_TEXELS; texel += 1) {
    out[texel] =
      texel <= LAST_MADE_UP
        ? Math.round(
            Math.min(1, Math.max(0, energyAt(BAND_PLACES[texel]))) * 255,
          )
        : 0;
  }
  return MADE_UP_DATA;
};

/**
 * `texels` with everything outside `fromHz` to `toHz` taken to silence, into
 * `out`: a part of the music on its own, as `uSpectrum` gets it. The data it
 * holds is the measurement's, unchanged - taken out is silence, not
 * unmeasured.
 */
export const soloSpectrumFull = (
  texels: Uint8Array,
  [fromHz, toHz]: readonly [number, number],
  out: Uint8Array,
): void => {
  for (let texel = 0; texel < SPECTRUM_FULL_TEXELS; texel += 1) {
    const hz = spectrumFullTexelHz(texel);
    out[texel] = hz >= fromHz && hz < toHz ? (texels[texel] ?? 0) : 0;
  }
};
