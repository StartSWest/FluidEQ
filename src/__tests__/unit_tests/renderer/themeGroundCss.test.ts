/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { readLookPack } from 'common/lookPack';
import lookPackRefusals from 'common/lookPackRefusals';
import { windowSurfacesCss } from 'renderer/store/lookPackCss';

/** A picture that fills the window, and the surfaces that let it through. */

const TINY = 'data:image/png;base64,iVBORw0KGgo=';
const NAVE = { picture: 'nave', width: 1600, height: 1000 };
const VEIL = {
  gradient: {
    angle: 180,
    stops: [
      ['#101020', 0],
      ['#080810', 100],
    ],
  },
};
const packOf = (theme: object) =>
  JSON.stringify({
    format: 'fluideq-look-pack',
    schema: 1,
    kind: 'theme',
    id: 'nave-test',
    version: 1,
    names: { en: 'Nave' },
    pictures: { nave: TINY },
    theme: { shade: 5, brightness: 'dark', ...theme },
  });
const cssOf = (theme: object) => {
  const read = readLookPack(packOf(theme));
  if (!read.ok || !read.pack.theme) {
    throw new Error('not read');
  }
  return windowSurfacesCss(read.pack.theme, { nave: 'blob:nave' });
};
const layersOf = (css: string, name: string) =>
  css
    .split(`--theme-${name}-layers: `)
    .slice(1)
    .map((part) => part.split(';')[0]);

describe('a picture that takes its surface’s size', () => {
  it.each([
    ['cover', '/ cover'],
    ['width', '/ 100% auto'],
    ['height', '/ auto 100%'],
  ])('is laid by %s', (fit, size) => {
    const css = cssOf({
      surfaces: { panes: { strength: 0.3, layers: [{ ...NAVE, fit }] } },
    });
    expect(layersOf(css, 'panes')[0]).toContain(size);
  });

  it('keeps its own size for a word this app does not know', () => {
    const css = cssOf({
      surfaces: {
        panes: { strength: 0.3, layers: [{ ...NAVE, fit: 'stretch' }] },
      },
    });
    expect(layersOf(css, 'panes')[0]).toContain('/ 1600px 1000px');
  });

  it('is the window’s on the ground, wherever the ground is drawn', () => {
    const ground = (layer: object) =>
      layersOf(
        cssOf({ surfaces: { ground: { strength: 0.3, layers: [layer] } } }),
        'ground',
      ).slice(-1)[0];
    expect(ground({ ...NAVE, fit: 'cover' })).toMatch(/ fixed$/);
    expect(ground(NAVE)).not.toContain('fixed');
  });
});

describe('a surface that lets the ground through', () => {
  const ground = { strength: 0.3, layers: [{ ...NAVE, fit: 'cover' }] };

  it('has the ground under its own layers, and the window’s colour under all', () => {
    const css = cssOf({
      surfaces: {
        ground,
        panes: { strength: 0.3, through: true, layers: [VEIL] },
      },
    });
    const [layers] = layersOf(css.split(' body {')[1] ?? '', 'panes');
    const order = ['#101020', '--theme-ground-veil', 'blob:nave'].map((part) =>
      layers?.indexOf(part),
    );
    expect(order).toEqual([...order].sort((a, b) => Number(a) - Number(b)));
    expect(order).not.toContain(-1);
    expect(layers).toMatch(/linear-gradient\(var\(--surface-base\) 0 0\)$/);
  });

  it('may have nothing of its own', () => {
    const css = cssOf({
      surfaces: { ground, cards: { strength: 0.2, through: true } },
    });
    expect(layersOf(css, 'cards')).toHaveLength(1);
  });

  it('is not the ground itself, nor the compact player, and says so', () => {
    const said = lookPackRefusals(
      packOf({
        surfaces: { ground: { ...ground, through: true } },
        amp: { panes: { strength: 0.2, through: true, layers: [VEIL] } },
      }),
    );
    expect(said).toEqual([
      { at: 'theme.surfaces.ground.through', wrong: 'not-known' },
      { at: 'theme.amp.panes.through', wrong: 'not-known' },
    ]);
  });

  it('changes nothing for a theme that asks for none of it', () => {
    const css = cssOf({
      surfaces: { panes: { strength: 0.3, layers: [VEIL] } },
    });
    expect(css).not.toContain(' body {');
    expect(css).not.toContain('fixed');
  });
});

describe('the window’s sections', () => {
  const cards = { strength: 0.9, layers: [VEIL], hardest: '#101020' };

  it('wear the cards’ material where it stands whole', () => {
    expect(cssOf({ surfaces: { cards } })).toContain('--theme-sections:');
  });

  it('stay the window’s under any other theme', () => {
    const held = { ...cards, hardest: undefined };
    expect(cssOf({ surfaces: { cards: held } })).not.toContain(
      '--theme-sections',
    );
  });
});
