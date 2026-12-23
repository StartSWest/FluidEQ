/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A DSP skin's stage card (Ivan, 2026-12-13: "this needs to be very dynamic
 * so we can provide amazing themes"): the name's plate, the screen, the
 * groups of dials, read from a pack and drawn as the variables the card
 * reads. Read like the rest of a pack: a field this app cannot use is
 * dropped and the skin kept. Each rule has a case kept and one dropped, so a
 * reader that keeps or drops everything fails.
 */

import { readLookPack, type ILookPack } from 'common/lookPack';
import { rackSkinCss, themePlateCss } from 'renderer/store/lookPackCss';

const TILE = `data:image/png;base64,${'iVBORw0KGgo'.padEnd(64, 'A')}`;

const plate = (base: string, stage?: Record<string, unknown>) => ({
  base,
  panel: '#202020',
  inkMuted: '#d0d0d0',
  inkFaint: '#e0e0e0',
  edge: '#808080',
  skin: [{ picture: 'grain', width: 64, height: 64 }],
  ...(stage ? { stage } : {}),
});

const packOf = (rack: Record<string, unknown>): ILookPack => {
  const read = readLookPack(
    JSON.stringify({
      format: 'fluideq-look-pack',
      schema: 1,
      id: 'stage-skin',
      kind: 'rack',
      version: 1,
      names: { en: 'Stage skin' },
      pictures: { grain: TILE },
      rack,
    }),
  );
  if (!read.ok) {
    throw new Error(`refused: ${read.reason}`);
  }
  return read.pack;
};

const cssOf = (pack: ILookPack): string => {
  if (!pack.rack) {
    throw new Error('no rack');
  }
  return rackSkinCss(pack.rack, pack.pictures);
};

const DARK_STAGE = {
  nameInk: '#2a1a08',
  nameFill: {
    gradient: {
      angle: 180,
      stops: [
        ['#f3d48e', 0],
        ['#a77a2c', 100],
      ],
    },
  },
  lamp: '#ffb347',
  screen: {
    radial: {
      at: [50, 40],
      stops: [
        ['#241406', 0],
        ['#0a0603', 75],
      ],
    },
  },
  bezel: { colour: '#3a3330' },
  glare: { picture: 'grain', width: 32, height: 32 },
  graticule: { colour: '#ffae3b10', x: 36, y: 28 },
  sectionFill: { colour: { mix: '#000000', share: 0.3, over: 'transparent' } },
};

const SHAPE = {
  nameRadius: 4,
  nameSize: 1.25,
  nameCase: 'as-written',
  nameTracking: 0.16,
  bezelWidth: 5,
  screenRadius: 14,
  sections: 'open',
  sectionRadius: 6,
  mainDial: 1.2,
};

describe("a DSP skin's stage card, read", () => {
  it('reads colours, fills of every kind, a graticule and the shape', () => {
    const pack = packOf({
      dark: plate('#101010', DARK_STAGE),
      light: plate('#f0f0f0', { lamp: '#b8640a' }),
      stage: SHAPE,
    });
    expect(pack.rack?.dark.stage).toEqual(DARK_STAGE);
    expect(pack.rack?.light.stage).toEqual({ lamp: '#b8640a' });
    expect(pack.rack?.stage).toEqual(SHAPE);
  });

  it('is absent from a skin that says nothing of it, which reads as before', () => {
    const pack = packOf({ dark: plate('#101010'), light: plate('#f0f0f0') });
    expect(pack.rack?.dark.stage).toBeUndefined();
    expect(pack.rack?.stage).toBeUndefined();
  });

  it('drops each field it cannot use and keeps the rest of the stage and the skin', () => {
    const pack = packOf({
      dark: plate('#101010', {
        lamp: '#ffb347',
        nameInk: 'not a colour',
        screen: { picture: 'nowhere', width: 32, height: 32 },
        bezel: { radial: { at: [150, 0], stops: [['#000000', 0]] } },
        graticule: { colour: '#ffffff' },
        sparkle: { colour: '#ffffff' },
      }),
      light: plate('#f0f0f0', { nameInk: 42 }),
      stage: {
        nameRadius: 4,
        bezelWidth: 40,
        mainDial: 3,
        sections: 'floating',
        nameCase: 'shouting',
      },
    });
    expect(pack.rack?.dark.stage).toEqual({ lamp: '#ffb347' });
    // Nothing usable left: no stage, the plate still read whole.
    expect(pack.rack?.light.stage).toBeUndefined();
    expect(pack.rack?.light.skin).toHaveLength(1);
    expect(pack.rack?.stage).toEqual({ nameRadius: 4 });
  });

  it("reads a rule's second line, and keeps the rule when the second is no colour", () => {
    const pack = packOf({
      dark: plate('#101010', { rule: '#000000a6', ruleRelief: '#e6f0f833' }),
      light: plate('#f0f0f0', { rule: '#23272c59', ruleRelief: 'raised' }),
    });
    expect(pack.rack?.dark.stage).toEqual({
      rule: '#000000a6',
      ruleRelief: '#e6f0f833',
    });
    expect(pack.rack?.light.stage).toEqual({ rule: '#23272c59' });
  });

  it("reads how a group's dials are shared out, and drops what it cannot use", () => {
    const shapeOf = (stage: Record<string, unknown>) =>
      packOf({ dark: plate('#101010'), light: plate('#f0f0f0'), stage }).rack
        ?.stage;
    expect(shapeOf({ dials: 'start', dialGap: 14, dialRules: true })).toEqual({
      dials: 'start',
      dialGap: 14,
      dialRules: true,
    });
    // Out of bounds, a word it does not know, a rule that is not `true`.
    expect(
      shapeOf({ nameRadius: 4, dials: 'scattered', dialGap: 90, dialRules: 1 }),
    ).toEqual({ nameRadius: 4 });
    // Shared out across the group, nothing says where a rule would stand.
    expect(shapeOf({ dials: 'spread', dialRules: true })).toEqual({
      dials: 'spread',
    });
  });
});

describe("a DSP skin's stage card, drawn", () => {
  const ruleOf = (css: string, selector: string) =>
    css
      .split('\n')
      .find((line) => line.startsWith(`${selector} {`))
      ?.slice(selector.length) ?? '';

  it('writes each part as the variable the card reads, for each window ink', () => {
    const pack = packOf({
      dark: plate('#101010', DARK_STAGE),
      light: plate('#f0f0f0', { lamp: '#b8640a' }),
      stage: SHAPE,
    });
    const css = cssOf(pack);
    const dark = ruleOf(css, ':root[data-rack-skin]');
    expect(dark).toContain('--rack-lamp: #ffb347;');
    expect(dark).toContain('--rack-name-ink: #2a1a08;');
    expect(dark).toContain(
      '--rack-name-fill: linear-gradient(180deg, #f3d48e 0%, #a77a2c 100%);',
    );
    expect(dark).toContain(
      '--rack-screen: radial-gradient(circle at 50% 40%, #241406 0%, #0a0603 75%);',
    );
    expect(dark).toContain('--rack-bezel: linear-gradient(#3a3330, #3a3330);');
    expect(dark).toContain('--rack-glare: url("data:image/png;base64,');
    expect(dark).toContain(
      '--rack-graticule: repeating-linear-gradient(90deg, #ffae3b10 0 1px, transparent 1px 36px), repeating-linear-gradient(0deg, #ffae3b10 0 1px, transparent 1px 28px);',
    );
  });

  it("puts back on a light window what only the dark plate set, so a dark screen's inks never land on white", () => {
    const pack = packOf({
      dark: plate('#101010', DARK_STAGE),
      light: plate('#f0f0f0', { lamp: '#b8640a' }),
    });
    const css = cssOf(pack);
    const light = ruleOf(css, ":root[data-rack-skin][data-window-ink='dark']");
    expect(light).toContain('--rack-lamp: #b8640a;');
    expect(light).toContain('--rack-screen: initial;');
    expect(light).toContain('--rack-name-ink: initial;');
    expect(light).toContain('--rack-graticule: initial;');
    expect(light).not.toContain('--rack-lamp: initial;');
  });

  it('writes a rule and its second line, and takes the second back off a light plate that has none', () => {
    const css = cssOf(
      packOf({
        dark: plate('#101010', { rule: '#000000a6', ruleRelief: '#e6f0f833' }),
        light: plate('#f0f0f0', { rule: '#23272c59' }),
      }),
    );
    const dark = ruleOf(css, ':root[data-rack-skin]');
    expect(dark).toContain('--rack-rule: #000000a6;');
    expect(dark).toContain('--rack-rule-relief: #e6f0f833;');
    const light = ruleOf(css, ":root[data-rack-skin][data-window-ink='dark']");
    expect(light).toContain('--rack-rule: #23272c59;');
    // A groove's light lip left on a light plate would be a white line
    // beside a rule that was meant to stand alone.
    expect(light).toContain('--rack-rule-relief: initial;');
  });

  it('writes a see-through rule as it is said: a skin with no rules at all', () => {
    const css = cssOf(
      packOf({
        dark: plate('#101010', { rule: '#00000000' }),
        light: plate('#f0f0f0', { rule: '#00000000' }),
      }),
    );
    expect(ruleOf(css, ':root[data-rack-skin]')).toContain(
      '--rack-rule: #00000000;',
    );
    expect(css).not.toContain('--rack-rule-relief');
  });

  it('writes the shape once for both inks, open groups without edge or fill', () => {
    const pack = packOf({
      dark: plate('#101010'),
      light: plate('#f0f0f0'),
      stage: SHAPE,
    });
    const css = cssOf(pack);
    const shape = css
      .split('\n')
      .filter((line) => line.includes('--rack-name-radius'));
    expect(shape).toHaveLength(1);
    [
      '--rack-name-radius: 4px;',
      '--rack-name-size: 1.25rem;',
      '--rack-name-case: none;',
      '--rack-name-tracking: 0.16em;',
      '--rack-bezel-width: 5px;',
      '--rack-screen-radius: 14px;',
      '--rack-section-radius: 6px;',
      '--rack-main-dial: 1.2;',
      '--rack-section-edge: 0px;',
      // A thin coat of the skin's own colour, so words never stand on the raw
      // material (Ivan, 2026-12-16: "material text to be visible").
      '--rack-section-ground: color-mix(in srgb, var(--rack-base) 66%, transparent);',
      '--rack-bracket: block;',
      '--rack-section-text: center;',
    ].forEach((declaration) => expect(shape[0]).toContain(declaration));
  });

  it("writes the dials' place, their room and the rule between them", () => {
    const shapeCss = (stage: Record<string, unknown>) =>
      cssOf(packOf({ dark: plate('#101010'), light: plate('#f0f0f0'), stage }));
    const strip = shapeCss({ dials: 'start', dialGap: 14, dialRules: true });
    [
      '--rack-dials: start;',
      '--rack-dial-gap: 14px;',
      '--rack-dial-rule: 1px;',
    ].forEach((declaration) => expect(strip).toContain(declaration));
    expect(shapeCss({ dials: 'spread' })).toContain(
      '--rack-dials: space-evenly;',
    );
    expect(shapeCss({ dials: 'centre' })).toContain('--rack-dials: center;');
    // Said nothing of: the card's own way, and no rule.
    expect(shapeCss({ nameRadius: 4 })).not.toMatch(/--rack-dial/);
  });

  it("gives a skin's name plate a plate's lettering and room, unless the skin says them", () => {
    const plated = cssOf(
      packOf({
        dark: plate('#101010', { nameFill: { colour: '#f3d48e' } }),
        light: plate('#f0f0f0'),
      }),
    );
    [
      '--rack-name-size: 1rem;',
      '--rack-name-case: uppercase;',
      '--rack-name-tracking: 0.14em;',
      '--rack-name-pad: 11px;',
    ].forEach((declaration) => expect(plated).toContain(declaration));

    // An edge alone is a plate too, and what the skin says is kept.
    const said = cssOf(
      packOf({
        dark: plate('#101010'),
        light: plate('#f0f0f0', { nameEdge: '#806020' }),
        stage: { nameSize: 1.25, nameCase: 'as-written', nameTracking: 0.02 },
      }),
    );
    [
      '--rack-name-size: 1.25rem;',
      '--rack-name-case: none;',
      '--rack-name-tracking: 0.02em;',
      '--rack-name-pad: 11px;',
    ].forEach((declaration) => expect(said).toContain(declaration));
  });

  it('leaves the name as the page writes it for a skin that draws no plate', () => {
    const css = cssOf(
      packOf({
        dark: plate('#101010', { lamp: '#ffb347', nameInk: '#ffe0b0' }),
        light: plate('#f0f0f0'),
        stage: { screenRadius: 14 },
      }),
    );
    expect(css).toContain('--rack-screen-radius: 14px;');
    expect(css).not.toMatch(/--rack-name-(size|case|tracking|pad)/);
  });

  it('writes nothing of the card for a skin without a stage', () => {
    const pack = packOf({ dark: plate('#101010'), light: plate('#f0f0f0') });
    const css = cssOf(pack);
    expect(css).toContain('--rack-skin:');
    expect(css).not.toMatch(/--rack-(name|lamp|screen|bezel|section|main)/);
  });
});

/**
 * The plate under the equaliser's and the rack's pages is the window theme's
 * (Ivan, 2026-12-14: "those skins are from the window's theme; what I want
 * with DSP is the UI format and possibly a skin inside the DSP's own card"):
 * the theme's rack recipe drawn as the plate's own variables, and only a
 * plate's parts of it. What makes a stage a device stays the DSP skin's.
 */
describe("a window theme's plate, drawn", () => {
  const ruleOf = (css: string, selector: string) =>
    css
      .split('\n')
      .find((line) => line.startsWith(`${selector} {`))
      ?.slice(selector.length) ?? '';

  const PLATE_STAGE = {
    ...DARK_STAGE,
    rule: '#000000a6',
    ruleRelief: '#e6f0f833',
    stitch: '#e2be8c6b',
    band: { colour: '#0b0f13' },
  };

  const plateOf = (pack: ILookPack): string => {
    if (!pack.rack) {
      throw new Error('no rack');
    }
    return themePlateCss(pack.rack, pack.pictures);
  };

  it("writes the plate's material and a plate's parts under the theme's own names", () => {
    const css = plateOf(
      packOf({
        dark: plate('#101010', PLATE_STAGE),
        light: plate('#f0f0f0', { rule: '#23272c59' }),
        stage: SHAPE,
      }),
    );
    const dark = ruleOf(css, ':root[data-theme-plate]');
    [
      '--plate-base: #101010;',
      '--plate-panel: #202020;',
      '--plate-ink-muted: #d0d0d0;',
      '--plate-edge: #808080;',
      '--plate-skin: url("data:image/png;base64,',
      '--plate-rule: #000000a6;',
      '--plate-rule-relief: #e6f0f833;',
      '--plate-stitch: #e2be8c6b;',
      '--plate-band: linear-gradient(#0b0f13, #0b0f13);',
      '--plate-screen: radial-gradient(circle at 50% 40%, #241406 0%, #0a0603 75%);',
      '--plate-bezel: linear-gradient(#3a3330, #3a3330);',
    ].forEach((declaration) => expect(dark).toContain(declaration));
    expect(css).toContain(
      ':root[data-theme-plate] { --plate-bezel-width: 5px; }',
    );
  });

  it("writes nothing of a stage's own: no name plate, lamp, glare, grid or group of dials, and no DSP skin's variable", () => {
    const css = plateOf(
      packOf({
        dark: plate('#101010', PLATE_STAGE),
        light: plate('#f0f0f0', { lamp: '#b8640a' }),
        stage: SHAPE,
      }),
    );
    expect(css).not.toMatch(
      /--plate-(name|lamp|glare|graticule|section|silk|main|screen-radius)/,
    );
    expect(css).not.toContain('--rack-');
    expect(css).not.toContain('data-rack-skin');
  });

  it('puts back on a light window what only the dark plate set', () => {
    const css = plateOf(
      packOf({
        dark: plate('#101010', PLATE_STAGE),
        light: plate('#f0f0f0', { rule: '#23272c59' }),
      }),
    );
    const light = ruleOf(
      css,
      ":root[data-theme-plate][data-window-ink='dark']",
    );
    expect(light).toContain('--plate-base: #f0f0f0;');
    expect(light).toContain('--plate-rule: #23272c59;');
    expect(light).toContain('--plate-rule-relief: initial;');
    expect(light).toContain('--plate-screen: initial;');
    // Only a plate's parts are taken back: a stage's were never written.
    expect(light).not.toContain('--plate-lamp');
  });

  // Ivan, 2026-12-14, a framed theme's slot circled beside "Bands": the
  // plate reserves no margin for fittings, so they stood under its bands.
  it("keeps a frame's fittings off the plate, and writes no shape for a theme that has none", () => {
    const framed = plateOf(
      packOf({
        dark: plate('#101010'),
        light: plate('#f0f0f0'),
        frame: {
          radius: 6,
          side: 14,
          fittings: [
            {
              picture: 'grain',
              x: 'left',
              dx: 3,
              y: 'top',
              dy: 3,
              width: 8,
              height: 8,
            },
          ],
        },
      }),
    );
    // Positive control: the plate itself is written.
    expect(framed).toContain('--plate-base: #101010;');
    expect(framed).not.toContain('--plate-frame');
    expect(framed).not.toContain('no-repeat');

    const bare = plateOf(
      packOf({ dark: plate('#101010'), light: plate('#f0f0f0') }),
    );
    expect(bare).not.toMatch(/--plate-(frame|bezel-width)/);
  });
});
