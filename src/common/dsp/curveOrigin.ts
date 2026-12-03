/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IVoicingSettings } from '../constants';
import type { IEqSettings } from './chain';
import { getTFCoefficients, gainAtFrequency } from '../response';
import { getVoicingFilters } from '../voicing';
import { gameCurveOfVoicing, gameCurveVoicing } from './gameCurves';
import {
  dspPresetVoicing,
  dspVoicingCurve,
  dspVoicingPresetId,
} from './presetVoicing';

/*
 * The Curve filter (Ivan, 2026-12-02, "One Curve filter"): the Preset layer a
 * pick sends, shown and edited as a filter of its own on the DSP page and in
 * the Gaming Lab. These read the layer the way the card draws it.
 */

/**
 * The curve a Preset layer plays, at full strength: the Strength is the
 * card's own dial, never baked into the bands it edits. Undefined for any
 * other voicing, and for a layer with no band left.
 */
export const editableCurve = (
  voicing: IVoicingSettings | undefined,
): IEqSettings | undefined =>
  voicing === undefined
    ? undefined
    : dspVoicingCurve({ ...voicing, intensity: 1 });

/**
 * The curve a Preset layer came with: a game curve's own table, or the
 * preset its id names, through `resolvePreset` (the catalogue the window
 * holds, saved chains included). Read back through the layer exactly as a
 * pick writes it, so a curve nobody touched compares equal band for band.
 */
export const originCurve = (
  voicing: IVoicingSettings | undefined,
  resolvePreset: (id: string) => IEqSettings | undefined,
): IEqSettings | undefined => {
  const id = dspVoicingPresetId(voicing);
  if (id === undefined) {
    return undefined;
  }
  const game = gameCurveVoicing(id);
  if (game) {
    return editableCurve(game);
  }
  const curve = resolvePreset(id);
  return curve ? editableCurve(dspPresetVoicing(id, curve)) : undefined;
};

/** Hundredths of a decibel or a hertz: what the writer rounds a band to. */
const NEAR = 0.005;

const near = (a: number, b: number) => Math.abs(a - b) <= NEAR;

/** Whether two curves play the same bands, in the same order. */
export const sameCurve = (a: IEqSettings, b: IEqSettings): boolean =>
  a.bands.length === b.bands.length &&
  a.bands.every((band, index) => {
    const other = b.bands[index];
    return (
      band.type === other.type &&
      band.enabled === other.enabled &&
      near(band.frequency, other.frequency) &&
      near(band.gainDb, other.gainDb) &&
      near(band.quality, other.quality)
    );
  });

/**
 * The fifteen frequencies of the canonical rack a game curve's table is
 * given at (`gameCurves.ts`), which a curve's small drawing samples it at
 * (`GamingProfileCurve`).
 */
export const CANONICAL_BAND_HZ: readonly number[] = [
  32, 50, 80, 125, 200, 315, 500, 800, 1250, 2000, 3150, 5000, 8000, 12500,
  16000,
];

/**
 * What a Preset layer does at each of `CANONICAL_BAND_HZ`, at the strength it
 * plays at, for a game's page to draw while its sound is off. A game curve
 * nobody has changed is its table, so the page and the profile's card draw
 * it alike; anything else — a curve tuned in the Lab, a game's own bands
 * moved into one (`gameCurveFold.ts`), a chain's curve — is its bands'
 * response. Undefined for any other voicing.
 */
export const curveGainsOf = (
  voicing: IVoicingSettings | undefined,
): number[] | undefined => {
  const id = dspVoicingPresetId(voicing);
  if (voicing === undefined || id === undefined) {
    return undefined;
  }
  const game = gameCurveOfVoicing(id);
  const table = game && gameCurveVoicing(id);
  const playing = editableCurve(voicing);
  const tableCurve = table && editableCurve(table);
  if (
    game &&
    playing &&
    tableCurve &&
    voicing.intensity === 1 &&
    sameCurve(playing, tableCurve)
  ) {
    return [...game.gains];
  }
  const coefficients = getVoicingFilters(voicing).map((filter) =>
    getTFCoefficients(filter),
  );
  return CANONICAL_BAND_HZ.map(
    (hz) =>
      Math.round(
        coefficients.reduce((sum, c) => sum + gainAtFrequency(hz, c), 0) * 100,
      ) / 100,
  );
};
