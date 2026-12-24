/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useSyncExternalStore } from 'react';
import type { IDevicePiece } from './devicePiece';
import { readyFrameImage } from './frameImage';

/**
 * The devices the worn theme brings, page by page. A piece is fetched when
 * its page is first opened and kept while the theme is worn: a theme's
 * nineteen weigh several megabytes together, and most of them are never
 * looked at in one sitting.
 */

export interface IDeviceSource {
  /** Changes with the theme or its version: what was kept is then let go. */
  key: string;
  /** The pages it has a device for, by the piece's name (`maximizer`). */
  pieces: ReadonlySet<string>;
  read: (piece: string) => Promise<IDevicePiece>;
}

/**
 * Whose devices: the DSP page wears the DSP skin's, the window's frame and the
 * EQ page's sliders the theme's, and a listener may wear two different ones.
 */
export type TDeviceSlot = 'rack' | 'theme';

/**
 * On its way. The page keeps its place and draws nothing of FluidEQ's own: a
 * card put together to be taken away the next moment was work for nothing,
 * and was seen (Ivan, 2026-12-23: "it can't load the default first and then
 * put the other one, load straight away whatever theme it is").
 */
export const COMING = 'coming';
export type TWornDevice = IDevicePiece | typeof COMING | undefined;

interface IWorn {
  /** The theme and version it is about, from the moment they are asked for. */
  key?: string;
  /** None while main has not said yet which pages the theme has. */
  source?: IDeviceSource;
  kept: Map<string, IDevicePiece | typeof COMING>;
  /** The pictures of its edge, one of each. */
  edges: Set<ArrayBuffer>;
  /** Pieces that broke while this was worn: their pages stay FluidEQ's own. */
  broken: Set<string>;
}

const bare = (key?: string, source?: IDeviceSource): IWorn => ({
  key,
  source,
  kept: new Map(),
  edges: new Set(),
  broken: new Set(),
});
const worn: Record<TDeviceSlot, IWorn> = { rack: bare(), theme: bare() };
const listeners = new Set<() => void>();
const announce = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** A theme is worn there and main is being asked what it brings. */
export const expectWornDevices = (slot: TDeviceSlot, key: string) => {
  if (key === worn[slot].key) {
    return;
  }
  worn[slot] = bare(key);
  announce();
};

/** The devices worn there, or none: the drawer's to call (`wornLooks.ts`). */
export const setWornDevices = (
  slot: TDeviceSlot,
  next: IDeviceSource | undefined,
) => {
  const { key, source } = worn[slot];
  if (next?.key === key && (next === undefined || source !== undefined)) {
    return;
  }
  worn[slot] = bare(next?.key, next);
  announce();
};

/** A piece that failed is not tried again until something else is worn. */
export const leaveDevice = (slot: TDeviceSlot, piece: string, why: string) => {
  // eslint-disable-next-line no-console -- the page falls back without a word, so this is the only trace of why
  console.error(`The theme's device for ${piece} was left out: ${why}`);
  worn[slot].broken.add(piece);
  announce();
};

const deviceOf = (slot: TDeviceSlot, piece: string): TWornDevice => {
  const { key, source, kept, broken } = worn[slot];
  if (key === undefined || broken.has(piece)) {
    return undefined;
  }
  if (!source) {
    return COMING;
  }
  return source.pieces.has(piece) ? (kept.get(piece) ?? COMING) : undefined;
};

const fetchDevice = async (slot: TDeviceSlot, piece: string) => {
  const asked = worn[slot];
  const { source, kept, edges, broken } = asked;
  if (!source?.pieces.has(piece) || kept.has(piece) || broken.has(piece)) {
    return;
  }
  kept.set(piece, COMING);
  try {
    const read = await source.read(piece);
    const frameImage =
      read.frameImage && (await readyFrameImage(read.frameImage, edges));
    kept.set(piece, { ...read, frameImage });
    announce();
  } catch (error) {
    if (worn[slot] === asked) {
      leaveDevice(slot, piece, String(error));
    }
  }
};

/** The device for a page: none, on its way, or here. */
export const useWornDevice = (
  slot: TDeviceSlot,
  piece: string | undefined,
): TWornDevice => {
  const source = useSyncExternalStore(subscribe, () => worn[slot].source);
  const device = useSyncExternalStore(subscribe, () =>
    piece === undefined ? undefined : deviceOf(slot, piece),
  );
  // Asked again when main has said what the theme brings.
  useEffect(() => {
    if (piece !== undefined) {
      fetchDevice(slot, piece);
    }
  }, [piece, slot, source]);
  return device;
};
