/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import path from 'path';
import {
  keptPictureUrl,
  type TPictureShelf,
} from '../../common/library/mediaUrl';
import { nameOfKey } from './boundedDiskCache';

/**
 * The pictures kept on disk, as the page asks for them: by an address
 * (`fluideq-media://picture/…`), never as their bytes.
 *
 * They used to cross as base64 text, a third longer than the picture, which
 * main then kept, the page kept once for the gallery and once for the
 * graph's looks, and the document kept in each `<img>`. The bytes were on
 * disk all along. An address is handed out only for a file just read or just
 * written, so it was a WebP by its own header a moment before.
 */
const FOLDERS: Record<TPictureShelf, string> = {
  gallery: 'gallery-pictures',
  looks: 'look-pictures',
};

/** Where one shelf's files are kept. */
export const pictureShelfDir = (
  userDataDir: string,
  shelf: TPictureShelf,
): string => path.join(userDataDir, FOLDERS[shelf]);

/** The address of what a cache keeps under `key`. */
export const keptPictureAddress = (shelf: TPictureShelf, key: string): string =>
  keptPictureUrl(shelf, nameOfKey(key));

/** The file an address names. */
export const keptPicturePath = (
  userDataDir: string,
  shelf: TPictureShelf,
  name: string,
): string => path.join(pictureShelfDir(userDataDir, shelf), `${name}.webp`);
