/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What a worn sheet writes for the stylesheets (`ThemeSheet.scss`,
 * `SheetPanels.scss`): a panel that wrote no edge, or two beside each other,
 * is seen as a joint in the middle of the window.
 */

import type { ILookPack } from 'common/lookPack';
import type { IThemeSheet } from 'common/lookPackSheet';
import drawThemeSheet, {
  panelsOfSheet,
  subscribeToPanels,
  themeSheetCss,
  wornPanels,
} from 'renderer/store/wornSheet';

const WORDS = { text: '#ffffff', muted: '#eaf3fe', faint: '#dfeafa' };
const CREAM = { text: '#fff6e6', muted: '#f3dfc2', faint: '#e2c8a4' };
const SKIN = {
  ground: '#101010',
  words: WORDS,
  line: '#dcecff',
  mark: '#ffb84a',
  well: '#0a0a0a',
  float: '#202020',
};
const sheetOf = (panels: NonNullable<IThemeSheet['dark']>['panels']) => ({
  dark: { ...SKIN, panels },
});
const valueOf = (css: string, name: string) =>
  new RegExp(`--${name}: ([^;]+);`).exec(css)?.[1];

describe('a worn sheet’s variables', () => {
  it('ends a panel that touches its neighbour on the side they share', () => {
    const css = themeSheetCss(
      sheetOf({ list: { ground: '#17352a', edge: '#c8924a' } }),
      {},
    );
    expect(valueOf(css, 'panel-list-edge')).toBe('inset -1px 0 0 #c8924a');
  });

  it('ends one with a gap all round', () => {
    const css = themeSheetCss(
      sheetOf({ list: { ground: '#17352a', edge: '#c8924a', gap: 3 } }),
      {},
    );
    expect(valueOf(css, 'panel-list-edge')).toBe('inset 0 0 0 1px #c8924a');
    expect(valueOf(css, 'panel-list-gap')).toBe('3px');
  });

  it('gives the page and the side pane no edge beside their frame’s', () => {
    const css = themeSheetCss(
      sheetOf({ side: { ground: '#17352a', edge: '#c8924a' } }),
      {},
    );
    expect(valueOf(css, 'panel-side-edge')).toBe('none');
  });

  it('holds the accent to what reads on each panel, and on the sheet', () => {
    const lightest = (name: string, css: string) =>
      Number(valueOf(css, `${name}-accent-to`));
    const darkest = (name: string, css: string) =>
      Number(valueOf(css, `${name}-accent-from`));
    const dark = themeSheetCss(
      sheetOf({ side: { ground: '#2a3f7a' }, centre: { ground: '#101a38' } }),
      {},
    );
    // On a middle blue a darker accent does not read; on a night one it may.
    expect(darkest('panel-side', dark)).toBeGreaterThan(0.7);
    expect(darkest('panel-centre', dark)).toBeLessThan(
      darkest('panel-side', dark),
    );
    expect(lightest('panel-side', dark)).toBe(1);
    expect(darkest('sheet', dark)).toBeGreaterThan(0);

    const light = themeSheetCss(
      {
        light: {
          ...SKIN,
          ground: '#f4efe4',
          panels: { side: { ground: '#c2a878' } },
        },
      },
      {},
    );
    expect(darkest('panel-side', light)).toBe(0);
    expect(lightest('panel-side', light)).toBeLessThan(
      lightest('sheet', light),
    );
  });

  it('makes the square of a song with no cover out of what it lies on', () => {
    const css = themeSheetCss(
      sheetOf({ side: { ground: '#f4efe4' }, centre: { ground: '#101a38' } }),
      {},
    );
    const from = (name: string) => Number(valueOf(css, `${name}-cover-from`));
    // A pale panel's is a little under it, a night one's a little over it.
    expect(from('panel-side')).toBeGreaterThan(0.75);
    expect(from('panel-side')).toBeLessThan(0.95);
    expect(from('panel-centre')).toBeLessThan(0.45);
    expect(from('sheet')).toBeGreaterThan(0);
  });

  it('writes a card in its pane’s words, and any other in the sheet’s', () => {
    const css = themeSheetCss(
      sheetOf({
        title: { ground: '#17352a' },
        side: { ground: '#17352a', words: CREAM },
        card: { ground: '#101a14' },
      }),
      {},
    );
    expect(valueOf(css, 'panel-title-text')).toBe(WORDS.text);
    expect(valueOf(css, 'panel-card-text')).toBe(CREAM.text);
  });

  it('floats on its own panel where it has one, and on its ink where not', () => {
    expect(valueOf(themeSheetCss({ dark: SKIN }, {}), 'sheet-float')).toBe(
      '#202020',
    );
    const css = themeSheetCss(sheetOf({ float: { ground: '#301008' } }), {});
    expect(valueOf(css, 'sheet-float')).toBe('#301008');
  });
});

describe('the root of a window that wears one', () => {
  const packOf = (sheet?: IThemeSheet) =>
    ({ id: 'rack', version: 1, pictures: {}, theme: { sheet } }) as unknown as
      ILookPack | undefined;
  const { dataset } = document.documentElement;

  afterEach(() => drawThemeSheet(undefined));

  it('says which zones are on the sheet and which give up their own face', () => {
    drawThemeSheet(
      packOf({ clear: ['title'], ...sheetOf({ side: { ground: '#17352a' } }) }),
    );
    expect(dataset.sheetClear).toBe('title');
    expect(dataset.sheetSaid).toBe('title side');
  });

  it('tells who lays the panels, and takes them back with the sheet', () => {
    const heard = jest.fn();
    const forget = subscribeToPanels(heard);
    drawThemeSheet(packOf(sheetOf({ side: { ground: '#17352a' } })));
    expect(wornPanels()).toEqual(['side']);
    drawThemeSheet(undefined);
    expect(wornPanels()).toEqual([]);
    expect(dataset.sheetSaid).toBeUndefined();
    expect(heard).toHaveBeenCalledTimes(2);
    forget();
  });

  it('knows the panels of a sheet for a light window alone', () => {
    const { dark } = sheetOf({ bar: { ground: '#ffffff' } });
    expect(panelsOfSheet({ light: dark })).toEqual(['bar']);
  });
});
