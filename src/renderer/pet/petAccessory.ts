/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IPetAccessory, TPetSpot } from '../../common/lookPackOrnaments';
import type { IPetPose } from './petPose';

/** What she wears: the theme's words for it, and its picture ready to paint. */
export interface IPaintedAccessory extends IPetAccessory {
  image: CanvasImageSource & { width: number; height: number };
}

/**
 * Where each spot is, in her body's radii from the middle of her body, whose
 * rim is a circle of one. A hat's brim crosses her head above her eyes, where
 * she is about 1.6 of her 2 across; glasses sit on her eyes and a scarf under
 * her mouth, and both go with her face when it turns.
 */
const SPOTS: Record<TPetSpot, { y: number; onFace: boolean }> = {
  crown: { y: -0.62, onFace: false },
  brow: { y: -0.16, onFace: true },
  chin: { y: 0.42, onFace: true },
};

/**
 * The point of her body, in the frame she is painted in, that the picture's
 * pin is laid on. Her sway, lean, hop and squash are already in that frame,
 * so whatever is laid here keeps its place on her through all of them.
 */
export const accessorySpot = (
  { spot, at = [0, 0] }: Pick<IPetAccessory, 'spot' | 'at'>,
  pose: Pick<IPetPose, 'faceX' | 'faceY'>,
  centreY: number,
  radius: number,
): [number, number] => {
  const { y, onFace } = SPOTS[spot];
  return [
    (onFace ? pose.faceX * radius * 0.24 : 0) + at[0] * radius * 2,
    centreY +
      y * radius +
      (onFace ? pose.faceY * radius * 0.12 : 0) +
      at[1] * radius * 2,
  ];
};

/** Paints it on her, in her body's own frame (`drawFurPet`). */
export const paintAccessory = (
  context: CanvasRenderingContext2D,
  accessory: IPaintedAccessory,
  pose: IPetPose,
  centreY: number,
  radius: number,
) => {
  const { image, pin, turn = 0 } = accessory;
  if (image.width === 0 || image.height === 0) {
    return;
  }
  const width = accessory.width * radius * 2;
  const height = (width * image.height) / image.width;
  const [x, y] = accessorySpot(accessory, pose, centreY, radius);
  context.save();
  context.translate(x, y);
  context.rotate((turn * Math.PI) / 180);
  context.drawImage(
    image,
    (-width * pin[0]) / 100,
    (-height * pin[1]) / 100,
    width,
    height,
  );
  context.restore();
};
