/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A window theme's frame (Ivan, 2026-12-15: "theme everything, even the
 * header and bottom bar, so I can build more themes" ... "each theme chooses
 * how, but it must have access to do whatever it wants"). A theme published
 * after a release must draw in that release with no update, a part an
 * older app does not know is dropped and never drawn wrong, and a pack too
 * new for this app is kept for a newer one: each beside a pack that reads.
 */

import { lookPackParts, readLookPack } from 'common/lookPack';
import {
  themeFrameAttributes,
  themeFrameCss,
} from 'renderer/store/lookPackFrameCss';
import { packOf, themeFile } from '../../utils/lookPackKit';

const FRAME = {
  header: { form: 'pane', screens: true },
  bar: { form: 'rail', screen: true },
  tabs: { mark: 'key', thickness: 3, radius: 6 },
  name: { relief: 'sunk', depth: 1.5, angle: 180 },
  rim: { style: 'bevel', fitting: { picture: 'screw', size: 9, inset: 5 } },
  dark: {
    header: { material: true, edge: '#ffffff24', relief: '#000000b0' },
    bar: {
      layers: [{ picture: 'grain', width: 64, height: 64, blend: 'overlay' }],
      strength: 0.9,
      ink: '#f0e0c0',
      inkMuted: 'text-muted',
      screen: '#101010',
    },
    tabs: {
      lamp: '#e0283c',
      fill: '#202020',
      ink: '#c0c0c0',
      inkActive: '#ffffff',
    },
    name: {
      stops: ['#ffffff', '#c4c8ce', '#3a3e44'],
      texture: {
        picture: 'grain',
        width: 64,
        height: 64,
        strength: 0.5,
        blend: 'soft-light',
      },
      light: '#ffffff40',
      dark: '#000000cc',
      version: '#ffffff',
    },
    rim: { edge: '#000000b3', inner: '#ffffff26' },
  },
  light: {
    name: { stops: ['#202020', '#5a5a5a'] },
    rim: { edge: '#00000052' },
  },
};

const frameOf = (frame: unknown) => packOf(themeFile({ frame })).theme?.frame;

describe('a theme’s frame, as the app reads it', () => {
  it('reads every part a theme can choose, shapes and both window inks', () => {
    const frame = frameOf(FRAME);
    expect(frame?.header).toEqual({ form: 'pane', screens: true });
    expect(frame?.bar).toEqual({ form: 'rail', screen: true });
    expect(frame?.tabs).toEqual({ mark: 'key', thickness: 3, radius: 6 });
    expect(frame?.name).toEqual({ relief: 'sunk', depth: 1.5, angle: 180 });
    expect(frame?.rim).toEqual({
      style: 'bevel',
      fitting: { picture: 'screw', size: 9, inset: 5 },
    });
    expect(frame?.dark?.header).toEqual({
      material: true,
      edge: '#ffffff24',
      relief: '#000000b0',
    });
    expect(frame?.dark?.bar?.layers).toHaveLength(1);
    expect(frame?.dark?.bar?.inkMuted).toBe('text-muted');
    expect(frame?.dark?.name?.stops).toEqual(['#ffffff', '#c4c8ce', '#3a3e44']);
    expect(frame?.dark?.name?.texture?.blend).toBe('soft-light');
    expect(frame?.light?.name?.stops).toEqual(['#202020', '#5a5a5a']);
  });

  it('names the frame among what the theme brings', () => {
    const pack = packOf(themeFile({ frame: FRAME }));
    expect(lookPackParts(pack)).toContain('frame');
    // Positive control: a theme with no frame brings none.
    expect(lookPackParts(packOf(themeFile({})))).not.toContain('frame');
  });

  it('keeps a ground strong only where the theme gives its words their own ink', () => {
    const frame = frameOf({
      dark: {
        header: {
          layers: [{ picture: 'grain', width: 64, height: 64 }],
          strength: 0.9,
        },
        bar: FRAME.dark.bar,
      },
    });
    // No ink of its own: held at the window's cap, its words are the window's.
    expect(frame?.dark?.header?.strength).toBe(0.35);
    // Its own ink: drawn as strong as the theme asks.
    expect(frame?.dark?.bar?.strength).toBe(0.9);
  });

  it('drops what this app cannot use and draws the rest: an older app reading a newer frame', () => {
    const frame = frameOf({
      header: { form: 'floating-glass', screens: 'yes', sparkle: true },
      tabs: { mark: 'neon-tube', thickness: 9, radius: 6 },
      name: { relief: 'raised', angle: 400, shimmer: 2 },
      rim: {
        style: 'bevel',
        fitting: { picture: 'missing', size: 9, inset: 5 },
      },
      halo: { glow: '#ff0000' },
      dark: {
        header: {
          edge: 'not-a-colour',
          relief: '#000000b0',
          layers: [{ picture: 'missing', width: 8, height: 8 }],
        },
        name: { stops: ['#ffffff', 'gold'], light: '#ffffff40' },
        tabs: { lamp: '#e0283c', sparkle: '#ffffff' },
      },
    });
    // What it knows is kept…
    expect(frame?.tabs).toEqual({ radius: 6 });
    expect(frame?.name).toEqual({ relief: 'raised' });
    expect(frame?.rim).toEqual({ style: 'bevel' });
    expect(frame?.dark?.header).toEqual({ relief: '#000000b0' });
    expect(frame?.dark?.tabs).toEqual({ lamp: '#e0283c' });
    // …a run of colours with one it cannot read is no run, its relief stays…
    expect(frame?.dark?.name).toEqual({ light: '#ffffff40' });
    // …and a part with nothing it knows is no part.
    expect(frame?.header).toBeUndefined();
    expect(frame).not.toHaveProperty('halo');
  });

  it('keeps the theme, with no frame, when the frame says nothing it can draw', () => {
    const pack = packOf(
      themeFile({ frame: { glow: true, dark: { aura: {} } } }),
    );
    expect(pack.theme?.shade).toBe(30);
    expect(pack.theme).not.toHaveProperty('frame');
  });

  it('answers a theme too new for this app as too new, keeping its id', () => {
    const file = JSON.parse(themeFile({ frame: FRAME })) as Record<
      string,
      unknown
    >;
    file.schema = 2;
    expect(readLookPack(JSON.stringify(file))).toEqual({
      ok: false,
      reason: 'too-new',
      id: 'test-skin',
    });
  });
});

describe('a theme’s frame, as the app draws it', () => {
  const pack = packOf(themeFile({ frame: FRAME }));
  const frame = pack.theme?.frame;
  if (!frame) {
    throw new Error('no frame');
  }
  const css = themeFrameCss(frame, pack.pictures);
  const [dark, light] = css.split('\n');

  it('writes the shapes once and each window ink’s colours apart', () => {
    expect(dark.startsWith(':root[data-theme-frame] {')).toBe(true);
    expect(
      light.startsWith(":root[data-theme-frame][data-window-ink='dark'] {"),
    ).toBe(true);
    expect(dark).toContain('--frame-tabs-thickness: 3px;');
    expect(dark).toContain('--frame-tabs-lamp: #e0283c;');
    expect(dark).toContain('--frame-fitting: url("data:image/png;base64,');
    expect(light).toContain('--frame-rim-edge: #00000052;');
  });

  it('takes back on a light window what only the dark one names', () => {
    expect(light).toContain('--frame-tabs-lamp: initial;');
    expect(light).toContain('--frame-header-edge: initial;');
    // What the light window names itself is not taken back.
    expect(light).not.toContain('--frame-rim-edge: initial;');
  });

  it('lays a rail on the theme’s plate, its quiet words in the plate’s ink', () => {
    expect(dark).toContain(
      '--frame-header-layers: var(--plate-skin, linear-gradient(transparent 0 0)), linear-gradient(var(--plate-base, transparent) 0 0);',
    );
    expect(dark).toContain('--frame-header-veil: 38%;');
    expect(dark).toContain('--frame-header-ink-muted: var(--plate-ink-muted);');
    // Its own layers, its own strength and its own ink.
    expect(dark).toContain('--frame-bar-veil: 10%;');
    expect(dark).toContain('--frame-bar-blend: overlay;');
    expect(dark).toContain('--frame-bar-ink: #f0e0c0;');
  });

  it('lowers a strip along the title for the compact player, and only there', () => {
    const [name] = Object.keys(pack.pictures);
    const trim = (height: number, repeat: 'repeat' | 'repeat-x') => ({
      picture: name,
      width: 40,
      height,
      repeat,
    });
    const headed = (layers: ReturnType<typeof trim>[]) =>
      themeFrameCss({ dark: { header: { layers } } }, pack.pictures);
    const garland = headed([trim(16, 'repeat-x'), trim(64, 'repeat')]);
    expect(garland).toMatch(
      /--frame-header-layers: url\([^)]*\) 0% 0% \/ 40px 16px repeat-x, url\([^)]*\) 0% 0% \/ 40px 64px repeat;/,
    );
    expect(garland).toMatch(
      /--frame-header-amp-layers: url\([^)]*\) 0% 0% \/ 20px 8px repeat-x, url\([^)]*\) 0% 0% \/ 40px 64px repeat;/,
    );
    // One that is low already, and a ground, are the window's own there too.
    expect(headed([trim(6, 'repeat-x')])).not.toContain('amp-layers');
    expect(headed([trim(64, 'repeat')])).not.toContain('amp-layers');
  });

  it('names on the root only the parts the theme chooses', () => {
    expect(themeFrameAttributes(frame)).toEqual({
      frameHeader: 'pane',
      frameHeaderScreens: '',
      frameBar: 'rail',
      frameBarScreen: '',
      frameTabs: 'key',
      frameName: 'sunk',
      frameRim: 'bevel',
      frameFitting: '',
    });
    expect(
      themeFrameAttributes(
        frameOf({ dark: { rim: { edge: '#000000' } } }) ?? {},
      ),
    ).toEqual({ frameRim: 'line' });
  });

  it('writes nothing of the pack as text of its own', () => {
    const hostile = frameOf({
      dark: { tabs: { lamp: 'red; } body { display: none' } },
      rim: { fitting: { picture: 'grain', size: 9, inset: 5 } },
    });
    const written = themeFrameCss(hostile ?? {}, pack.pictures);
    expect(written).not.toContain('display: none');
    expect(written).not.toContain('--frame-tabs-lamp');
  });
});

// Ivan, 2026-12-15: "themes choose pane border corner rounded or not, or more
// or less, and joined or floating, like a single UI or having islands".
describe('how a theme lays out its panes', () => {
  const layoutOf = (layout: unknown) => frameOf({ layout })?.layout;
  const sheetOf = (layout: unknown) =>
    themeFrameCss(frameOf({ layout }) ?? {}, {});

  it('reads the gap, the corners and the side panes’ face', () => {
    expect(layoutOf({ gap: 12, radius: 16, sides: 'ground' })).toEqual({
      gap: 12,
      radius: 16,
      sides: 'ground',
    });
    expect(layoutOf({ gap: 0 })).toEqual({ gap: 0 });
    // Centre pane only: the side columns flat on the ground.
    expect(layoutOf({ sides: 'flat' })).toEqual({ sides: 'flat' });
  });

  it('drops a gap or a corner out of bounds, and a face it does not know, and draws the rest', () => {
    expect(
      layoutOf({ gap: 13, radius: -1, sides: 'glass', future: true }),
    ).toBeUndefined();
    expect(layoutOf({ gap: 13, radius: 6 })).toEqual({ radius: 6 });
  });

  it('writes the gap and the corners over the frame’s own, on the root', () => {
    const [line] = sheetOf({ gap: 12, radius: 16 }).split('\n');
    expect(line).toBe(
      ':root[data-theme-frame][data-theme-plate] { --frame-gap: 12px; --frame-half: 6px; --frame-radius: 16px; --theme-corner: 16px; }',
    );
  });

  it('squares the corners of joined panes, whatever radius it names, and runs them to the bars', () => {
    expect(sheetOf({ gap: 0, radius: 16 })).toBe(
      ':root[data-theme-frame][data-theme-plate] { --frame-gap: 0px; --frame-half: 0px; --frame-radius: 0px; --frame-top: 0px; --frame-foot: 0px; --frame-rail-gap: 0px; }',
    );
  });

  it('names joined panes and one surface on the root, and nothing with no layout', () => {
    expect(
      themeFrameAttributes(
        frameOf({ layout: { gap: 0, sides: 'ground' } }) ?? {},
      ),
    ).toEqual({ frameJoined: '', frameSides: 'ground' });
    expect(
      themeFrameAttributes(frameOf({ layout: { sides: 'flat' } }) ?? {}),
    ).toEqual({ frameSides: 'flat' });
    expect(
      themeFrameAttributes(frameOf({ layout: { gap: 8, sides: 'own' } }) ?? {}),
    ).toEqual({});
    // Positive control: a frame with no layout writes no layout either.
    expect(sheetOf(undefined)).toBe('');
  });
});

describe('what a theme lights in (Ivan, 2026-12-17: "the sliders are plate too not that blue")', () => {
  it('keeps the plate as the lit face, and says so on the root', () => {
    const frame = frameOf({ tabs: { mark: 'key', lit: 'plate' } });
    expect(frame?.tabs).toEqual({ mark: 'key', lit: 'plate' });
    expect(themeFrameAttributes(frame ?? {})).toEqual({
      frameTabs: 'key',
      frameLit: 'plate',
    });
  });

  it('leaves the accent the window’s own: nothing on the root (the control)', () => {
    const frame = frameOf({ tabs: { mark: 'key', lit: 'accent' } });
    expect(frame?.tabs).toEqual({ mark: 'key', lit: 'accent' });
    expect(themeFrameAttributes(frame ?? {})).toEqual({ frameTabs: 'key' });
  });

  it('drops a face this app does not draw, keeping the rest of the tabs', () => {
    const frame = frameOf({ tabs: { mark: 'key', lit: 'chrome-neon' } });
    expect(frame?.tabs).toEqual({ mark: 'key' });
    expect(themeFrameAttributes(frame ?? {})).toEqual({ frameTabs: 'key' });
  });
});

describe('a theme’s page band (Ivan, 2026-12-18: "I want the blue bar in all pages")', () => {
  it('reads the band and its line for each window ink, writes them and says so on the root', () => {
    const frame = frameOf({
      dark: { page: { band: '#15203a', rule: '#e8ecf61a' } },
      light: { page: { band: '#ffffff8c' } },
    });
    expect(frame?.dark?.page).toEqual({ band: '#15203a', rule: '#e8ecf61a' });
    expect(frame?.light?.page).toEqual({ band: '#ffffff8c' });
    const css = themeFrameCss(frame ?? {}, {});
    expect(css).toContain('--frame-page-band: #15203a');
    expect(css).toContain('--frame-page-rule: #e8ecf61a');
    expect(themeFrameAttributes(frame ?? {})).toEqual({ framePageBand: '' });
  });

  it('names no band on the root when the theme names none (the control)', () => {
    const frame = frameOf({ dark: { page: { rule: '#e8ecf61a' } } });
    expect(themeFrameAttributes(frame ?? {})).toEqual({});
  });

  it("takes the stage's own band and rule for every page (Bauhaus)", () => {
    const frame = frameOf({
      light: { page: { band: 'stage', rule: 'stage' } },
    });
    expect(frame?.light?.page).toEqual({ band: 'stage', rule: 'stage' });
    const css = themeFrameCss(frame ?? {}, {});
    // Over the plate's own colour, as on the EQ page's head.
    expect(css).toContain(
      '--frame-page-band: var(--plate-band), var(--plate-base, transparent)',
    );
    expect(css).toContain('--frame-page-rule: var(--plate-rule)');
  });

  it('wears a band of its own colour in the tint while the sliders wear the app’s texture', () => {
    // Ivan, 2026-12-18: "but only when use select texture of the app,
    // otherwise keeps the blue so it matches the texture of the slider".
    const css = themeFrameCss(
      frameOf({
        dark: { page: { band: '#15203a' } },
        light: { page: { band: '#ffffff8c' } },
      }) ?? {},
      {},
    );
    const rule = (selector: string) =>
      css.split('\n').find((line) => line.startsWith(`${selector} {`)) ?? '';
    const dark = rule(
      ":root[data-theme-frame][data-slider-pane='app']:not([data-window-ink='dark'])",
    );
    // The accent's hue at the band's own lightness and chroma.
    expect(dark).toMatch(
      /--frame-page-band: oklch\(from var\(--accent\) 0\.2\d+ 0\.0\d+ h \/ 1\)/,
    );
    const light = rule(
      ":root[data-theme-frame][data-slider-pane='app'][data-window-ink='dark']",
    );
    expect(light).toMatch(
      /oklch\(from var\(--accent\) 1 0(\.0+\d*)? h \/ 0\.549/,
    );
    // Its own texture keeps its own colour: the plain rule says so.
    expect(css).toContain('--frame-page-band: #15203a');
  });

  it('leaves a band of the plate’s own material out of the tint (the control)', () => {
    const css = themeFrameCss(
      frameOf({ dark: { page: { band: 'stage', rule: 'stage' } } }) ?? {},
      {},
    );
    expect(css).not.toContain('data-slider-pane');
  });

  it('drops a band it cannot read', () => {
    const frame = frameOf({
      dark: { page: { band: 'not a colour' }, rim: { edge: '#000000' } },
    });
    expect(frame?.dark?.page).toBeUndefined();
  });
});
