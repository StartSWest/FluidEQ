/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useSyncExternalStore } from 'react';
import type { IDevicePiece } from './devicePiece';
import { readyFrameImage } from './frameImage';

/**
 * The devices the worn looks bring, page by page. A piece is fetched when
 * its page is first opened and kept while its look is worn: a theme's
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
 * Whose devices: the DSP page wears the DSP skin's, the window the theme's,
 * and the sliders, the title bar's wave and the left column those of the looks
 * their controls were chosen from (`store/wornDrawings.ts`). A listener may
 * wear a different one in each.
 */
export const DEVICE_SLOTS = [
  'rack',
  'theme',
  'sliders',
  'wave',
  'column',
  'meter',
] as const;
export type TDeviceSlot = (typeof DEVICE_SLOTS)[number];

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
  /** Its files are being fetched: FluidEQ's own stand there meanwhile. */
  isAway?: boolean;
  kept: Map<string, IDevicePiece | typeof COMING>;
  /** The pictures of its edge, one of each. */
  edges: Set<ArrayBuffer>;
  /** Pieces that broke while this was worn: their pages stay FluidEQ's own. */
  broken: Set<string>;
  /** Pieces being read, and those a page has asked for. */
  reading: Map<string, Promise<void>>;
  opened: Set<string>;
}

const bare = (key?: string, source?: IDeviceSource): IWorn => ({
  key,
  source,
  kept: new Map(),
  edges: new Set(),
  broken: new Set(),
  reading: new Map(),
  opened: new Set(),
});
const worn: Record<TDeviceSlot, IWorn> = {
  rack: bare(),
  theme: bare(),
  sliders: bare(),
  wave: bare(),
  column: bare(),
  meter: bare(),
};
/**
 * What a look that is about to go on has for each place, read while the one
 * before it is still worn (`store/lookRehearsal.ts`).
 */
const ahead: Partial<Record<TDeviceSlot, IWorn>> = {};
/** The pages open now, and how many ask: with or without a device today. */
const asking = new Map<TDeviceSlot, Map<string, number>>();
/** Where a piece is worn: a drawing on the page is known by its piece alone. */
const homes = new WeakMap<IDevicePiece, { slot: TDeviceSlot; piece: string }>();
const listeners = new Set<() => void>();
const announce = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** A look is worn there and main is being asked what it brings. */
export const expectWornDevices = (slot: TDeviceSlot, key: string) => {
  if (key === worn[slot].key) {
    return;
  }
  worn[slot] = bare(key);
  announce();
};

/**
 * What a look worn there draws with is not on this computer, which happens as
 * the app opens after its files were let go: a look is otherwise put on whole
 * (`store/lookDrawings.ts`). FluidEQ's own page stands there until they come:
 * left empty, the window had no power key and no sliders for as long as the
 * server took (Ivan, 2026-12-25).
 */
export const standInForDevices = (slot: TDeviceSlot, id: string) => {
  const now = worn[slot];
  if (now.key?.startsWith(`${id}@`) && !now.source && !now.isAway) {
    worn[slot] = { ...now, isAway: true };
    announce();
  }
};

/** The devices worn there, or none: the drawer's to call (`deviceSource.ts`). */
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

const breakPiece = (record: IWorn, piece: string, why: string) => {
  // eslint-disable-next-line no-console -- the page falls back without a word, so this is the only trace of why
  console.error(`The worn device for ${piece} was left out: ${why}`);
  record.broken.add(piece);
  announce();
};

/** A piece that failed is not tried again until something else is worn. */
export const leaveDevice = (slot: TDeviceSlot, piece: string, why: string) =>
  breakPiece(worn[slot], piece, why);

const deviceOf = (slot: TDeviceSlot, piece: string): TWornDevice => {
  const { key, source, isAway, kept, broken } = worn[slot];
  if (key === undefined || broken.has(piece)) {
    return undefined;
  }
  if (!source) {
    return isAway ? undefined : COMING;
  }
  return source.pieces.has(piece) ? (kept.get(piece) ?? COMING) : undefined;
};

const readDevice = async (
  slot: TDeviceSlot,
  asked: IWorn,
  piece: string,
  source: IDeviceSource,
) => {
  const { kept, edges } = asked;
  kept.set(piece, COMING);
  try {
    const read = await source.read(piece);
    const frameImage =
      read.frameImage && (await readyFrameImage(read.frameImage, edges));
    if (!kept.has(piece)) {
      return;
    }
    const whole = { ...read, frameImage };
    homes.set(whole, { slot, piece });
    kept.set(piece, whole);
    announce();
  } catch (error) {
    if (worn[slot] === asked || ahead[slot] === asked) {
      breakPiece(asked, piece, String(error));
    }
  }
};

const fetchDevice = (
  slot: TDeviceSlot,
  piece: string,
  record = worn[slot],
): Promise<void> => {
  const { source, kept, broken, reading } = record;
  const known = reading.get(piece);
  if (known) {
    // Passed by and come back to while its files were on their way.
    kept.set(piece, COMING);
    return known;
  }
  if (!source?.pieces.has(piece) || kept.has(piece) || broken.has(piece)) {
    return Promise.resolve();
  }
  const read = readDevice(slot, record, piece, source).finally(() =>
    reading.delete(piece),
  );
  reading.set(piece, read);
  return read;
};

/** Where a piece is worn, for a drawing that has only the piece. */
export const homeOfDevice = (piece: IDevicePiece) => homes.get(piece);

/**
 * Reads what a look to come has for the pages open now. Worn later by the
 * same key (`wearDevicesAhead`), they are there from its first frame.
 */
export const readDevicesAhead = async (
  slot: TDeviceSlot,
  source: IDeviceSource,
): Promise<void> => {
  const record = bare(source.key, source);
  ahead[slot] = record;
  await Promise.all(
    [...(asking.get(slot)?.keys() ?? [])].map((piece) =>
      fetchDevice(slot, piece, record),
    ),
  );
};

/** The piece a look to come has for a place, once it is read. */
export const deviceAhead = (
  slot: TDeviceSlot,
  piece: string,
): IDevicePiece | undefined => {
  const read = ahead[slot]?.kept.get(piece);
  return read === COMING ? undefined : read;
};

/** Wears what was read ahead of a look, whole and at once; whether any was. */
export const wearDevicesAhead = (slot: TDeviceSlot, key: string): boolean => {
  const record = ahead[slot];
  if (record?.key !== key) {
    return false;
  }
  if (worn[slot] !== record) {
    worn[slot] = record;
    announce();
  }
  return true;
};

/** What was read for a look that is on by now, or is not coming, is let go. */
export const dropDevicesAhead = () =>
  DEVICE_SLOTS.forEach((slot) => delete ahead[slot]);

/** The piece, fetched if it is not here yet; none if the theme has none. */
export const bringDevice = async (
  slot: TDeviceSlot,
  piece: string,
): Promise<IDevicePiece | undefined> => {
  await fetchDevice(slot, piece);
  const device = deviceOf(slot, piece);
  return device === COMING ? undefined : device;
};

const approached: Partial<Record<TDeviceSlot, string>> = {};

/**
 * The pointer is on the way to its page. The files are fetched, which is most
 * of what a first opening waits for; those of a page passed by are let go as
 * the pointer reaches another, or a hand moved down the list would leave every
 * filter's in memory.
 */
export const approachDevice = (slot: TDeviceSlot, piece: string) => {
  const { kept, opened } = worn[slot];
  const last = approached[slot];
  if (last !== undefined && last !== piece && !opened.has(last)) {
    kept.delete(last);
  }
  approached[slot] = piece;
  fetchDevice(slot, piece);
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
  useEffect(() => {
    if (piece === undefined) {
      return undefined;
    }
    const pages = asking.get(slot) ?? new Map<string, number>();
    asking.set(slot, pages);
    pages.set(piece, (pages.get(piece) ?? 0) + 1);
    return () => {
      const left = (pages.get(piece) ?? 1) - 1;
      if (left > 0) {
        pages.set(piece, left);
      } else {
        pages.delete(piece);
      }
    };
  }, [piece, slot]);
  // Asked again when main has said what the theme brings.
  useEffect(() => {
    if (piece !== undefined) {
      worn[slot].opened.add(piece);
      fetchDevice(slot, piece);
    }
  }, [piece, slot, source]);
  return device;
};
