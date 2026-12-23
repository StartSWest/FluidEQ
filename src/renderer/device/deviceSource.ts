/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ILookPack } from '../../common/lookPack';
import { setWornDevices } from './wornDevices';

/**
 * Asks main which pages the worn skin has a device for, and hands them to the
 * pages (`wornDevices.ts`). The files are main's: a device is code, and the
 * window plays only what main has checked.
 */

let asked: AbortController | undefined;

export const wearDevicesOf = async (pack: ILookPack | undefined) => {
  asked?.abort();
  if (!pack) {
    setWornDevices(undefined);
    return;
  }
  const mine = new AbortController();
  asked = mine;
  const { id, version } = pack;
  const bridge = window.electron?.ipcRenderer;
  const pieces = (await bridge?.getLookDevices?.(id)) ?? [];
  if (mine.signal.aborted) {
    return;
  }
  setWornDevices(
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
