/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A worn theme's surfaces give way to a window the Brightness took away from
 * the theme's own (Ivan, 2026-12-16: a dark theme slid to 100 left muddy
 * grey cards under dark words). Read from the sheet the app writes, the
 * numbers the Brightness writes, and the compiled card face.
 */

import type { ISurface } from 'common/lookPack';
import { MAX_SURFACE_STRENGTH } from 'common/lookPackWords';
import { windowSurfacesCss } from 'renderer/store/lookPackCss';
import {
  CARD_SHARE,
  cardGroundCss,
  cardGroundGiven,
  cardShowsGiven,
  giveCss,
  giveOf,
  lightnessAt,
  strengthAfter,
} from 'renderer/store/themeSurfaceGive';
import {
  contrast,
  luminance,
  parseCssColour,
  toGamma,
  toLinear,
} from 'renderer/utils/oklab';
import {
  DARK_END_SHADE,
  THEME_SHADE_MAX,
  themeInkTokens,
  themeShadeRule,
  themeShadeTokens,
} from 'renderer/utils/themeShade';
import { compileStylesheet, styleRules } from '../../utils/stylesheetRules';

const NAVY: Pick<ISurface, 'layers'> = {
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

const SHADES = Array.from({ length: 51 }, (_, step) => step * 2);
const LIGHT_SHADES = SHADES.filter((shade) => shade > DARK_END_SHADE);
const DARK_SHADES = SHADES.filter((shade) => shade <= DARK_END_SHADE);

/** A surface's veil as the sheet writes it, at a give. */
const veilAt = (css: string, name: string, give: number): number => {
  const found = new RegExp(
    `--theme-${name}-veil: calc\\(100% - ([0-9.]+)% \\* \\(1 - ([0-9.]+) \\* var\\(--theme-surface-give, 0\\)\\)\\);`,
  ).exec(css);
  if (!found) {
    throw new Error(`no giving veil for ${name}`);
  }
  return 100 - Number(found[1]) * (1 - Number(found[2]) * give);
};

const luminanceOf = (colour: string): number => {
  const parsed = parseCssColour(colour);
  if (!parsed) {
    throw new Error(`not a colour: ${colour}`);
  }
  return luminance(parsed.rgb.map(toLinear));
};

describe('a theme’s surfaces give way as the Brightness leaves the theme’s own', () => {
  it('give nothing at the theme’s own Brightness, wherever that is', () => {
    SHADES.forEach((shade) =>
      expect(giveOf(lightnessAt(shade), lightnessAt(shade))).toBe(0),
    );
  });

  it('keep a dark theme whole across most of the dark stretch it was made for', () => {
    const own = lightnessAt(6);
    expect(giveOf(lightnessAt(0), own)).toBe(0);
    expect(giveOf(lightnessAt(50), own)).toBeLessThan(0.1);
    // Positive control: the same rule does give before the light end.
    expect(giveOf(lightnessAt(DARK_END_SHADE), own)).toBeGreaterThan(0.3);
  });

  it('give all the way the moment the window’s words turn, both ways', () => {
    DARK_SHADES.forEach((own) =>
      LIGHT_SHADES.forEach((shade) =>
        expect(giveOf(lightnessAt(shade), lightnessAt(own))).toBe(1),
      ),
    );
    LIGHT_SHADES.forEach((own) =>
      DARK_SHADES.forEach((shade) =>
        expect(giveOf(lightnessAt(shade), lightnessAt(own))).toBe(1),
      ),
    );
  });

  it('is the lightness the Brightness writes for the sheet to read', () => {
    [0, 38, DARK_END_SHADE, 90, THEME_SHADE_MAX].forEach((shade) =>
      expect(themeShadeRule(shade)).toContain(
        `--window-lightness: ${lightnessAt(shade)};`,
      ),
    );
  });
});

describe('the sheet a worn theme writes', () => {
  const surfaces = {
    ground: { strength: 0.3, ...NAVY },
    cards: { strength: 0.2, ...NAVY },
  };

  it('works the give out from the theme’s own lightness and lifts every veil with it', () => {
    const css = windowSurfacesCss({ shade: 6, surfaces }, {});
    expect(css).toContain(giveCss(lightnessAt(6)));
    expect(css).toContain(cardGroundCss(0.2));
    // At home, each veil is the one the pack always had.
    expect(veilAt(css, 'ground', 0)).toBeCloseTo(70, 5);
    expect(veilAt(css, 'cards', 0)).toBeCloseTo(80, 5);
    // Far from it, what is left of the strength is what the rule keeps.
    expect(100 - veilAt(css, 'ground', 1)).toBeCloseTo(
      strengthAfter(0.3, 1) * 100,
      5,
    );
  });

  it('gives nothing for a pack read without a Brightness of its own (the control)', () => {
    const css = windowSurfacesCss({ surfaces }, {});
    expect(css).toContain('--theme-ground-veil: 70%;');
    expect(css).not.toContain('--theme-surface-give');
    expect(css).not.toContain('--theme-cards-ground');
  });

  it('lays no card cover for a theme whose cards are the window’s own', () => {
    const css = windowSurfacesCss(
      { shade: 6, surfaces: { ground: surfaces.ground } },
      {},
    );
    expect(css).toContain('--theme-surface-give');
    expect(css).not.toContain('--theme-cards-ground');
  });

  it('lets a dark theme’s words on a light window be as light as what is left of its surfaces asks', () => {
    const strong = { panes: { strength: 0.35, ...NAVY } };
    const ceiling = (css: string) =>
      Number(/--theme-ink-ceiling: ([0-9.]+);/.exec(css)?.[1] ?? 1);
    const fixed = ceiling(windowSurfacesCss({ surfaces: strong }, {}));
    const dark = ceiling(windowSurfacesCss({ shade: 6, surfaces: strong }, {}));
    const light = ceiling(
      windowSurfacesCss({ shade: 92, surfaces: strong }, {}),
    );
    expect(dark).toBeGreaterThan(fixed);
    // A light theme is at home on a light window: nothing given, nothing changed.
    expect(light).toBe(fixed);
  });
});

describe('a light window’s words over what is left of a dark theme’s material', () => {
  // The darkest light window, and its quietest word that still has to read.
  const panes = luminanceOf(
    themeShadeTokens(DARK_END_SHADE + 1)['--surface-panel'],
  );
  const floor = luminanceOf(
    themeShadeTokens(DARK_END_SHADE + 1)['--surface-base'],
  );
  const muted = luminanceOf(themeInkTokens(DARK_END_SHADE + 1)['--text-muted']);
  const groundUnder = (showing: number) =>
    toLinear(toGamma(panes) * (1 - showing));

  it('stands 4.5:1 on a black material at the strongest a surface may be', () => {
    const veiled = strengthAfter(MAX_SURFACE_STRENGTH, 1);
    expect(contrast(groundUnder(veiled), muted)).toBeGreaterThanOrEqual(4.5);
  });

  it.each([MAX_SURFACE_STRENGTH, 0.2, 0.1])(
    'stands 4.5:1 on a card at %s, whose base under it hides what its veil cannot',
    (strength) => {
      // The card's stack, top down, in the sRGB its colour-mix lays it in:
      // its colour at a third of its risen veil, the window's base under it,
      // then the black material.
      const colour = CARD_SHARE * (1 - strengthAfter(strength, 1));
      const base = cardGroundGiven(strength);
      // No more of the material than any other surface keeps.
      expect((1 - colour) * (1 - base)).toBeCloseTo(
        strengthAfter(strength, 1),
        5,
      );
      expect(1 - colour).toBeCloseTo(cardShowsGiven(strength), 5);
      const ground = (share: number) =>
        toLinear(
          colour * toGamma(panes) + (1 - colour) * share * toGamma(floor),
        );
      expect(contrast(ground(base), muted)).toBeGreaterThanOrEqual(4.5);
      // Positive control: without the base the card is the muddy grey Ivan
      // saw.
      expect(contrast(ground(0), muted)).toBeLessThan(3);
    },
  );
});

describe('the Store’s words over a theme slid light', () => {
  const colourOf = (selector: string) =>
    styleRules(compileStylesheet('Gallery.scss'))
      .filter((rule) => rule.selectors.includes(selector))
      .map((rule) => rule.declarations.get('color'))
      .find((colour) => colour !== undefined);

  it('writes a row’s See all in the accent as words are written in it, which a light window deepens', () => {
    // The accent's own fill stood 2.1:1 under Walnut workshop's gold on a
    // light window.
    expect(colourOf('.look-row__all')).toBe('var(--accent-light)');
  });
});
