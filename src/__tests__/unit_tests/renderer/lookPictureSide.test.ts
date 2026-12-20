/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The Store's pictures as in the theme the person has (Ivan, 2026-12-13): a
 * knob's or slider's picture drawn for a dark and for a light window, the
 * one for the window shown, in its own colours; a look whose
 * pictures say nothing of a window shows them all, as before.
 */

import { readFileSync } from 'fs';
import { join } from 'path';
import {
  parseLookListing,
  previewsForSide,
  type ILookPreviewRef,
} from 'common/lookStore';

const preview = (sha12: string, side?: 'dark' | 'light'): ILookPreviewRef => ({
  sha12,
  width: 640,
  height: 400,
  ...(side ? { side } : {}),
});

describe('pictures for the window they are on', () => {
  it('shows the side drawn for this window, and those for both', () => {
    const previews = [
      preview('aaaaaaaaaaaa', 'dark'),
      preview('bbbbbbbbbbbb', 'light'),
      preview('cccccccccccc'),
    ];
    expect(previewsForSide(previews, 'light').map((p) => p.sha12)).toEqual([
      'bbbbbbbbbbbb',
      'cccccccccccc',
    ]);
    expect(previewsForSide(previews, 'dark').map((p) => p.sha12)).toEqual([
      'aaaaaaaaaaaa',
      'cccccccccccc',
    ]);
  });

  it('shows every picture of a look whose pictures say nothing of a window', () => {
    const previews = [preview('aaaaaaaaaaaa'), preview('bbbbbbbbbbbb')];
    expect(previewsForSide(previews, 'light')).toEqual(previews);
  });

  it('never leaves a look with pictures without one', () => {
    const previews = [preview('aaaaaaaaaaaa', 'dark')];
    expect(previewsForSide(previews, 'light')).toEqual(previews);
  });

  it('reads the side a picture was drawn for from the listing, and nothing else', () => {
    const listing = parseLookListing([
      {
        id: 'knob-glass',
        kind: 'knob',
        version: 1,
        price: 3,
        names: { en: 'Glass knob' },
        previews: [
          { sha12: 'aaaaaaaaaaaa', width: 640, height: 400, side: 'light' },
          { sha12: 'bbbbbbbbbbbb', width: 640, height: 400, side: 'sideways' },
        ],
        parts: ['knob'],
        owned: false,
        onSale: true,
      },
    ]);
    expect(listing?.[0]?.previews).toEqual([
      { sha12: 'aaaaaaaaaaaa', width: 640, height: 400, side: 'light' },
      { sha12: 'bbbbbbbbbbbb', width: 640, height: 400 },
    ]);
  });
});

// The Store shows a look as the window will wear it (Ivan, 2026-12-14: "so
// the store matches the realtime"): a walnut slider's wood came out blue when
// its picture was turned to the window's accent.
describe('a look’s picture in the Store', () => {
  const source = (file: string) =>
    readFileSync(join(process.cwd(), 'src/renderer', file), 'utf8');

  it('is shown in its own colours, never turned to the window’s accent', () => {
    expect(source('styles/_galleryLooks.scss')).not.toMatch(/hue-rotate/);
    expect(source('store/LookParts.tsx')).not.toMatch(/--look-turn|is-tinted/);
  });

  // The control: the scan reads the files it names.
  it('reads the picture’s own rule', () => {
    expect(source('styles/_galleryLooks.scss')).toMatch(/\.look-picture--fill/);
  });
});
