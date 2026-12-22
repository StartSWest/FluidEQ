/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IWaveRecipe } from '../common/instrumentPack';
import type { IWaveStrip, TStripPicture } from '../common/waveStrip';
import { artImage, isArtImageBroken } from './store/artImages';
import type { IWornInstrument } from './store/wornInstruments';
import { keepCanvasPicture, takeCanvasEmptied } from './utils/canvasLoss';

/**
 * A STRIP'S PICTURES AT THE SIZE THEY ARE DRAWN. A pack's pictures are made
 * at three pixels a unit and the strip draws hundreds of small pieces of them
 * a frame: each is brought to the pane's own device pixels once, at full
 * quality, and the frames copy from that. Kept for the pack worn now, at the
 * sizes of the two panes that can stand on the page at once, the title bar's
 * and Help's: with one kept, each frame of the one threw away the other's.
 */

const PANES = 2;
const fitted = new Map<string, Map<string, HTMLCanvasElement>>();
/** As many device pixels as one fitted picture may take; the largest made is a thirtieth of it. */
const MOST_PIXELS = 4_000_000;

const fittedFor = (owner: string): Map<string, HTMLCanvasElement> => {
  const known = fitted.get(owner);
  if (known) {
    return known;
  }
  const made = new Map<string, HTMLCanvasElement>();
  fitted.set(owner, made);
  if (fitted.size > PANES) {
    const [oldest] = fitted.keys();
    fitted.delete(oldest);
  }
  return made;
};

/**
 * The worn wave's strip, or none where one of its pictures did not decode:
 * its layer would be missing for good, and the recipe has its art, and its
 * form, to draw.
 */
export const drawableStrip = (
  worn: IWornInstrument<IWaveRecipe>,
): IWaveStrip | undefined => {
  const { strip } = worn.recipe;
  const names = (strip?.layers ?? []).flatMap((layer) => {
    if (layer.kind === 'line') {
      return [];
    }
    const { picture } = layer;
    return typeof picture === 'string'
      ? [picture]
      : [picture.dark, picture.light];
  });
  return names.some((name) => isArtImageBroken(worn.pack, name))
    ? undefined
    : strip;
};

export interface IStripPictures {
  worn: IWornInstrument<IWaveRecipe>;
  isLight: boolean;
  /** Device pixels to one of the strip's units. */
  scale: number;
}

/**
 * The picture brought to `width` by `height` units, or none while it decodes.
 * `copies` lays it side by side that many times, so a slice can run past its
 * end.
 */
export const stripPicture = (
  { worn, isLight, scale }: IStripPictures,
  picture: TStripPicture,
  width: number,
  height: number,
  copies = 1,
): HTMLCanvasElement | undefined => {
  const name =
    typeof picture === 'string' ? picture : picture[isLight ? 'light' : 'dark'];
  const pictures = fittedFor(`${worn.pack}@${scale}`);
  const key = `${name}/${width}x${height}x${copies}`;
  const known = pictures.get(key);
  // One comes back empty from a loss of the GPU (`canvasLoss.ts`).
  if (known && !takeCanvasEmptied(known)) {
    return known;
  }
  const image = artImage(worn.pack, name, worn.pictures[name]);
  if (!image) {
    return undefined;
  }
  const canvas = document.createElement('canvas');
  const least = Math.min(
    scale,
    Math.sqrt(MOST_PIXELS / (width * copies * height)),
  );
  const across = Math.max(1, Math.round(width * least));
  canvas.width = across * copies;
  canvas.height = Math.max(1, Math.round(height * least));
  const context = canvas.getContext('2d');
  if (!context) {
    return undefined;
  }
  context.imageSmoothingQuality = 'high';
  for (let copy = 0; copy < copies; copy += 1) {
    context.drawImage(image, copy * across, 0, across, canvas.height);
  }
  pictures.set(key, keepCanvasPicture(canvas));
  return canvas;
};
