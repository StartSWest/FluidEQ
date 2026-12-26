/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IShownChannels } from '../../audio/channelReader';
import { LEVEL_FLOOR_DB } from '../../graph/outputLevel';
import type { TDeviceReader } from '../deviceDesk';
import createChannelLevels from './channelLevels';
import {
  createFrameClock,
  createFrontLevels,
  type IFrontSound,
} from './frontLevels';

/**
 * The output meter in the left column, for a device, and the one under the
 * sound panel's cards: there, while there are channels to show in place of
 * left and right, `channels` and `channelPeaks` with them.
 */
const startFrontColumnReader = (sound: IFrontSound): TDeviceReader => {
  const since = createFrameClock();
  const levels = createFrontLevels();
  let shown: IShownChannels | undefined;
  let advance: ReturnType<typeof createChannelLevels> | undefined;
  return (now) => {
    const elapsedMs = since(now);
    const sides = levels(now, elapsedMs, sound.frame(), sound.published());
    const next = sound.channels?.();
    if (shown !== next) {
      shown = next;
      advance = next && createChannelLevels(next);
    }
    return {
      ...sides,
      ...advance?.(
        elapsedMs,
        sides.rms.some((level) => level > LEVEL_FLOOR_DB),
      ),
    };
  };
};

export default startFrontColumnReader;
