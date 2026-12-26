/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { readLookFrame } from '../../common/lookFrame';
import type { ILookPack } from '../../common/lookPack';
import {
  DEVICE_SLOTS,
  expectWornDevices,
  setWornDevices,
  standInForDevices,
  wearDevicesAhead,
  type IDeviceSource,
  type TDeviceSlot,
} from './wornDevices';

/**
 * Asks main which pages a worn look has a device for, and hands them to the
 * pages (`wornDevices.ts`). The files are main's: a device is code, and the
 * window plays only what main has checked.
 */

let isHeeding = false;
/** Main says when a look being worn has to be fetched first. */
const heedAway = () => {
  const { onLookDevicesAway } = window.electron?.ipcRenderer ?? {};
  if (!isHeeding && onLookDevicesAway) {
    isHeeding = true;
    onLookDevicesAway((id) =>
      DEVICE_SLOTS.forEach((slot) => standInForDevices(slot, id)),
    );
  }
};

/** A look and its version: what its devices are known by. */
export const deviceKeyOf = ({ id, version }: ILookPack) => `${id}@${version}`;

/** The pages a look has a device for, and how each is read. */
export const deviceSourceOf = async (
  pack: ILookPack,
): Promise<IDeviceSource> => {
  const { id } = pack;
  const bridge = window.electron?.ipcRenderer;
  let pieces: readonly string[] = [];
  try {
    pieces = (await bridge?.getLookDevices?.(id)) ?? [];
  } catch (error) {
    // eslint-disable-next-line no-console -- every page falls back to FluidEQ's own without a word, so this is the only trace of why
    console.error(`What devices ${id} brings could not be read`, error);
  }
  return {
    key: deviceKeyOf(pack),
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
  };
};

/** What each place wears, and how to stop listening for its list. */
const asked: Partial<
  Record<TDeviceSlot, { key: string; list: AbortController }>
> = {};

export const wearDevicesOf = async (
  slot: TDeviceSlot,
  pack: ILookPack | undefined,
) => {
  const key = pack && deviceKeyOf(pack);
  // A theme goes on control by control, and the places are told at each: the
  // look they already wear is asked for once.
  if (asked[slot]?.key === key) {
    return;
  }
  const before = asked[slot];
  before?.list.abort();
  if (!pack || !key) {
    delete asked[slot];
    setWornDevices(slot, undefined);
    return;
  }
  const mine = new AbortController();
  asked[slot] = { key, list: mine };
  // Read while the look before it was worn: nothing of it is still to come.
  if (wearDevicesAhead(slot, key)) {
    return;
  }
  const { id } = pack;
  const bridge = window.electron?.ipcRenderer;
  heedAway();
  if (before?.key.startsWith(`${id}@`)) {
    // A new version of the look worn here: the last one's drawings stay until
    // all of this one's have come.
    await bridge?.bringLookDevices?.(id).catch(() => 'part');
    if (mine.signal.aborted) {
      return;
    }
  } else {
    expectWornDevices(slot, key);
  }
  const source = await deviceSourceOf(pack);
  if (!mine.signal.aborted) {
    setWornDevices(slot, source);
  }
};
