/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * THE PICTURES A WORN METER'S OR WAVE'S ART DRAWS WITH (`meterArt.ts`,
 * `waveArt.ts`), as images a canvas can draw: each decoded once, from the
 * data the pack's reader let through, and kept while its pack is worn. A
 * picture still decoding is not drawn yet, and its arrival asks the
 * instrument for a frame (`watchArtImages`), so nothing waits on a clock.
 *
 * A stencil (a scale's lettering) is cut once per colour it is printed in:
 * the picture's shape filled with the ink, on a canvas of its own.
 */

interface IHeld {
  image: HTMLImageElement;
  isReady: boolean;
  /** It did not decode, and will not: the file is damaged. */
  isBroken?: boolean;
}

const held = new Map<string, IHeld>();
const stencils = new Map<string, HTMLCanvasElement>();
const listeners = new Set<() => void>();

/** Asks to hear when a picture has decoded; returns how to stop. */
export const watchArtImages = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/**
 * The picture `name` of the pack keyed `pack`, decoded, or none yet. `data`
 * is the picture as the pack carries it.
 */
export const artImage = (
  pack: string,
  name: string,
  data: string | undefined,
): HTMLImageElement | undefined => {
  if (data === undefined || typeof Image === 'undefined') {
    return undefined;
  }
  const key = `${pack}/${name}`;
  const known = held.get(key);
  if (known) {
    return known.isReady ? known.image : undefined;
  }
  const image = new Image();
  const entry: IHeld = { image, isReady: false };
  held.set(key, entry);
  image.src = data;
  const decode = async () => {
    await image.decode();
    entry.isReady = true;
    listeners.forEach((listener) => listener());
  };
  decode().catch((error: unknown) => {
    entry.isBroken = true;
    listeners.forEach((listener) => listener());
    // eslint-disable-next-line no-console -- the one trace of a picture the instrument could not draw: the reader let only WebP and PNG data through, so this is a damaged file, and the rest of the drawing stands
    console.error(`artImages: ${key} did not decode`, error);
  });
  return undefined;
};

/** Whether a picture that was asked for turned out not to be one. */
export const isArtImageBroken = (pack: string, name: string): boolean =>
  held.get(`${pack}/${name}`)?.isBroken === true;

/** The picture's shape filled with `colour`, for a stencil printed in an ink. */
export const artStencil = (
  pack: string,
  name: string,
  data: string | undefined,
  colour: string,
): HTMLCanvasElement | undefined => {
  const image = artImage(pack, name, data);
  if (!image || typeof document === 'undefined') {
    return undefined;
  }
  const key = `${pack}/${name}@${colour}`;
  const known = stencils.get(key);
  if (known) {
    return known;
  }
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, image.naturalWidth);
  canvas.height = Math.max(1, image.naturalHeight);
  const context = canvas.getContext('2d');
  if (!context) {
    return undefined;
  }
  context.drawImage(image, 0, 0);
  context.globalCompositeOperation = 'source-in';
  context.fillStyle = colour;
  context.fillRect(0, 0, canvas.width, canvas.height);
  stencils.set(key, canvas);
  return canvas;
};

/**
 * Lets go of every pack's pictures but the ones worn now (`packs`): a pack
 * taken off takes its decoded pictures with it.
 */
export const keepArtImagesOf = (packs: readonly string[]) => {
  const keep = (key: string) =>
    packs.some((pack) => key.startsWith(`${pack}/`));
  [...held.keys()].forEach((key) => {
    if (!keep(key)) {
      held.delete(key);
    }
  });
  [...stencils.keys()].forEach((key) => {
    if (!keep(key)) {
      stencils.delete(key);
    }
  });
};
