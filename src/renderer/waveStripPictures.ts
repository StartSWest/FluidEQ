/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IWaveRecipe } from '../common/instrumentPack';
import type { TStripPicture } from '../common/waveStrip';
import { artImage } from './store/artImages';
import type { IWornInstrument } from './store/wornInstruments';

/**
 * A STRIP'S PICTURES AT THE SIZE THEY ARE DRAWN. A pack's pictures are made
 * at three pixels a unit and the strip draws hundreds of small pieces of them
 * a frame: each is brought to the pane's own device pixels once, at full
 * quality, and the frames copy from that. Kept for the pack worn now, at the
 * pane's size now; another pack or size starts again.
 */

const fitted = new Map<string, HTMLCanvasElement>();
let fittedFor = '';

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
  const owner = `${worn.pack}@${scale}`;
  if (fittedFor !== owner) {
    fitted.clear();
    fittedFor = owner;
  }
  const key = `${name}/${width}x${height}x${copies}`;
  const known = fitted.get(key);
  if (known) {
    return known;
  }
  const image = artImage(worn.pack, name, worn.pictures[name]);
  if (!image) {
    return undefined;
  }
  const canvas = document.createElement('canvas');
  const across = Math.max(1, Math.round(width * scale));
  canvas.width = across * copies;
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext('2d');
  if (!context) {
    return undefined;
  }
  context.imageSmoothingQuality = 'high';
  for (let copy = 0; copy < copies; copy += 1) {
    context.drawImage(image, copy * across, 0, across, canvas.height);
  }
  fitted.set(key, canvas);
  return canvas;
};
