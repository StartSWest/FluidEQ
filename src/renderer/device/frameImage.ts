/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Where the picture of a theme's edge is painted from.
 *
 * Its address was made anew by every page that was opened, and the browser
 * reads and unpacks a new address in its own time: the page's drawing stood
 * there for a moment without its edge. It is made once for the theme, before a
 * page is told that its piece is here, and kept unpacked beside it.
 */
interface IFrameImage {
  address: string;
  /** Held, so that the unpacked picture stays in memory. */
  image: HTMLImageElement;
}

const ready = new WeakMap<ArrayBuffer, IFrameImage>();
// An address holds its bytes until it is given back: that is done when the
// pieces they came with are worn no more and gone.
const forgotten = new FinalizationRegistry<string>((address) =>
  URL.revokeObjectURL(address),
);

const isSame = (one: ArrayBuffer, other: ArrayBuffer) => {
  if (one.byteLength !== other.byteLength) {
    return false;
  }
  const a = new Uint8Array(one);
  const b = new Uint8Array(other);
  return a.every((byte, index) => byte === b[index]);
};

/**
 * Settles once the picture can be painted in the frame that asks for it, with
 * the bytes to know it by. Every page of a theme brings its own copy of the
 * one or two pictures the theme has: `known` are those already here, and a
 * copy of one of them is let go.
 */
export const readyFrameImage = async (
  bytes: ArrayBuffer,
  known: Set<ArrayBuffer>,
): Promise<ArrayBuffer> => {
  const same = [...known].find((other) => isSame(other, bytes));
  if (same) {
    return same;
  }
  const address = URL.createObjectURL(new Blob([bytes]));
  const image = new Image();
  image.src = address;
  await image.decode();
  ready.set(bytes, { address, image });
  forgotten.register(bytes, address);
  known.add(bytes);
  return bytes;
};

export const frameImageAddress = (
  bytes: ArrayBuffer | undefined,
): string | undefined => bytes && ready.get(bytes)?.address;
