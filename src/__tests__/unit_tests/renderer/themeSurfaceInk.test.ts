/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Words on a worn theme's surfaces in a light window (Ivan, 2026-12-14:
 * "some themes don't look good, text vs bg"; the ink has to follow the
 * ground it stands on, not the window's). A theme darkens the bars, the
 * panes and the side columns under words the window made for near white:
 * measured against the real ground under each word, the accent stood 1.7 to
 * 2.3:1 and the quiet greys 2.4 to 4.2:1 in eighteen themes. The app writes
 * how light a word may be on the darkest ground the theme can make, and the
 * window takes its inks down to it. jsdom paints nothing: the figure as the
 * app writes it and the rules as compiled are what is held.
 */

import type { IThemeRecipe } from 'common/lookPack';
import { windowSurfacesCss } from 'renderer/store/lookPackCss';
import { contrast, toGamma, toLinear } from 'renderer/utils/oklab';
import {
  compileStylesheet,
  styleRules,
  type IRule,
} from '../../utils/stylesheetRules';

type TSurfaces = Pick<IThemeRecipe, 'surfaces' | 'amp' | 'sides'>;

const NAVY = {
  layers: [
    {
      gradient: {
        angle: 180,
        stops: [
          ['#0c1640', 0],
          ['#030618', 100],
        ] as [string, number][],
      },
    },
  ],
};

const LIGHT = ":root[data-theme-surfaces][data-window-ink='dark']";
const ceilingOf = (theme: TSurfaces): number | undefined => {
  const css = windowSurfacesCss(theme, {});
  const found = /--theme-ink-ceiling: ([0-9.]+);/.exec(css);
  if (!found) {
    return undefined;
  }
  // Written for the light window only, in a rule of its own.
  expect(css).toContain(`${LIGHT} { --theme-ink-ceiling: ${found[1]}; }`);
  return Number(found[1]);
};

// The darkest ground a surface of that strength can make on a light window:
// black layers under what is left of the window's own light panes (rgb 236
// as measured in the window: a luminance of 0.84).
const darkestGround = (strength: number) =>
  toLinear(toGamma(0.84) * (1 - strength));
// A grey's luminance from its OKLCH lightness.
const inkAt = (lightness: number) => lightness ** 3;

describe('how light a word may be on a theme’s surfaces, in a light window', () => {
  it.each([0.3, 0.35, 0.2])(
    'stands 4.5:1 on the darkest ground a surface at %s can make, and no deeper than that asks',
    (strength) => {
      const ceiling = ceilingOf({ surfaces: { panes: { strength, ...NAVY } } });
      expect(ceiling).toBeDefined();
      const ground = darkestGround(strength);
      expect(contrast(ground, inkAt(ceiling ?? 1))).toBeGreaterThanOrEqual(
        4.48,
      );
      // Tight: a step lighter would not read.
      expect(contrast(ground, inkAt((ceiling ?? 1) + 0.02))).toBeLessThan(4.5);
    },
  );

  it('follows the strongest surface the window’s words stand on, a side column’s too', () => {
    const weak = ceilingOf({
      surfaces: { panes: { strength: 0.15, ...NAVY } },
    });
    const withSide = ceilingOf({
      surfaces: { panes: { strength: 0.15, ...NAVY } },
      sides: { left: { strength: 0.3, ...NAVY } },
    });
    const alone = ceilingOf({ sides: { left: { strength: 0.3, ...NAVY } } });
    expect(withSide).toBeLessThan(weak ?? 0);
    expect(withSide).toBe(alone);
  });

  it('writes none where the window’s own ceiling already holds, nor for the compact player’s surfaces', () => {
    // Positive control: the surface itself is written.
    const faint = windowSurfacesCss(
      { surfaces: { panes: { strength: 0.05, ...NAVY } } },
      {},
    );
    expect(faint).toContain('--theme-panes-veil: 95%;');
    expect(faint).not.toContain('ink-ceiling');
    const amp = windowSurfacesCss(
      { amp: { floor: { strength: 0.35, ...NAVY } } },
      {},
    );
    expect(amp).toContain('--theme-amp-floor-veil: 65%;');
    expect(amp).not.toContain('ink-ceiling');
    expect(windowSurfacesCss({}, {})).toBe('');
  });
});

const rulesOf = (sheet: string) => styleRules(compileStylesheet(sheet));
const having = (rules: IRule[], selector: string) =>
  rules.filter((rule) => rule.selectors.includes(selector));

describe('the window’s inks under that ceiling', () => {
  // The page band rides in this sheet (`_themePageBand.scss`) but is no
  // ink: its rules wait on a theme's frame or its page band, not on a light
  // window, and are left out here.
  const isBand = (rule: IRule) =>
    rule.selectors.some((selector) =>
      /^:root\[data-(theme-frame|frame-page-band)\]/.test(selector),
    );
  // Nor is the theme's paper, which colours the surfaces of either window
  // (`themePaper.test.ts`), and the shares its two quiet words are drawn at.
  const isPaper = (rule: IRule) =>
    rule.selectors.every((selector) =>
      /^:root\[data-theme-surfaces\]( body)?$/.test(selector),
    );
  const ink = rulesOf('ThemeSurfaceInk.scss').filter(
    (rule) =>
      !rule.within.some((at) => at.includes('@keyframes')) &&
      !isBand(rule) &&
      !isPaper(rule),
  );
  // As compiled: the attribute's value loses its quotes.
  const ROOT = ':root[data-theme-surfaces][data-window-ink=dark]';

  it('touches nothing on a dark window or with no theme: every rule waits on both', () => {
    expect(ink.length).toBeGreaterThan(1);
    ink.forEach((rule) =>
      rule.selectors.forEach((selector) =>
        expect(selector.startsWith(ROOT)).toBe(true),
      ),
    );
  });

  it('names the accent, the ceiling and the two quiet inks on the root as the window wrote them', () => {
    const [root] = having(ink, ROOT);
    expect(root.declarations.get('--outside-accent-light')).toBe(
      'var(--accent-light)',
    );
    expect(root.declarations.get('--outside-ink-ceiling')).toBe(
      'var(--ink-ceiling)',
    );
    expect(root.declarations.get('--outside-text-muted')).toBe(
      'var(--text-muted)',
    );
    expect(root.declarations.get('--outside-text-faint')).toBe(
      'var(--text-faint)',
    );
  });

  it('takes all four down to the theme’s ceiling on the body, never from themselves', () => {
    const [body] = having(ink, `${ROOT} body`);
    const held = (name: string) =>
      (body.declarations.get(name) ?? '').replace(/\s+/g, ' ');
    ['--accent-light', '--text-muted', '--text-faint'].forEach((name) => {
      expect(held(name)).toContain(`from var(--outside-${name.slice(2)})`);
      expect(held(name)).toContain('min(l, var(--theme-ink-ceiling, 1))');
      // A property made from itself is a cycle, and inherits instead.
      expect(held(name)).not.toContain(`var(${name})`);
    });
    const ceiling = held('--ink-ceiling');
    expect(ceiling.startsWith('min(')).toBe(true);
    expect(ceiling).toContain('var(--outside-ink-ceiling, 1)');
    expect(ceiling).toContain('var(--theme-ink-ceiling, 1)');
  });
});

describe('a plate’s own inks, where its material is the ground', () => {
  const plate = rulesOf('DevicePlate.scss');
  const EQ =
    '.app-workspace > .center-workspace:not(.is-graph-full):has(> .middle-content > .workspace-tab-panel--eq)';
  const RACK =
    '.app-workspace > .center-workspace:not(.is-graph-full):has(> .middle-content > .workspace-tab-panel--dsp > .workspace-tab-panel__scroll > .dsp-studio)';
  const inked = plate.filter((rule) =>
    [...rule.declarations.values()].includes('var(--plate-ink-muted)'),
  );

  // Under the rack's page the chain's bar and the list of stages stand on the
  // pane's calm face, as the Mic page's do: in the plate's greys they were
  // 3.4:1 there on a light window.
  it('are the EQ page’s and, under the rack’s page, the graph’s card’s alone', () => {
    expect(inked).toHaveLength(1);
    expect(inked[0].selectors).toEqual([
      `:root[data-theme-plate]:not(.is-scene-column) :is(${EQ}, ${RACK} > .graph-wrapper)`,
    ]);
  });

  it('hold the accent to the plate’s ceiling on those same two, on a light window', () => {
    const held = plate.filter((rule) =>
      (rule.declarations.get('--accent-light') ?? '').includes(
        '--plate-ink-ceiling',
      ),
    );
    expect(held).toHaveLength(1);
    expect(held[0].selectors).toEqual([
      `:root[data-theme-plate][data-window-ink=dark]:not(.is-scene-column) :is(${EQ}, ${RACK} > .graph-wrapper)`,
    ]);
  });
});

describe('the accent as a glyph', () => {
  it('is ink on the EQ mode card: held under the window’s ceiling like the accent as words', () => {
    const [glyph] = having(
      rulesOf('EqModeSelect.scss'),
      '.eq-mode-card__group svg',
    );
    expect(glyph.declarations.get('color')).toBe(
      'oklch(from var(--accent) min(l, var(--ink-ceiling, 1)) c h)',
    );
  });
});
