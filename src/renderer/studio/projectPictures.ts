/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { isDecodablePicture } from 'common/pictureBounds';
import { reportError } from '../utils/logger';

/**
 * The project list's thumbnails: the picture FluidEQ already draws into each
 * project's folder (`useStudioPreviewFile.ts`), made small enough for a row.
 *
 * The picture is 1280 x 720 and a megabyte and a half; a list of sixty of
 * them whole would be two hundred megabytes of decoded pixels to show sixty
 * rows. Each is read once, made small off the window's own thread, and only
 * the small one is kept, named by when it was drawn: drawn again, it is
 * another picture. One at a time, so opening a long list costs one picture's
 * memory however many rows it has.
 */

/** Twice the size a row shows it at, for a screen at 200%. */
const WIDTH = 112;
const HEIGHT = 63;

const kept = new Map<string, { at: number; url: string }>();
let queue: Promise<unknown> = Promise.resolve();

/** The last small picture made of a project, whatever has been drawn since. */
export const keptProjectPicture = (id: string): string | undefined =>
  kept.get(id)?.url;

const small = async (bytes: Uint8Array): Promise<string | undefined> => {
  if (!isDecodablePicture(bytes)) {
    return undefined;
  }
  const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)]), {
    resizeWidth: WIDTH,
    resizeHeight: HEIGHT,
    resizeQuality: 'high',
  });
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0);
  bitmap.close();
  return canvas.toDataURL('image/webp', 0.85);
};

/**
 * A project's small picture, as it was drawn at `at`; undefined when it has
 * none that can be shown. `wanted` is asked when its turn comes, so a list
 * closed before then costs nothing more.
 */
export const projectPicture = (
  id: string,
  at: number,
  wanted: () => boolean,
): Promise<string | undefined> => {
  const turn = queue.then(async () => {
    const known = kept.get(id);
    if (known?.at === at) {
      return known.url;
    }
    const read = window.electron?.ipcRenderer?.readStudioPreview;
    if (!read || !wanted()) {
      return known?.url;
    }
    try {
      const bytes = await read(id);
      const url = bytes && (await small(bytes));
      if (url) {
        kept.set(id, { at, url });
      }
      return url ?? known?.url;
    } catch (error) {
      reportError('A project’s picture could not be shown', error);
      return known?.url;
    }
  });
  queue = turn;
  return turn;
};

/** For tests: forget every picture, as a fresh window would. */
export const resetProjectPictures = () => {
  kept.clear();
  queue = Promise.resolve();
};
