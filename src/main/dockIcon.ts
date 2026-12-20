/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import path from 'path';
import { app, nativeImage, type NativeImage } from 'electron';
import type {
  ITaskbarIconImage,
  TTaskbarIconRequest,
} from '../common/taskbarIcon';

/**
 * "Tint app icon" on a Mac: the icon in the Dock and the app switcher, in the
 * window's colours, where Windows' is the taskbar button (`taskbarIcon.ts`).
 *
 * The window draws the icon edge to edge, as Windows wears it. A Mac's icons
 * leave a clear surround, which is what keeps them one size in the Dock, so
 * the drawing is laid in the middle of a larger clear square: seven eighths
 * across, the share `make-mac-app-icon.swift` gives the app's own.
 *
 * It lasts while FluidEQ is open; with it closed the Dock draws the icon the
 * app shipped with, which is also what a pinned taskbar button does.
 */
const DRAWING_SHARE = 7 / 8;

const macIconPath = (): string =>
  app.isPackaged
    ? path.join(process.resourcesPath, 'assets', 'mac', 'app-icon.png')
    : path.join(__dirname, '../../assets/mac/app-icon.png');

/** The drawing in its surround, as Electron's bitmaps are: BGRA, premultiplied. */
export const dockBitmap = ({
  size,
  rgba,
}: ITaskbarIconImage): { side: number; pixels: Buffer } => {
  // Even on both sides, so the drawing stays on whole pixels.
  const margin = Math.round((size / DRAWING_SHARE - size) / 2);
  const side = size + margin * 2;
  const pixels = Buffer.alloc(side * side * 4);
  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      const from = (row * size + column) * 4;
      const to = ((row + margin) * side + column + margin) * 4;
      const alpha = rgba[from + 3];
      pixels[to] = Math.round((rgba[from + 2] * alpha) / 255);
      pixels[to + 1] = Math.round((rgba[from + 1] * alpha) / 255);
      pixels[to + 2] = Math.round((rgba[from] * alpha) / 255);
      pixels[to + 3] = alpha;
    }
  }
  return { side, pixels };
};

const drawn = (images: readonly ITaskbarIconImage[]): NativeImage => {
  const largest = images.reduce((best, image) =>
    image.size > best.size ? image : best,
  );
  const { side, pixels } = dockBitmap(largest);
  return nativeImage.createFromBitmap(pixels, { width: side, height: side });
};

/** Whether the Dock shows a drawing rather than the icon FluidEQ has. */
let isDrawn = false;

/**
 * Puts the icon the window asked for in the Dock.
 *
 * The window asks for the stock icon at every start, and that one is already
 * there: set again, it would trade the icon macOS drew from the app itself
 * for a picture of it.
 */
export const showDockIcon = (request: TTaskbarIconRequest): void => {
  if (request.kind === 'stock' && !isDrawn) {
    return;
  }
  isDrawn = request.kind === 'drawn';
  app.dock?.setIcon(
    request.kind === 'drawn'
      ? drawn(request.images)
      : nativeImage.createFromPath(macIconPath()),
  );
};
