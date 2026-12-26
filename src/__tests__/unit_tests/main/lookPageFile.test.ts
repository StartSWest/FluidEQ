/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A theme's page in one file, by the form Fluid Admin packs it in. Every
 * wrong one starts from the whole one that is read, with one thing changed.
 */

import { gzipSync } from 'zlib';
import openLookPage from '../../../main/plus/lookPageFile';

interface IRow {
  name: string;
  body: Buffer;
  gzip?: number;
}

const code = 'globalThis.FluidDevice = { draw() {} };';
const picture = Buffer.from([82, 73, 70, 70, 1, 2, 3, 4]);

const packed = (text: string, name: string): IRow => {
  const body = gzipSync(Buffer.from(text));
  return { name, body, gzip: Buffer.byteLength(text) };
};

const fileOf = (
  rows: readonly IRow[],
  {
    magic = 'FEQP',
    form = 1,
    listing,
  }: Partial<{
    magic: string;
    form: number;
    listing: number;
  }> = {},
): Uint8Array => {
  const list = Buffer.from(
    JSON.stringify({
      page: 'master',
      files: rows.map(({ name, body, gzip }) => ({
        name,
        bytes: body.length,
        ...(gzip === undefined ? {} : { gzip }),
      })),
    }),
  );
  const head = Buffer.alloc(12);
  head.write(magic, 0, 'latin1');
  head[4] = form;
  head.writeUInt32LE(listing ?? list.length, 8);
  return new Uint8Array(
    Buffer.concat([head, list, ...rows.map(({ body }) => body)]),
  );
};

const page = [
  packed(code, 'device.js'),
  { name: 'parts/plate-a.webp', body: picture },
];

describe('openLookPage', () => {
  it('opens a page: its code, and its pictures by the names it asks for', () => {
    const read = openLookPage(fileOf(page));
    expect(read?.code).toBe(code);
    expect(Object.keys(read?.pictures ?? {})).toEqual(['plate-a.webp']);
    expect(
      Buffer.from(read?.pictures['plate-a.webp'] ?? new ArrayBuffer(0)),
    ).toEqual(picture);
  });

  it('hands out a picture that is a copy, not a view of the whole file', () => {
    expect(
      openLookPage(fileOf(page))?.pictures['plate-a.webp'].byteLength,
    ).toBe(picture.length);
  });

  it('opens a frame, whose pictures stand beside it', () => {
    const read = openLookPage(
      fileOf([
        packed('{"edge":12}', 'frame.json'),
        { name: 'frame.webp', body: picture },
      ]),
    );
    expect(read?.frame).toEqual({ edge: 12 });
    expect(Object.keys(read?.framePictures ?? {})).toEqual(['frame.webp']);
  });

  it.each([
    ['another kind of file', fileOf(page, { magic: 'RIFF' })],
    ['a later form', fileOf(page, { form: 2 })],
    ['a listing longer than the file', fileOf(page, { listing: 60_000 })],
    ['one byte short', fileOf(page).slice(0, -1)],
    ['one byte more', new Uint8Array([...fileOf(page), 0])],
    [
      'code that does not open',
      fileOf([{ ...page[0], body: Buffer.alloc(page[0].body.length, 7) }]),
    ],
    [
      'code longer than it says',
      fileOf([{ ...page[0], gzip: (page[0].gzip ?? 0) - 1 }]),
    ],
    [
      'code that is not compressed',
      fileOf([{ name: 'device.js', body: picture }]),
    ],
    [
      'a picture out of its folder',
      fileOf([page[0], { name: 'parts/../../a.webp', body: picture }]),
    ],
    [
      'a file that is no picture',
      fileOf([page[0], { name: 'parts/a.js', body: picture }]),
    ],
    ['one name twice', fileOf([...page, page[1]])],
    ['nothing at all', new Uint8Array()],
  ])('is no page for %s', (_what, bytes) => {
    expect(openLookPage(bytes)).toBeUndefined();
  });
});
