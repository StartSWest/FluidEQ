/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What a theme may say of the sheet it lays under the whole window
 * (`theme.sheet`). The server signs a pack by what this reader says, so each
 * part it leaves out has to be named: a sheet half read is a window half
 * dressed.
 */

import { readLookPack } from 'common/lookPack';
import type { ILookRefusal } from 'common/lookPackRefuse';
import { packOf, themeFile } from '../../utils/lookPackKit';

const DARK = {
  ground: '#1e376e',
  words: { text: '#ffffff', muted: '#eaf3fe', faint: '#dfeafa' },
  line: '#dcecff',
  mark: '#ffb84a',
  well: '#0a2656',
  float: '#142b5c',
  corner: '#dcd9ca',
  tile: { picture: 'grain', width: 220, height: 220 },
};
const LIGHT = {
  ground: '#eef3fa',
  words: { text: '#0a2552', muted: '#173a72', faint: '#27508f' },
  line: '#1e4a88',
  mark: '#b8450f',
  well: '#ffffff',
  float: '#f9fbff',
};
const SHEET = { set: 'draughtsman', dark: DARK, light: LIGHT };

const sheetOf = (sheet: unknown) => packOf(themeFile({ sheet })).theme?.sheet;

const refusalsOf = (sheet: unknown) => {
  const said: ILookRefusal[] = [];
  readLookPack(themeFile({ sheet }), (refusal) => said.push(refusal));
  return said.map(({ at, wrong }) => `${at} ${wrong}`);
};

describe('a theme’s sheet', () => {
  it('is read as it was written, with nothing refused', () => {
    expect(sheetOf(SHEET)).toEqual(SHEET);
    expect(refusalsOf(SHEET)).toEqual([]);
  });

  it('may be for one window ink alone, with no hand of its own', () => {
    expect(sheetOf({ light: LIGHT })).toEqual({ light: LIGHT });
    expect(refusalsOf({ light: LIGHT })).toEqual([]);
  });

  it('is not missed by a theme that brings none', () => {
    expect(sheetOf(undefined)).toBeUndefined();
    expect(refusalsOf(undefined)).toEqual([]);
  });

  it.each([
    ['a sheet that is not one', 'blue', ['theme.sheet not-an-object']],
    [
      'a sheet for no window',
      { set: 'draughtsman' },
      ['theme.sheet incomplete'],
    ],
    [
      'a part it does not know',
      { ...SHEET, grain: 1 },
      ['theme.sheet.grain not-known'],
    ],
    [
      'a hand this app does not have',
      { ...SHEET, set: 'tailor' },
      ['theme.sheet.set not-known'],
    ],
    [
      'a side that is not one',
      { dark: DARK, light: '#fff' },
      ['theme.sheet.light not-an-object'],
    ],
    [
      'an ink that lets the desktop through',
      { dark: DARK, light: { ...LIGHT, ground: '#eef3fa80' } },
      ['theme.sheet.light.ground not-a-colour', 'theme.sheet.light incomplete'],
    ],
    [
      'an ink left out',
      { dark: DARK, light: { ...LIGHT, mark: undefined } },
      ['theme.sheet.light incomplete'],
    ],
    [
      'a sheet with no words of its own',
      { dark: { ...DARK, words: undefined } },
      ['theme.sheet.dark incomplete', 'theme.sheet incomplete'],
    ],
    [
      'words for the other window',
      { dark: DARK, light: { ...LIGHT, words: DARK.words } },
      ['theme.sheet.light.words wrong-side', 'theme.sheet.light incomplete'],
    ],
    [
      'words that cannot be read on it',
      {
        dark: DARK,
        light: { ...LIGHT, words: { ...LIGHT.words, faint: '#66748e' } },
      },
      ['theme.sheet.light.words words-unreadable'],
    ],
    [
      'an ink it does not know',
      { dark: { ...DARK, glow: '#ffffff' } },
      ['theme.sheet.dark.glow not-known'],
    ],
    [
      'tape of no colour',
      { dark: { ...DARK, corner: 'cream' } },
      ['theme.sheet.dark.corner not-a-colour'],
    ],
    [
      'a tile that is not one',
      { dark: { ...DARK, tile: 'grain' } },
      ['theme.sheet.dark.tile not-an-object'],
    ],
    [
      'a tile the pack has no picture of',
      { dark: { ...DARK, tile: { ...DARK.tile, picture: 'nowhere' } } },
      ['theme.sheet.dark.tile.picture no-such-picture'],
    ],
    [
      'a tile of no size',
      { dark: { ...DARK, tile: { ...DARK.tile, height: 4 } } },
      ['theme.sheet.dark.tile.height out-of-range'],
    ],
  ])('says %s', (_name, sheet, said) => {
    expect(refusalsOf(sheet)).toEqual(said);
  });

  it('is laid without the side it could not read, and with the other', () => {
    expect(sheetOf({ ...SHEET, light: { ...LIGHT, line: 'navy' } })).toEqual({
      set: 'draughtsman',
      dark: DARK,
    });
  });

  it('is laid plain where only its tile cannot be', () => {
    const { tile, ...plain } = DARK;
    expect(
      sheetOf({ dark: { ...plain, tile: { ...tile, picture: 'nowhere' } } }),
    ).toEqual({ dark: plain });
  });
});
