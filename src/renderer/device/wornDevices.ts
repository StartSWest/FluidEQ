/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useState, useSyncExternalStore } from 'react';
import type { IDevicePiece } from './devicePiece';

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

interface IWorn {
  source?: IDeviceSource;
  kept: Map<string, Promise<IDevicePiece>>;
  /** Pieces that broke while this was worn: their pages stay FluidEQ's own. */
  broken: Set<string>;
}

const bare = (source?: IDeviceSource): IWorn => ({
  source,
  kept: new Map(),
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

/** The devices worn there, or none: the drawer's to call (`wornLooks.ts`). */
export const setWornDevices = (
  slot: TDeviceSlot,
  next: IDeviceSource | undefined,
) => {
  if (next?.key === worn[slot].source?.key) {
    return;
  }
  worn[slot] = bare(next);
  announce();
};

/** A piece that failed is not tried again until something else is worn. */
export const leaveDevice = (slot: TDeviceSlot, piece: string, why: string) => {
  // eslint-disable-next-line no-console -- the page falls back without a word, so this is the only trace of why
  console.error(`The theme's device for ${piece} was left out: ${why}`);
  worn[slot].broken.add(piece);
  announce();
};

const pieceOf = (
  slot: TDeviceSlot,
  piece: string,
): Promise<IDevicePiece> | undefined => {
  const { source, kept, broken } = worn[slot];
  if (!source?.pieces.has(piece) || broken.has(piece)) {
    return undefined;
  }
  let read = kept.get(piece);
  if (!read) {
    read = source.read(piece);
    kept.set(piece, read);
  }
  return read;
};

/** The device for a page: none, on its way, or here. */
export const useWornDevice = (
  slot: TDeviceSlot,
  piece: string | undefined,
): IDevicePiece | undefined => {
  const read = useSyncExternalStore(subscribe, () =>
    piece === undefined ? undefined : pieceOf(slot, piece),
  );
  const [here, setHere] = useState<{
    read: Promise<IDevicePiece>;
    piece: IDevicePiece;
  }>();
  useEffect(() => {
    if (!read || piece === undefined) {
      return undefined;
    }
    const abort = new AbortController();
    const wait = async () => {
      try {
        const arrived = await read;
        if (!abort.signal.aborted) {
          setHere({ read, piece: arrived });
        }
      } catch (error) {
        leaveDevice(slot, piece, String(error));
      }
    };
    wait();
    return () => abort.abort();
  }, [piece, read, slot]);
  return here && here.read === read ? here.piece : undefined;
};
