/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { gunzipSync } from 'zlib';
import type { ILookDevice } from '../../common/lookDevice';
import { MAX_LOOK_PAGE_BYTES } from '../../common/lookPages';

/**
 * A PAGE A THEME DRAWS WHOLE, IN ONE FILE, as Fluid Admin packs it: `FEQP`,
 * the form's version, the length of a listing, the listing, then each file's
 * bytes in its order and nothing after the last. The code is compressed, the
 * pictures are as they are.
 *
 * Its hash is the signed pack's before this is asked (`lookPageStore.ts`), so
 * a file that is not in the form is one this FluidEQ is too old for, never
 * somebody's: either way it is not a page, and nothing half read is handed on.
 */

const MAGIC = Buffer.from('FEQP');
const FORM = 1;
const HEADER_BYTES = 12;
const MAX_LISTING_BYTES = 65_536;
const MAX_FILES = 128;
const MAX_OPENED_BYTES = 2_000_000;
const PICTURE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,40}\.(webp|png)$/;
const PARTS = 'parts/';
const CODE = 'device.js';
const FRAME = 'frame.json';

interface IListed {
  name: string;
  bytes: number;
  gzip?: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isLength = (value: unknown, most: number): value is number =>
  typeof value === 'number' &&
  Number.isSafeInteger(value) &&
  value > 0 &&
  value <= most;

/** The listing's rows, or nothing if any of them is not what the form says. */
const readListing = (text: string): IListed[] | undefined => {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (
    !isRecord(value) ||
    !Array.isArray(value.files) ||
    value.files.length === 0 ||
    value.files.length > MAX_FILES
  ) {
    return undefined;
  }
  const files: IListed[] = [];
  const isListed = value.files.every((row: unknown) => {
    if (
      !isRecord(row) ||
      typeof row.name !== 'string' ||
      !isLength(row.bytes, MAX_LOOK_PAGE_BYTES) ||
      (row.gzip !== undefined && !isLength(row.gzip, MAX_OPENED_BYTES)) ||
      files.some(({ name }) => name === row.name)
    ) {
      return false;
    }
    files.push({
      name: row.name,
      bytes: row.bytes,
      ...(row.gzip === undefined ? {} : { gzip: row.gzip }),
    });
    return true;
  });
  return isListed ? files : undefined;
};

/** A compressed file opened, and held to the length its row says. */
const opened = (body: Buffer, length: number): string | undefined => {
  try {
    const whole = gunzipSync(body, { maxOutputLength: length });
    return whole.length === length ? whole.toString('utf8') : undefined;
  } catch {
    return undefined;
  }
};

const openLookPage = (bytes: Uint8Array): ILookDevice | undefined => {
  const file = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (
    file.length <= HEADER_BYTES ||
    !file.subarray(0, 4).equals(MAGIC) ||
    file[4] !== FORM ||
    file[5] !== 0 ||
    file[6] !== 0 ||
    file[7] !== 0
  ) {
    return undefined;
  }
  const listingBytes = file.readUInt32LE(8);
  if (
    listingBytes === 0 ||
    listingBytes > MAX_LISTING_BYTES ||
    HEADER_BYTES + listingBytes > file.length
  ) {
    return undefined;
  }
  const bodyAt = HEADER_BYTES + listingBytes;
  const listed = readListing(
    file.subarray(HEADER_BYTES, bodyAt).toString('utf8'),
  );
  if (
    !listed ||
    bodyAt + listed.reduce((sum, row) => sum + row.bytes, 0) !== file.length
  ) {
    return undefined;
  }

  const [main, ...rest] = listed;
  const isFrame = main.name === FRAME;
  const text =
    (isFrame || main.name === CODE) && main.gzip !== undefined
      ? opened(file.subarray(bodyAt, bodyAt + main.bytes), main.gzip)
      : undefined;
  if (text === undefined) {
    return undefined;
  }

  const pictures: Record<string, ArrayBuffer> = {};
  let at = bodyAt + main.bytes;
  const areAllPictures = rest.every(({ name, bytes: length, gzip }) => {
    const isPlaced = isFrame || name.startsWith(PARTS);
    const picture = isFrame ? name : name.slice(PARTS.length);
    if (!isPlaced || gzip !== undefined || !PICTURE.test(picture)) {
      return false;
    }
    // A copy of its own: the window is handed the picture, not the file.
    pictures[picture] = new Uint8Array(file.subarray(at, at + length)).buffer;
    at += length;
    return true;
  });
  if (!areAllPictures) {
    return undefined;
  }
  if (!isFrame) {
    return { code: text, pictures };
  }
  try {
    const frame: unknown = JSON.parse(text);
    return { code: '', pictures: {}, frame, framePictures: pictures };
  } catch {
    return undefined;
  }
};

export default openLookPage;
