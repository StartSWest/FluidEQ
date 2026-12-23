/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ILookPack } from '../../common/lookPack';
import { setWornDevices, type TDeviceSlot } from './wornDevices';

/**
 * Asks main which pages a worn theme has a device for, and hands them to the
 * pages (`wornDevices.ts`). The files are main's: a device is code, and the
 * window plays only what main has checked.
 */

const asked: Partial<Record<TDeviceSlot, AbortController>> = {};

export const wearDevicesOf = async (
  slot: TDeviceSlot,
  pack: ILookPack | undefined,
) => {
  asked[slot]?.abort();
  if (!pack) {
    setWornDevices(slot, undefined);
    return;
  }
  const mine = new AbortController();
  asked[slot] = mine;
  const { id, version } = pack;
  const bridge = window.electron?.ipcRenderer;
  const pieces = (await bridge?.getLookDevices?.(id)) ?? [];
  if (mine.signal.aborted) {
    return;
  }
  setWornDevices(
    slot,
    pieces.length === 0
      ? undefined
      : {
          key: `${id}@${version}`,
          pieces: new Set(pieces),
          read: async (piece) => {
            const read = await bridge.readLookDevice(id, piece);
            if (!read) {
              throw new Error(`${id} has no file for ${piece}`);
            }
            return read;
          },
        },
  );
};
