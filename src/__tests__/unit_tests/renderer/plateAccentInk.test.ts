/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The accent as words on a light plate (Ivan, 2026-12-14, a warm tint's
 * "Peak hold" on a light walnut stage: "arregla también los rótulos del
 * tinte en ventana clara"). A light window deepens its accent to read on its
 * own ground, near white; a DSP skin's and a theme's light plates are
 * darker, and the same ink stood 2.7 to 3.7:1 on them. The app gives each
 * light plate a ceiling, the lightness a word may have on it, and the plate
 * takes the accent and the ink ceiling down to it. jsdom paints nothing, so
 * the ceiling as written and the rules as compiled are what is held.
 */

import { readLookPack, type ILookPack } from 'common/lookPack';
import { rackSkinCss, themePlateCss } from 'renderer/store/lookPackCss';
import {
  compileStylesheet,
  styleRules,
  type IRule,
} from '../../utils/stylesheetRules';

const TILE = `data:image/png;base64,${'iVBORw0KGgo'.padEnd(64, 'A')}`;

const plate = (base: unknown) => ({
  base,
  panel: '#202020',
  inkMuted: '#d0d0d0',
  inkFaint: '#e0e0e0',
  edge: '#808080',
  skin: [{ picture: 'grain', width: 64, height: 64 }],
});

const packOf = (light: unknown): ILookPack => {
  const read = readLookPack(
    JSON.stringify({
      format: 'fluideq-look-pack',
      schema: 1,
      id: 'plate-ink',
      kind: 'rack',
      version: 1,
      names: { en: 'Plate ink' },
      pictures: { grain: TILE },
      rack: { dark: plate('#101010'), light: plate(light) },
    }),
  );
  if (!read.ok) {
    throw new Error(`refused: ${read.reason}`);
  }
  return read.pack;
};

const sheets = (light: unknown) => {
  const { rack, pictures } = packOf(light);
  if (!rack) {
    throw new Error('no rack');
  }
  return {
    skin: rackSkinCss(rack, pictures),
    theme: themePlateCss(rack, pictures),
  };
};

const ruleOf = (css: string, selector: string) =>
  css
    .split('\n')
    .find((line) => line.startsWith(`${selector} {`))
    ?.slice(selector.length) ?? '';

const ceilingIn = (rule: string, name: string): number | undefined => {
  const match = new RegExp(`--${name}-ink-ceiling: ([0-9.]+);`).exec(rule);
  return match ? Number(match[1]) : undefined;
};

const linear = (channel: number) =>
  channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;

/** WCAG luminance of `#rrggbb`, worked out here and not with the app's own. */
const luminanceOf = (hex: string) => {
  const [red, green, blue] = [1, 3, 5].map((at) =>
    linear(parseInt(hex.slice(at, at + 2), 16) / 255),
  );
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

/** What a grey of OKLab lightness `l` stands on `ground`: its luminance is l cubed. */
const greyOn = (l: number, ground: string) =>
  (luminanceOf(ground) + 0.05) / (l ** 3 + 0.05);

const LIGHT_SKIN = ":root[data-rack-skin][data-window-ink='dark']";
const LIGHT_THEME = ":root[data-theme-plate][data-window-ink='dark']";

describe('how light a word may be on a light plate', () => {
  it.each(['#dcc48e', '#e6d3b0', '#d3d7db', '#ece4d4'])(
    'is the grey that stands 5.5:1 on a plate of %s',
    (base) => {
      const ceiling = ceilingIn(ruleOf(sheets(base).skin, LIGHT_SKIN), 'rack');
      expect(ceiling).toBeDefined();
      const stands = greyOn(ceiling ?? 1, base);
      expect(stands).toBeGreaterThan(5.4);
      expect(stands).toBeLessThan(5.6);
    },
  );

  it('is deeper on a darker plate', () => {
    const on = (base: string) =>
      ceilingIn(ruleOf(sheets(base).skin, LIGHT_SKIN), 'rack') ?? 1;
    expect(on('#dcc48e')).toBeLessThan(on('#ece4d4'));
  });

  it('is never above the light window’s own, on a plate as light as the window', () => {
    expect(ceilingIn(ruleOf(sheets('#ffffff').skin, LIGHT_SKIN), 'rack')).toBe(
      0.5,
    );
  });

  it('is written for a theme’s plate under the plate’s own name', () => {
    const { theme } = sheets('#e6d3b0');
    expect(ceilingIn(ruleOf(theme, LIGHT_THEME), 'plate')).toBeCloseTo(
      ceilingIn(ruleOf(sheets('#e6d3b0').skin, LIGHT_SKIN), 'rack') ?? 0,
      5,
    );
    expect(theme).not.toContain('--rack-ink-ceiling');
  });

  it('takes a plate made from a window surface at the lightness it is held under', () => {
    const brushed = { from: 'surface-block', l: 0.04, c: 1, min: 0, max: 0.9 };
    const ceiling = ceilingIn(ruleOf(sheets(brushed).skin, LIGHT_SKIN), 'rack');
    expect(ceiling).toBeDefined();
    // A grey of lightness 0.9 has 0.9 cubed of white's luminance.
    const stands = (0.9 ** 3 + 0.05) / ((ceiling ?? 1) ** 3 + 0.05);
    expect(stands).toBeGreaterThan(5.4);
    expect(stands).toBeLessThan(5.6);

    const unheld = { from: 'surface-block', l: 0.04, c: 1, min: 0, max: 1 };
    expect(sheets(unheld).skin).not.toContain('ink-ceiling');
  });

  it('is not written for a dark window, where the accent is a light already', () => {
    const { skin, theme } = sheets('#e6d3b0');
    expect(ruleOf(skin, ':root[data-rack-skin]')).not.toContain('ink-ceiling');
    expect(ruleOf(theme, ':root[data-theme-plate]')).not.toContain(
      'ink-ceiling',
    );
  });

  it('is not written for a plate that follows the window’s surfaces, where the window’s ink reads', () => {
    const { skin, theme } = sheets('surface-panel');
    // Positive control: the plate is read and written, as the window's own.
    expect(ruleOf(skin, LIGHT_SKIN)).toContain(
      '--rack-base: var(--surface-panel);',
    );
    expect(skin).not.toContain('ink-ceiling');
    expect(theme).not.toContain('ink-ceiling');
  });
});

describe('the accent on a light plate, as the stylesheets take it', () => {
  const declared = (sheet: string, selector: string, property: string) =>
    styleRules(compileStylesheet(sheet))
      .filter((rule: IRule) => rule.selectors.includes(selector))
      .map((rule) => rule.declarations.get(property))
      .filter(Boolean);

  const STAGE =
    ':root[data-rack-skin][data-window-ink=dark] :is(.dsp-studio, .gaming-lab, .mic-page) .dsp-stage';

  it('names the accent and the ceiling outside a skinned stage, and takes both down on its card', () => {
    expect(declared('Dsp.scss', STAGE, '--outside-accent-light')).toEqual([
      'var(--accent-light)',
    ]);
    expect(declared('Dsp.scss', STAGE, '--outside-ink-ceiling')).toEqual([
      'var(--ink-ceiling)',
    ]);
    const [accent] = declared(
      'Dsp.scss',
      `${STAGE} > .dsp-card`,
      '--accent-light',
    );
    const [ceiling] = declared(
      'Dsp.scss',
      `${STAGE} > .dsp-card`,
      '--ink-ceiling',
    );
    expect(accent).toContain('from var(--outside-accent-light)');
    expect(accent).toContain('min(l, var(--rack-ink-ceiling, 1))');
    expect(ceiling).toContain('var(--outside-ink-ceiling, 1)');
    expect(ceiling).toContain('var(--rack-ink-ceiling, 1)');
  });

  it('does the same for a theme’s plate, from the workspace to where its material is the ground', () => {
    const rules = styleRules(compileStylesheet('DevicePlate.scss'));
    const outside = rules.filter((rule: IRule) =>
      rule.selectors.includes(
        ':root[data-theme-plate][data-window-ink=dark] .app-workspace',
      ),
    );
    expect(
      outside.map((rule) => rule.declarations.get('--outside-accent-light')),
    ).toEqual(['var(--accent-light)']);
    const plates = rules.filter(
      (rule: IRule) =>
        rule.declarations.has('--accent-light') &&
        // The EQ page's column and, under the rack's page, the graph's
        // card (`themeSurfaceInk.test.ts` holds which).
        rule.selectors.every((selector) =>
          selector.startsWith(
            ':root[data-theme-plate][data-window-ink=dark]:not(.is-scene-column) :is(.app-workspace > .center-workspace',
          ),
        ),
    );
    expect(plates).toHaveLength(1);
    expect(plates[0].declarations.get('--accent-light')).toContain(
      'min(l, var(--plate-ink-ceiling, 1))',
    );
  });
});
