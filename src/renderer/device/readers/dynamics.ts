/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IDynamicsMark } from '../../dsp/dynamicsLive';
import type { IDynamicsBus } from '../../dsp/useDynamicsLive';
import type { TDeviceReader } from '../deviceDesk';
import type { TDeviceReading } from '../devicePiece';

/**
 * Dynamics' readings for a device: the card's own (`useDynamicsLive`), which
 * reads the engine once a frame whether a theme draws the page or not. Each
 * band's place on its curve with the marks behind it, how far it was held and
 * lifted lately, and what it does said slowly enough to be read.
 */

/** The bands by the names a device's hands and readings have for them. */
export const DYNAMICS_BAND_IDS = ['low', 'mid', 'high'] as const;

const trailOf = (
  trail: readonly IDynamicsMark[] | undefined,
  name: keyof IDynamicsMark,
): Float32Array => Float32Array.from(trail ?? [], (mark) => mark[name]);

const startDynamicsReader = (bus: IDynamicsBus): TDeviceReader => {
  return () => {
    const frame = bus.last();
    const readings: Record<string, TDeviceReading> = {};
    DYNAMICS_BAND_IDS.forEach((id, index) => {
      const band = frame?.bands[index];
      readings[`${id}.level`] = band?.now?.levelDb ?? NaN;
      readings[`${id}.gain`] = band?.now?.gainDb ?? NaN;
      readings[`${id}.said`] = frame?.said[index]?.now?.gainDb ?? NaN;
      readings[`${id}.lowest`] = band?.lowestDb ?? 0;
      readings[`${id}.highest`] = band?.highestDb ?? 0;
      readings[`${id}.trailLevel`] = trailOf(band?.trail, 'levelDb');
      readings[`${id}.trailGain`] = trailOf(band?.trail, 'gainDb');
    });
    return readings;
  };
};

export default startDynamicsReader;
