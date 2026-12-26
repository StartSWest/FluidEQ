/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createBoundedDiskCache, type IDiskCache } from './boundedDiskCache';

/** A Store picture is at most this big (`plus/lookStore.ts`). */
const MAX_LOOK_PREVIEW_BYTES = 700_000;
/**
 * All the Store's pictures a computer keeps. It has to hold the whole Store and
 * room to grow: a photo thrown out is brought from the server again at the next
 * visit. 64 MB were sixty looks with two each; on 2026-12-25 the Store had 441,
 * up to six each, 193 MB in all, so every visit threw out what the last had
 * brought (Ivan: "I cannot be loading all those things from the server each
 * time").
 */
export const LOOK_PREVIEW_DISK_BYTES = 512 * 1024 * 1024;

/** A WebP file: "RIFF", its length, "WEBP". */
const isWebp = (bytes: Uint8Array): boolean =>
  bytes.length > 12 &&
  String.fromCharCode(...bytes.subarray(0, 4)) === 'RIFF' &&
  String.fromCharCode(...bytes.subarray(8, 12)) === 'WEBP';

/**
 * The Store's pictures kept on disk between sessions, as the gallery keeps
 * its scenes' (`pictureDiskCache.ts`). Named by pack and picture hash, so
 * never out of date; oldest dropped first past the bound; a file that does
 * not read back as a WebP of a Store picture's size is not returned, and is
 * deleted.
 */
export const createLookPreviewDiskCache = (dir: string): IDiskCache =>
  createBoundedDiskCache({
    dir,
    maxBytes: LOOK_PREVIEW_DISK_BYTES,
    extension: '.webp',
    accepts: (bytes) => bytes.length <= MAX_LOOK_PREVIEW_BYTES && isWebp(bytes),
  });
