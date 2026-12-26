/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IMarkNode } from './deviceMarkup';
import type { TDevicePictures } from './devicePaint';

/**
 * A device's pictures, opened as a drawing names them. A piece brings those of
 * both its windows and of every state it can be in, and an open picture weighs
 * four bytes a pixel whatever its file did: all of them at once were 14 to 30
 * MB for each device on the page, half of it for the window that was not there.
 */

export interface IDevicePictures {
  /** Those that are open, by the name a drawing gives them. */
  open: TDevicePictures;
  /**
   * Opens what `names` still lacks: something to wait for, or nothing. A name
   * the piece brought no file for is passed over, and is not painted.
   */
  bring: (names: ReadonlySet<string>) => Promise<unknown> | undefined;
  /** Lets go of every one: the next drawing is another window's. */
  shed: () => void;
}

/** The pictures these marks name. */
export const picturesNamed = (
  nodes: readonly IMarkNode[],
  into: Set<string> = new Set(),
): Set<string> => {
  nodes.forEach(({ tag, at, kids }) => {
    if (tag === 'image' && at.href) {
      into.add(at.href);
    }
    picturesNamed(kids, into);
  });
  return into;
};

export const createDevicePictures = (
  given: Readonly<Record<string, ArrayBuffer>>,
): IDevicePictures => {
  const files = new Map(
    Object.entries(given).map(([name, bytes]) => [
      `parts/${name}`,
      new Blob([bytes]),
    ]),
  );
  const open = new Map<string, ImageBitmap>();
  return {
    open,
    bring: (names) => {
      const missing = [...names].flatMap((name) => {
        const file = open.has(name) ? undefined : files.get(name);
        return file ? [{ name, file }] : [];
      });
      return missing.length === 0
        ? undefined
        : Promise.all(
            missing.map(async ({ name, file }) => {
              open.set(name, await createImageBitmap(file));
            }),
          );
    },
    shed: () => {
      open.forEach((picture) => picture.close());
      open.clear();
    },
  };
};
