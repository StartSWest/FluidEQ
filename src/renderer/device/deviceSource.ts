/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { readLookFrame } from '../../common/lookFrame';
import type { ILookPack } from '../../common/lookPack';
import {
  expectWornDevices,
  setWornDevices,
  type TDeviceSlot,
} from './wornDevices';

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
  const key = `${id}@${version}`;
  expectWornDevices(slot, key);
  const bridge = window.electron?.ipcRenderer;
  let pieces: readonly string[] = [];
  try {
    pieces = (await bridge?.getLookDevices?.(id)) ?? [];
  } catch (error) {
    // eslint-disable-next-line no-console -- every page falls back to FluidEQ's own without a word, so this is the only trace of why
    console.error(`What devices ${id} brings could not be read`, error);
  }
  if (mine.signal.aborted) {
    return;
  }
  setWornDevices(slot, {
    key,
    pieces: new Set(pieces),
    read: async (piece) => {
      const read = await bridge.readLookDevice(id, piece);
      if (!read) {
        throw new Error(`${id} has no file for ${piece}`);
      }
      const { code, pictures, framePictures } = read;
      const frame = readLookFrame(read.frame, piece);
      return {
        code,
        pictures,
        frame,
        frameImage: frame?.picture && framePictures?.[frame.picture.name],
      };
    },
  });
};
