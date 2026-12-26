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
        clear: ['title'],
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

const PANEL = { ground: '#17233f' };
const PAGE = { bar: PANEL, list: PANEL, centre: PANEL };
const withPanels = (panels: unknown, more: object = {}) => ({
  dark: { ...DARK, panels },
  ...more,
});

describe('the zones of a theme’s sheet', () => {
  it('lie on it or are panels, as they were written', () => {
    const sheet = withPanels(
      {
        ...PAGE,
        list: {
          ground: '#17352a',
          words: { text: '#ffffff', muted: '#f0f0f0', faint: '#e0e0e0' },
          tile: DARK.tile,
          edge: '#c8924a',
          radius: 6,
          gap: 3,
        },
        float: { ground: '#101a30' },
      },
      { clear: ['title', 'card', 'column'] },
    );
    expect(sheetOf(sheet)).toEqual(sheet);
    expect(refusalsOf(sheet)).toEqual([]);
  });

  it('keep what the window gives them where nothing is said', () => {
    expect(sheetOf({ dark: DARK })).toEqual({ dark: DARK });
  });

  it('need no words on what shows between panels alone', () => {
    const wall = { ...DARK, ground: '#c0c0c0' };
    expect(refusalsOf({ dark: { ...wall, panels: PAGE } })).toEqual([]);
    expect(
      refusalsOf({ clear: ['title'], dark: { ...wall, panels: PAGE } }),
    ).toEqual([
      'theme.sheet.dark.words words-unreadable',
      'theme.sheet incomplete',
    ]);
  });

  it.each([
    [
      'a zone the window has not',
      withPanels({ ...PAGE, cellar: PANEL }),
      ['theme.sheet.dark.panels.cellar not-known'],
    ],
    [
      'a zone that cannot be clear',
      { clear: ['float'], dark: DARK },
      ['theme.sheet.clear.float not-known'],
    ],
    [
      'a list of clear zones that is not one',
      { clear: 'title', dark: DARK },
      ['theme.sheet.clear not-an-object'],
    ],
    [
      'a zone said both ways',
      withPanels({ title: PANEL }, { clear: ['title'] }),
      ['theme.sheet.dark.panels.title not-a-choice'],
    ],
    [
      'a page said in part',
      withPanels({ bar: PANEL, list: PANEL }),
      ['theme.sheet.centre incomplete'],
    ],
    [
      'a panel one window ink has not got',
      { dark: { ...DARK, panels: { title: PANEL } }, light: LIGHT },
      ['theme.sheet.light.panels.title incomplete'],
    ],
    [
      'a panel of no material',
      withPanels({ title: { edge: '#c8924a' } }),
      ['theme.sheet.dark.panels.title incomplete'],
    ],
    [
      'a panel its words do not read on',
      withPanels({ title: { ground: '#9aa7c0' } }),
      ['theme.sheet.dark.panels.title.words words-unreadable'],
    ],
    [
      'a gap no zone has room for',
      withPanels({ title: { ...PANEL, gap: 40 } }),
      ['theme.sheet.dark.panels.title.gap out-of-range'],
    ],
    [
      'words of its own on what floats',
      withPanels({ float: { ...PANEL, words: DARK.words } }),
      ['theme.sheet.dark.panels.float.words not-known'],
    ],
  ])('says %s', (_name, sheet, said) => {
    expect(refusalsOf(sheet)).toEqual(said);
  });

  it('leaves the page to its frame whole where one part of it is missing', () => {
    expect(
      sheetOf(withPanels({ title: PANEL, bar: PANEL }, { clear: ['list'] })),
    ).toEqual({ dark: { ...DARK, panels: { title: PANEL } } });
  });

  it('writes a card in its pane’s words where it brings none', () => {
    const cream = { text: '#fff6e6', muted: '#f3dfc2', faint: '#e2c8a4' };
    const card = { ground: '#5a5f45' };
    // The sheet's own faint ink reads on that ground, and a cream one does not.
    expect(refusalsOf(withPanels({ side: PANEL, card }))).toEqual([]);
    expect(
      refusalsOf(withPanels({ side: { ...PANEL, words: cream }, card })),
    ).toEqual(['theme.sheet.dark.panels.card.words words-unreadable']);
  });
});
