/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The Store's pictures as in the theme the person has (Ivan, 2026-12-13): a
 * knob's or slider's picture drawn for a dark and for a light window, the
 * one for the window shown, turned to the window's accent; a look whose
 * pictures say nothing of a window shows them all, as before.
 */

import {
  parseLookListing,
  previewsForSide,
  type ILookPreviewRef,
} from 'common/lookStore';
import {
  PICTURE_ACCENT,
  accentTurn,
  followsAccent,
  hueOf,
} from 'renderer/store/lookPictureSide';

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

describe('the window’s accent on a knob’s or slider’s picture', () => {
  it('turns nothing for the accent the pictures were drawn in', () => {
    expect(accentTurn(PICTURE_ACCENT)).toBe(0);
  });

  it('turns the short way round to another accent', () => {
    const from = hueOf(PICTURE_ACCENT)?.hue ?? 0;
    // A magenta accent, about 300 degrees: forward 117 from ~183.
    expect(accentTurn('#ff00ff')).toBe(Math.round(300 - from));
    // An orange, about 30 degrees: back, never the long way forward.
    expect(accentTurn('#ff8000')).toBeLessThan(0);
    expect(accentTurn('#ff8000')).toBeGreaterThanOrEqual(-180);
  });

  it('turns nothing for an accent too grey to have a hue, or one it cannot read', () => {
    expect(accentTurn('#808284')).toBe(0);
    expect(accentTurn('rgb(1, 2, 3)')).toBe(0);
    expect(accentTurn(undefined)).toBe(0);
  });

  it('is worn by knobs and sliders only: the other kinds bring their own colours', () => {
    const drawn = preview('aaaaaaaaaaaa', 'dark');
    expect(followsAccent('knob', drawn)).toBe(true);
    expect(followsAccent('slider', preview('aaaaaaaaaaaa', 'light'))).toBe(
      true,
    );
    expect(followsAccent('theme', drawn)).toBe(false);
    expect(followsAccent('rack', drawn)).toBe(false);
    expect(followsAccent('graph', drawn)).toBe(false);
    expect(followsAccent(undefined, drawn)).toBe(false);
  });

  it('leaves a picture that says no window as it was photographed', () => {
    expect(followsAccent('knob', preview('aaaaaaaaaaaa'))).toBe(false);
    expect(followsAccent('slider', undefined)).toBe(false);
  });
});
