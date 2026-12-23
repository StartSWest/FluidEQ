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

let source: IDeviceSource | undefined;
let kept = new Map<string, Promise<IDevicePiece>>();
/** Pieces that broke this session: their pages stay FluidEQ's own. */
let broken = new Set<string>();
const listeners = new Set<() => void>();
const announce = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** The worn theme's devices, or none: the drawer's to call (`wornLooks.ts`). */
export const setWornDevices = (next: IDeviceSource | undefined) => {
  if (next?.key === source?.key) {
    return;
  }
  source = next;
  kept = new Map();
  broken = new Set();
  announce();
};

/** A piece that failed is not tried again until another theme is worn. */
export const leaveDevice = (piece: string, why: string) => {
  // eslint-disable-next-line no-console -- the page falls back without a word, so this is the only trace of why
  console.error(`The theme's device for ${piece} was left out: ${why}`);
  broken.add(piece);
  announce();
};

const pieceOf = (piece: string): Promise<IDevicePiece> | undefined => {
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
  piece: string | undefined,
): IDevicePiece | undefined => {
  const read = useSyncExternalStore(subscribe, () =>
    piece === undefined ? undefined : pieceOf(piece),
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
        leaveDevice(piece, String(error));
      }
    };
    wait();
    return () => abort.abort();
  }, [piece, read]);
  return here && here.read === read ? here.piece : undefined;
};
