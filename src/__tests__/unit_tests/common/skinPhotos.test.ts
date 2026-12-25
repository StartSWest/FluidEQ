/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { parseLookListing } from 'common/lookStore';
import { SKIN_PAGES, skinPhotoBox, skinPhotos } from 'common/skinPhotos';

// A DSP skin's pictures are a photo of every filter it dresses (Ivan,
// 2026-12-25), four to a sheet, for the server keeps six pictures a look.

const sheet = (at: number, side?: 'dark' | 'light') => ({
  sha12: `${at}`.repeat(12),
  width: 1800,
  height: 1394,
  ...(side ? { side } : {}),
});
const SHEETS = [1, 2, 3, 4, 5, 6].map((at) => sheet(at));

const listed = (kind: string, previews: object[]) =>
  parseLookListing([
    {
      id: 'skin-boombox',
      kind,
      version: 1,
      price: 1,
      names: { en: 'Boombox DSP skin' },
      previews,
      parts: ['rack'],
      owned: false,
      onSale: true,
    },
  ])[0].previews;

describe('the photos of a DSP skin', () => {
  it('are every filter once, in the order of the sheets', () => {
    const photos = skinPhotos(SHEETS);
    expect(photos.map(({ photo }) => photo?.page)).toEqual([...SKIN_PAGES]);
    expect(new Set(SKIN_PAGES).size).toBe(23);
    // Four to a sheet, and three on the last.
    expect(
      SHEETS.map(
        ({ sha12 }) => photos.filter((one) => one.sha12 === sha12).length,
      ),
    ).toEqual([4, 4, 4, 4, 4, 3]);
  });

  it('are each a quarter of its sheet, at its own place', () => {
    const [first, second, third, fourth] = skinPhotos(SHEETS);
    expect([first.width, first.height]).toEqual([900, 697]);
    const boxes = [first, second, third, fourth].map(
      ({ photo }) => photo && skinPhotoBox(photo),
    );
    // top, right, bottom, left: what is cut away of the sheet.
    expect(boxes).toEqual([
      'inset(0% 50% 50% 0%)',
      'inset(0% 0% 50% 50%)',
      'inset(50% 50% 0% 0%)',
      'inset(50% 0% 0% 50%)',
    ]);
  });

  it('are left as they are where they are not sheets', () => {
    const sided = [sheet(1, 'dark'), sheet(2, 'light')];
    expect(skinPhotos(sided)).toEqual(sided);
    expect(skinPhotos(SHEETS.slice(0, 5))).toEqual(SHEETS.slice(0, 5));
    const oneSided = [...SHEETS.slice(0, 5), sheet(6, 'dark')];
    expect(skinPhotos(oneSided)).toEqual(oneSided);
  });

  it('are read of a skin in the listing, and of nothing else', () => {
    expect(listed('rack', SHEETS)).toHaveLength(23);
    expect(listed('theme', SHEETS)).toHaveLength(6);
  });
});
