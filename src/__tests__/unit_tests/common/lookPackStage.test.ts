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
import { rackSkinCss } from 'renderer/store/lookPackCss';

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
      '--rack-section-fill: transparent;',
      '--rack-bracket: block;',
      '--rack-section-text: center;',
    ].forEach((declaration) => expect(shape[0]).toContain(declaration));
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
