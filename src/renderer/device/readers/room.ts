/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { readDspPeak } from '../../dsp/store';
import type { TRoomLive } from '../../dsp/useRoomLive';
import type { TDeviceReader } from '../deviceDesk';

/**
 * The Room's readings for a device: what the engine makes of the stream, and
 * how loud what passes is, 0 at -48 dBFS and 1 at full scale, falling as the
 * window's meters do so that the sound leaves the picture gently.
 */

const FLOOR_DB = -48;
/** The whole scale in eight tenths of a second. */
const FALL_PER_MS = 1 / 800;

const startRoomReader = (stateNow: () => TRoomLive): TDeviceReader => {
  let before = 0;
  let loud = 0;
  return (now, isPlaying) => {
    const peak = isPlaying ? readDspPeak() : 0;
    const level =
      peak > 0
        ? Math.min(1, Math.max(0, 1 - (20 * Math.log10(peak)) / FLOOR_DB))
        : 0;
    const fallen = before > 0 ? loud - (now - before) * FALL_PER_MS : 0;
    before = now;
    loud = Math.max(level, fallen, 0);
    return { state: stateNow(), loud };
  };
};

export default startRoomReader;
