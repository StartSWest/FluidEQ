/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect } from 'react';
import type { IRoomSettings } from '../../../common/dsp/chain';
import type { IRoomLive } from '../useRoomLive';
import { readRoomsAgain, useIsRoomGone } from './ownRoomsStore';

/**
 * What the Room is doing, with a room that is gone told from a Room that is
 * off. Main writes the rack with the Room off when it finds no file for the
 * room (`writeRoomRecording`), so that the rest of the rack plays: the engine
 * can then only say "off", over a switch that is on.
 *
 * The engine also says "off" for the moment between the switch and the rack
 * it brings, so its word alone is not enough: the list is asked for again, and
 * the room has to be missing from it.
 */
const useMissingRoom = (live: IRoomLive, room: IRoomSettings): IRoomLive => {
  const { enabled, recording } = room;
  const isGone = useIsRoomGone(recording);
  const isUnplayed = enabled && recording !== 0 && live.state === 'off';
  useEffect(() => {
    if (isUnplayed) {
      readRoomsAgain();
    }
  }, [isUnplayed, recording]);
  return isUnplayed && isGone ? { ...live, state: 'no-recording' } : live;
};

export default useMissingRoom;
