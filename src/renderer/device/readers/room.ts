/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createMeterFall } from '../../dsp/steadyReading';
import { readDspPeak } from '../../dsp/store';
import type { TRoomLive } from '../../dsp/useRoomLive';
import type { TDeviceReader } from '../deviceDesk';

/**
 * The Room's readings for a device: what the engine makes of the stream, and
 * how loud what passes is, 0 at -48 dBFS and 1 at full scale: up at once with
 * the sound and down as the Normalizer's bars go down, so that a picture made
 * of many lights and sizes breathes with the music and never flickers with it.
 */

const FLOOR_DB = -48;
/** At the 60 dB a second it had, every beat emptied the whole picture. */
const FALL_DB_PER_SECOND = 26;

const startRoomReader = (stateNow: () => TRoomLive): TDeviceReader => {
  const fall = createMeterFall(FALL_DB_PER_SECOND);
  return (now, isPlaying) => {
    const peak = isPlaying ? readDspPeak() : 0;
    const shownDb = fall.step(now, 20 * Math.log10(Math.max(peak, 1e-6)));
    const loud = Math.min(1, Math.max(0, 1 - shownDb / FLOOR_DB));
    return { state: stateNow(), loud };
  };
};

export default startRoomReader;
