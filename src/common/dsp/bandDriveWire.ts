/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IEqBandSettings } from './chainSettings';

/**
 * Each band's own Saturation on the rack's line: DRIV, schema, the band
 * count, then one amount for each of the line's bands in their order, 0 to
 * 1 (`FEQ_CHAIN_BAND_DRIVE_*` in `chain.h`). After the knob EQ's trailer,
 * before the preset's curve, and written only while a band that is on has
 * some, so every rack without it is the line it always was. An engine before
 * 1.37 refuses the line whole, so the app takes the trailer off for one
 * (`ENGINE_BAND_DRIVE_SINCE`), and the bands play undriven there.
 *
 * A trailer rather than an eighth word a band: a band's words are read by
 * every engine at fixed places, and one more would move every band after
 * the first into something that still decodes.
 */
export const CHAIN_BAND_DRIVE_TAG = 1146243414; // ASCII DRIV
export const CHAIN_BAND_DRIVE_SCHEMA = 1;
/** Tag, schema and band count. */
export const CHAIN_BAND_DRIVE_HEADER = 3;

/** A band's drive as the line carries it: none where it has none. */
const driveOf = (band: IEqBandSettings): number => band.drive ?? 0;

/** Whether the line needs the trailer: a band that is on, driven. */
export const hasDrivenBand = (bands: readonly IEqBandSettings[]): boolean =>
  bands.some((band) => band.enabled && driveOf(band) > 0);

export const bandDriveTrailer = (
  bands: readonly IEqBandSettings[],
): number[] => [
  CHAIN_BAND_DRIVE_TAG,
  CHAIN_BAND_DRIVE_SCHEMA,
  bands.length,
  ...bands.map(driveOf),
];

/** How long the trailer at `at` is, as its band count says. */
export const bandDriveTrailerLength = (
  values: readonly number[],
  at: number,
): number => CHAIN_BAND_DRIVE_HEADER + (values[at + 2] ?? 0);

/**
 * Whether a well-formed trailer for `bandCount` bands stands at `at`, as the
 * engine reads one: its count the line's, every amount from none to all.
 */
export const isBandDriveTrailer = (
  values: readonly number[],
  at: number,
  bandCount: number,
): boolean => {
  if (
    values[at] !== CHAIN_BAND_DRIVE_TAG ||
    values[at + 1] !== CHAIN_BAND_DRIVE_SCHEMA ||
    values[at + 2] !== bandCount ||
    values.length < at + CHAIN_BAND_DRIVE_HEADER + bandCount
  ) {
    return false;
  }
  for (let band = 0; band < bandCount; band += 1) {
    const amount = values[at + CHAIN_BAND_DRIVE_HEADER + band];
    if (!(amount >= 0 && amount <= 1)) {
      return false;
    }
  }
  return true;
};
