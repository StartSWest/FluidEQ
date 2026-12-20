/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createBoundedDiskCache, type IDiskCache } from './boundedDiskCache';

/** A Store picture is at most this big (`plus/lookStore.ts`). */
const MAX_LOOK_PREVIEW_BYTES = 700_000;
/** All the Store's pictures a computer keeps: a few dozen packs, two each. */
const LOOK_PREVIEW_DISK_BYTES = 64 * 1024 * 1024;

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
