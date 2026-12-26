/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ISurface } from 'common/lookPack';
import { hexContrast } from 'common/lookPackWords';
import { windowSurfacesCss } from 'renderer/store/lookPackCss';
import { strengthAfter } from 'renderer/store/themeSurfaceGive';
import themeWordsCss from 'renderer/store/themeWordsCss';
import { labToHex, rgbToLab } from 'renderer/utils/oklab';
import { groundOf } from 'renderer/utils/themeInk';
import { themeShadeTokens } from 'renderer/utils/themeShade';

const CREAM = { text: '#fff3dc', muted: '#e8d3ae', faint: '#d2b88c' };
const WALNUT = '#5a3a22';
const paneOf = (strength: number, hardest?: string): ISurface => ({
  strength,
  layers: [
    {
      gradient: {
        angle: 0,
        stops: [
          ['#2a170a', 0],
          [WALNUT, 100],
        ],
      },
    },
  ],
  ...(hardest === undefined ? {} : { hardest }),
});

const ceilingOf = (css: string) =>
  Number(/--theme-ink-ceiling: ([\d.]+)/.exec(css)?.[1] ?? 1);

describe('a theme’s words on the window', () => {
  it('changes nothing for a theme that brings neither words nor whole material', () => {
    const theme = { shade: 20, surfaces: { panes: paneOf(0.34) } };
    expect(themeWordsCss(theme)).toEqual([]);
    expect(windowSurfacesCss(theme, {})).not.toContain('--text-primary');
  });

  it('writes the theme’s inks as they are where they read', () => {
    const css = themeWordsCss({ shade: 20, words: { dark: CREAM } }).join('\n');
    Object.values(CREAM).forEach((ink) => expect(css).toContain(ink));
    expect(css).not.toContain("[data-window-ink='dark'] body");
  });

  it('moves an ink the window’s own ground would lose', () => {
    const css = themeWordsCss({
      shade: 20,
      words: { dark: { ...CREAM, faint: '#8a7a60' } },
    }).join('\n');
    expect(css).not.toContain('#8a7a60');
  });

  it('solves the fainter marks again under material standing whole', () => {
    const theme = {
      shade: 20,
      words: { dark: CREAM },
      surfaces: { panes: paneOf(0.95, WALNUT) },
    };
    const css = themeWordsCss(theme).join('\n');
    expect(css).toContain('--text-dim-share: max(');
    const floor = Number(/max\(l, ([\d.]+)\)/.exec(css)?.[1]);
    // A grey at that lightness stands 4.5:1 on the hardest colour.
    const level = Math.round(
      255 * (1.055 * floor ** (3 / 2.4) - 0.055),
    ).toString(16);
    expect(hexContrast(`#${level.repeat(3)}`, WALNUT)).toBeGreaterThan(4.45);
  });
});

/** The three words as a dark window's body takes them. */
const darkInks = (theme: Parameters<typeof themeWordsCss>[0]) => {
  const css = themeWordsCss(theme).join('\n');
  return ['primary', 'muted', 'faint'].map((name) => {
    const line = css.split(`--text-${name}: `)[1]?.split(';')[0] ?? '';
    return /#[0-9a-f]{6}/.exec(line)?.[0] ?? 'none';
  });
};

describe('a theme’s words on a third of its material', () => {
  const OAK = '#a8825a';
  const words = { dark: CREAM };
  /** What a card shows of a colour over a dark window: about three quarters. */
  const onCard = (hardest: string) =>
    darkInks({ shade: 20, words, surfaces: { cards: paneOf(0.3, hardest) } });

  it('stay the theme’s where the surface’s hardest colour lets them', () => {
    expect(onCard('#3a2414')).toEqual(Object.values(CREAM));
  });

  it('move only as far as they must where it does not', () => {
    const [text, , faint] = onCard(OAK);
    // Lighter than the theme wrote it, and still no plain white by itself.
    expect(hexContrast(faint, '#000000')).toBeGreaterThan(
      hexContrast(CREAM.faint, '#000000'),
    );
    expect(hexContrast(text, '#000000')).toBeGreaterThanOrEqual(
      hexContrast(CREAM.text, '#000000'),
    );
  });

  it('move for the worst it could be where it does not say', () => {
    const unsaid = darkInks({
      shade: 20,
      words,
      surfaces: { panes: paneOf(0.35) },
    });
    const said = darkInks({
      shade: 20,
      words,
      surfaces: { panes: paneOf(0.35, WALNUT) },
    });
    expect(said).toEqual(Object.values(CREAM));
    expect(hexContrast(unsaid[2], '#000000')).toBeGreaterThan(
      hexContrast(said[2], '#000000'),
    );
  });
});

describe('the hairlines under whole material', () => {
  it('lean to the theme’s hue, warm on wood', () => {
    const css = themeWordsCss({
      shade: 20,
      tint: '#c0803c',
      surfaces: { panes: paneOf(0.95, WALNUT) },
    }).join('\n');
    const [red, , blue] = (
      /--border-panel: rgba\(([^)]*)\)/.exec(css)?.[1] ?? ''
    )
      .split(',')
      .map(Number);
    expect(red).toBeGreaterThan(Number(blue));
  });
});

describe('material standing whole', () => {
  it('gives down to what the strongest of the others keeps', () => {
    expect(strengthAfter(1, 1)).toBeCloseTo(strengthAfter(0.35, 1), 6);
    expect(strengthAfter(0.2, 1)).toBeCloseTo(0.05, 6);
  });

  it('leaves a light theme’s accent as light as its material allows', () => {
    const pale = { shade: 95, surfaces: { panes: paneOf(1, '#e6dcc4') } };
    const unsaid = { shade: 95, surfaces: { panes: paneOf(1) } };
    expect(ceilingOf(windowSurfacesCss(pale, {}))).toBeGreaterThan(0.45);
    expect(ceilingOf(windowSurfacesCss(unsaid, {}))).toBe(0);
  });
});

/**
 * A theme's paper gives the window's surfaces its hue and as much of its
 * colour as a pane carries, each at the lightness it had
 * (`ThemeSurfaceInk.scss`); its words are solved on that lightness. So the
 * two never undo each other, whatever the hue.
 */
describe('a theme’s words on its paper', () => {
  const MOST_COLOUR = 0.034;
  const HUES = [0, 45, 90, 135, 180, 225, 270, 315];
  const inksOf = (css: string) =>
    ['primary', 'muted', 'faint'].map((name) => {
      const line = css.split(`--text-${name}: `)[1]?.split(';')[0] ?? '';
      return /#[0-9a-f]{6}/.exec(line)?.[0] ?? 'none';
    });

  it.each([
    ['dark', 20, CREAM],
    ['light', 90, { text: '#24130a', muted: '#5d4326', faint: '#7a5c38' }],
  ] as const)('read on it in a %s window', (side, shade, words) => {
    const tokens = themeShadeTokens(shade);
    const { l } = rgbToLab(
      groundOf(
        tokens['--surface-base'],
        tokens['--surface-panel'],
        side === 'dark' ? 'white' : 'black',
      ),
    );
    const inks = inksOf(
      themeWordsCss({ shade, words: { [side]: words } }).join('\n'),
    );
    HUES.forEach((hue) => {
      const angle = (hue * Math.PI) / 180;
      const paper = labToHex({
        l: Math.min(l, 1 - 1.1 * MOST_COLOUR),
        a: MOST_COLOUR * Math.cos(angle),
        b: MOST_COLOUR * Math.sin(angle),
      });
      inks.forEach((ink) =>
        expect(hexContrast(ink, paper)).toBeGreaterThanOrEqual(4.5),
      );
    });
  });
});
