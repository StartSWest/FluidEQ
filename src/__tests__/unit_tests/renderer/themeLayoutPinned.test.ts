/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The window's layout is Ivan's (2026-12-15: "never change my layout"). A
 * theme may choose how its panes stand (`theme.frame.layout`: a gap, joined,
 * corners), but with no theme worn, and with a theme that says nothing of
 * its layout, the window keeps exactly the places it had: the panes 8px
 * under the title bar and 10px over the transport bar, a 6px gap, 8px
 * corners. Those places are variables now; this holds every one of them to
 * the old number, wherever the sheets set it or fall back to it.
 */

import { readLookPack } from 'common/lookPack';
import {
  themeFrameAttributes,
  themeFrameCss,
} from 'renderer/store/lookPackFrameCss';
import { compileStylesheet, styleRules } from '../../utils/stylesheetRules';

/** What each of the frame's places was before a theme could move it. */
const TODAY: Record<string, string> = {
  '--frame-gap': '6px',
  '--frame-half': '3px',
  '--frame-top': '8px',
  '--frame-foot': '10px',
  '--frame-rail-gap': '6px',
  '--frame-radius': '8px',
};
const SHEETS = [
  'ThemeFrame.scss',
  'DevicePlate.scss',
  'ThemeRails.scss',
  'ThemeSides.scss',
];
const sheets = SHEETS.map((name) => ({
  name,
  css: compileStylesheet(name),
}));

describe('the window’s layout, with no theme and with a theme that sets none', () => {
  it('sets each of the frame’s places only under a worn theme, and to the number it always had', () => {
    const set = sheets.flatMap(({ css }) =>
      styleRules(css).flatMap((rule) =>
        Object.keys(TODAY)
          .filter((name) => rule.declarations.has(name))
          .map((name) => ({
            name,
            value: rule.declarations.get(name),
            selectors: rule.selectors,
          })),
      ),
    );
    // Positive control: the sheets do set them.
    expect(set.map(({ name }) => name)).toEqual(
      expect.arrayContaining([
        '--frame-gap',
        '--frame-half',
        '--frame-top',
        '--frame-foot',
        '--frame-rail-gap',
      ]),
    );
    set.forEach(({ name, value, selectors }) => {
      expect(value).toBe(TODAY[name]);
      selectors.forEach((selector) =>
        expect(selector).toContain('[data-theme-plate]'),
      );
    });
    // The corners are a theme's alone: no sheet sets them.
    expect(set.some(({ name }) => name === '--frame-radius')).toBe(false);
  });

  it('falls back, with nothing set, to the number each place always had', () => {
    const fallbacks = sheets.flatMap(({ css }) =>
      [...css.matchAll(/var\((--frame-[a-z-]+),\s*([^()]+?)\)/g)].map(
        ([, name, fallback]) => ({ name, fallback: fallback.trim() }),
      ),
    );
    const pinned = fallbacks.filter(({ name }) => name in TODAY);
    // Positive control: the places are read through fallbacks at all.
    expect(pinned.length).toBeGreaterThan(10);
    pinned.forEach(({ name, fallback }) => {
      // The side panes' half gap falls back to none outside a theme's frame,
      // where the plate stands at its column's sides as it always has.
      const allowed =
        name === '--frame-half' ? [TODAY[name], '0px'] : [TODAY[name]];
      expect(allowed).toContain(fallback);
    });
  });

  it('writes no place for a worn theme whose frame says nothing of its layout', () => {
    const read = readLookPack(
      JSON.stringify({
        format: 'fluideq-look-pack',
        schema: 1,
        id: 'dressed',
        kind: 'theme',
        version: 1,
        names: { en: 'Dressed' },
        pictures: {},
        theme: {
          shade: 30,
          frame: {
            header: { form: 'pane' },
            tabs: { mark: 'key' },
            rim: { style: 'bevel' },
            dark: { rim: { edge: '#000000' } },
          },
        },
      }),
    );
    if (!read.ok || !read.pack.theme?.frame) {
      throw new Error('no frame');
    }
    const { frame } = read.pack.theme;
    const css = themeFrameCss(frame, {});
    Object.keys(TODAY).forEach((name) => expect(css).not.toContain(name));
    expect(themeFrameAttributes(frame)).not.toHaveProperty('frameJoined');
    expect(themeFrameAttributes(frame)).not.toHaveProperty('frameSides');
    // Positive control: the same frame with a layout does write its places.
    expect(themeFrameCss({ ...frame, layout: { gap: 0 } }, {})).toContain(
      '--frame-gap: 0px',
    );
  });
});
