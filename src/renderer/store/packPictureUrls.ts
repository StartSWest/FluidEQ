/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ILookPack } from '../../common/lookPack';

/**
 * A DRAWN PACK'S PICTURES AS SHORT ADDRESSES (`blob:`), one per picture,
 * made once and shared by every sheet and element that draws the pack.
 *
 * A pack brings its pictures as base64 data (`lookPack.ts`), and the sheets
 * used to carry that data itself. Saddle leather's 250 KB leather was in its
 * theme plate's sheet twice, its rack skin's twice, and through the plate's
 * variables in the title bar's and the transport bar's backgrounds: 1.7 MB
 * of style text for one theme. Every style recalculation of an element that
 * draws such a variable resolves and parses the whole string again: one
 * class change on either bar measured 2.5 ms with the theme worn against
 * 0.08 ms with the window's own look, the same with its pictures left out
 * (2026-12-15, headless, 2560x1392). An address is a few dozen characters;
 * the browser decodes the picture once, as it did the data.
 *
 * Held by count: each sheet or element that draws a pack takes it and gives
 * it back when it stops, and the last to give it back lets the pictures go.
 * A new version of a pack is a new set of addresses, so a sheet written for
 * it never points at the old pictures.
 */

interface IHeld {
  urls: Record<string, string>;
  users: number;
}

const held = new Map<string, IHeld>();

const keyOf = (pack: Pick<ILookPack, 'id' | 'version'>) =>
  `${pack.id}@${pack.version}`;

/** The picture's bytes, from the data the pack reader let through (`data:image/(webp|png);base64,`). */
const blobOf = (data: string): Blob => {
  const comma = data.indexOf(',');
  const type = data.slice('data:'.length, data.indexOf(';'));
  const text = atob(data.slice(comma + 1));
  const bytes = new Uint8Array(text.length);
  for (let index = 0; index < text.length; index += 1) {
    bytes[index] = text.charCodeAt(index);
  }
  return new Blob([bytes], { type });
};

/**
 * Where the page can make no address for a blob (the test runner's
 * document has none), the data is its own address, as it was before.
 */
const canAddress = () =>
  typeof URL.createObjectURL === 'function' &&
  typeof URL.revokeObjectURL === 'function';

/**
 * The pack's pictures by name, as addresses, held until the returned
 * `release` is called (once; a second call does nothing).
 */
export const takePackPictures = (
  pack: Pick<ILookPack, 'id' | 'version' | 'pictures'>,
): { urls: Record<string, string>; release: () => void } => {
  if (!canAddress()) {
    return { urls: pack.pictures, release: () => undefined };
  }
  const key = keyOf(pack);
  let entry = held.get(key);
  if (!entry) {
    const urls: Record<string, string> = {};
    Object.entries(pack.pictures).forEach(([name, data]) => {
      urls[name] = URL.createObjectURL(blobOf(data));
    });
    entry = { urls, users: 0 };
    held.set(key, entry);
  }
  entry.users += 1;
  const taken = entry;
  let released = false;
  return {
    urls: taken.urls,
    release: () => {
      if (released) {
        return;
      }
      released = true;
      taken.users -= 1;
      if (taken.users === 0 && held.get(key) === taken) {
        held.delete(key);
        Object.values(taken.urls).forEach((url) => URL.revokeObjectURL(url));
      }
    },
  };
};

/**
 * The addresses of a pack somebody holds now, without taking it: for an
 * element drawn only while a sheet of the same pack is on the document
 * (the theme's name in the title bar, under its frame's sheet).
 */
export const heldPackPictures = (
  pack: Pick<ILookPack, 'id' | 'version' | 'pictures'>,
): Record<string, string> | undefined =>
  canAddress() ? held.get(keyOf(pack))?.urls : pack.pictures;
