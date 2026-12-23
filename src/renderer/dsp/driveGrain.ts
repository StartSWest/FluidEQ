/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { FilterTypeEnum } from '../../common/constants';
import type { IEqSettings } from '../../common/dsp/chain';

/**
 * Where on the graph Saturation drives, and how hard: 0 to 1 at `hz`.
 *
 * Harmonic colour has no response to plot, so the graph roughens its curve
 * where the drive works (`DspEqGraph`). The stage's dial drives the body of
 * the mix (`drive.h`: 40 Hz to 6 kHz), so its grain fades an octave past
 * either end; a band's own dial drives what the band shapes, so its grain
 * stands over the band: around a bell, notch or band-pass about as wide as
 * the band, under a low shelf or low-pass, over a high shelf or high-pass.
 * The loudest drive at a frequency is the one drawn there.
 */

/** The stage's region, as the engine drives it. */
const STAGE_LOW_HZ = 40;
const STAGE_HIGH_HZ = 6000;

/** 1 inside [low, high], easing to nothing over an octave outside it. */
const within = (hz: number, low: number, high: number): number => {
  const outside = Math.max(Math.log2(low / hz), Math.log2(hz / high), 0);
  return Math.exp(-((outside * 2) ** 2));
};

/** A band's share of its drive at `hz`, by its shape. */
const bandReach = (
  type: string,
  centre: number,
  quality: number,
  hz: number,
): number => {
  if (type === FilterTypeEnum.LSC || type === FilterTypeEnum.LPQ) {
    return within(hz, 0, centre);
  }
  if (type === FilterTypeEnum.HSC || type === FilterTypeEnum.HPQ) {
    return within(hz, centre, Infinity);
  }
  // A band-pass's width in octaves is about 1.4 / Q at its half-power edges.
  const halfWidth = 0.7 / Math.min(Math.max(quality, 0.3), 4);
  const octaves = Math.log2(hz / centre) / halfWidth;
  return Math.exp(-(octaves ** 2));
};

export const driveGrainAt = (eq: IEqSettings, hz: number): number => {
  let most = eq.fuzzAmount * within(hz, STAGE_LOW_HZ, STAGE_HIGH_HZ);
  eq.bands.forEach((band) => {
    const drive = band.drive ?? 0;
    if (band.enabled && drive > 0) {
      most = Math.max(
        most,
        drive * bandReach(band.type, band.frequency, band.quality, hz),
      );
    }
  });
  return Math.min(1, Math.max(0, most));
};

/**
 * How far the grain of that drive stands off the curve, 0 to 3.5. Eased in
 * over the first twentieth of a drive, so where nothing drives the line is
 * still.
 */
export const grainDepthAt = (eq: IEqSettings, hz: number): number => {
  const amount = driveGrainAt(eq, hz);
  return amount > 0 ? Math.min(1, amount * 20) + amount * 2.5 : 0;
};

/** Whether any of the rack's Saturation is turned up at all. */
export const isDriven = (eq: IEqSettings): boolean =>
  eq.fuzzAmount > 0 ||
  eq.bands.some((band) => band.enabled && (band.drive ?? 0) > 0);
