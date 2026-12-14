/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The look-pack format as a contract (Ivan, 2026-12-12: "prepare the app so
 * I can publish more sliders and it will work with installed apps", "same
 * for DSP skins and themes"). A look published after this app was built
 * draws in it, or is kept and named as needing a newer FluidEQ; it is never
 * drawn wrong and never thrown away. Each rule has a case that passes and
 * one that is refused, so a reader that accepts or refuses everything fails.
 */

import { lookPackParts, readLookPack, type ILookPack } from 'common/lookPack';
import { parseLookListing } from 'common/lookStore';
import { rackSkinCss, windowSurfacesCss } from 'renderer/store/lookPackCss';
import { controlsPack, controlsPackFile } from '../../utils/controlsPackKit';

const TILE = `data:image/png;base64,${'iVBORw0KGgo'.padEnd(64, 'A')}`;

const plate = (base: string) => ({
  base,
  panel: '#202020',
  inkMuted: '#d0d0d0',
  inkFaint: '#e0e0e0',
  edge: { mix: '#e0e0e0', share: 0.3, over: 'transparent' },
  skin: [{ picture: 'grain', width: 64, height: 64 }],
});

const rackFile = (
  change: (file: Record<string, unknown>) => void = () => {},
) => {
  const file: Record<string, unknown> = {
    format: 'fluideq-look-pack',
    schema: 1,
    id: 'test-skin',
    kind: 'rack',
    version: 1,
    names: { en: 'Test skin', es: 'Piel de prueba' },
    pictures: { grain: TILE, screw: TILE },
    rack: {
      dark: plate('#101010'),
      light: plate('#f0f0f0'),
      frame: {
        radius: 6,
        side: 14,
        fittings: [
          {
            picture: 'screw',
            x: 'left',
            dx: 3,
            y: 'top',
            dy: 3,
            width: 8,
            height: 8,
          },
        ],
      },
    },
  };
  change(file);
  return JSON.stringify(file);
};

const packOf = (text: string): ILookPack => {
  const read = readLookPack(text);
  if (!read.ok) {
    throw new Error(`refused: ${read.reason}`);
  }
  return read.pack;
};

describe('a look pack, read', () => {
  it('reads a whole rack skin, and refuses what is not a pack', () => {
    const pack = packOf(rackFile());
    expect(pack.id).toBe('test-skin');
    expect(pack.rack?.dark.skin).toHaveLength(1);
    expect(pack.rack?.frame?.fittings).toHaveLength(1);
    expect(readLookPack('{ not json')).toEqual({ ok: false, reason: 'json' });
    expect(
      readLookPack(
        rackFile((file) => {
          file.format = 'something-else';
        }),
      ),
    ).toEqual({ ok: false, reason: 'format' });
    expect(
      readLookPack(
        rackFile((file) => {
          delete file.rack;
        }),
      ),
    ).toEqual({ ok: false, reason: 'rack' });
  });

  it('ignores a field it does not know, at the top and in a layer', () => {
    const plain = packOf(rackFile());
    const grown = packOf(
      rackFile((file) => {
        file.sparkle = { strength: 3 };
        const rack = file.rack as { dark: { skin: Record<string, unknown>[] } };
        rack.dark.skin[0].shimmer = true;
      }),
    );
    expect(grown).toEqual(plain);
  });

  it('drops a layer it cannot use and keeps the rest', () => {
    const pack = packOf(
      rackFile((file) => {
        const rack = file.rack as { dark: { skin: unknown[] } };
        rack.dark.skin = [
          { picture: 'nowhere', width: 64, height: 64 },
          { hologram: { depth: 2 } },
          { veil: 0.2 },
        ];
      }),
    );
    expect(pack.rack?.dark.skin).toEqual([{ veil: 0.2 }]);
  });

  it('keeps a pack made for a newer FluidEQ, by its id, and refuses a broken schema', () => {
    expect(
      readLookPack(
        rackFile((file) => {
          file.schema = 2;
        }),
      ),
    ).toEqual({
      ok: false,
      reason: 'too-new',
      id: 'test-skin',
    });
    expect(
      readLookPack(
        rackFile((file) => {
          file.kind = 'app-sounds';
        }),
      ),
    ).toEqual({ ok: false, reason: 'too-new', id: 'test-skin' });
    // Controls: what is not a newer pack is refused outright.
    expect(
      readLookPack(
        rackFile((file) => {
          file.schema = 0;
        }),
      ),
    ).toEqual({
      ok: false,
      reason: 'schema',
    });
    expect(
      readLookPack(
        rackFile((file) => {
          file.schema = '1';
        }),
      ),
    ).toEqual({
      ok: false,
      reason: 'schema',
    });
    expect(
      readLookPack(
        rackFile((file) => {
          file.kind = 'Not A Kind!';
        }),
      ),
    ).toEqual({ ok: false, reason: 'kind' });
  });

  it('puts a picture anywhere a pack says, and keeps it to the card', () => {
    const pack = packOf(
      rackFile((file) => {
        const rack = file.rack as {
          dark: { skin: Record<string, unknown>[] };
          frame: { fittings: Record<string, unknown>[] };
        };
        rack.dark.skin = [
          {
            picture: 'grain',
            width: 120,
            height: 40,
            repeat: 'no-repeat',
            at: [50, 100],
          },
          {
            picture: 'grain',
            width: 64,
            height: 64,
            repeat: 'sideways',
            at: [150, 0],
          },
        ];
        rack.frame.fittings = [
          {
            picture: 'screw',
            x: 'center',
            dx: 0,
            y: 'center',
            dy: 0,
            width: 20,
            height: 10,
          },
          {
            picture: 'screw',
            x: 'middle',
            dx: 0,
            y: 'top',
            dy: 0,
            width: 8,
            height: 8,
          },
        ];
      }),
    );
    expect(pack.rack?.dark.skin).toEqual([
      {
        picture: 'grain',
        width: 120,
        height: 40,
        repeat: 'no-repeat',
        at: [50, 100],
      },
      // An unknown repeat and a place off the card are left out, the layer kept.
      { picture: 'grain', width: 64, height: 64 },
    ]);
    expect(pack.rack?.frame?.fittings.map(({ x, y }) => [x, y])).toEqual([
      ['center', 'center'],
    ]);
    if (!pack.rack) {
      throw new Error('no rack');
    }
    const css = rackSkinCss(pack.rack, pack.pictures);
    expect(css).toContain('50% 100% / 120px 40px no-repeat');
    expect(css).toContain('0% 0% / 64px 64px repeat');
    expect(css).toContain('center center / 20px 10px no-repeat');
  });
});

describe("the Store's list", () => {
  const item = (kind: string, owned: boolean) => ({
    id: `look-${kind}`,
    kind,
    version: 1,
    price: 3,
    names: { en: 'A look' },
    previews: [],
    owned,
    onSale: true,
  });

  it('keeps a look of a newer kind only when it is the account’s', () => {
    const listing = parseLookListing([
      item('rack', false),
      item('app-sounds', true),
      item('app-sounds', false),
    ]);
    expect(listing.map(({ id, kind }) => [id, kind])).toEqual([
      ['look-rack', 'rack'],
      ['look-app-sounds', 'newer'],
    ]);
  });
});

describe('what a look brings', () => {
  it('is read from the pack: a theme names its colours, skin, knob and slider', () => {
    const skin = packOf(rackFile());
    expect(lookPackParts(skin)).toEqual(['rack']);
    const theme = packOf(
      rackFile((file) => {
        file.kind = 'theme';
        file.theme = { shade: 40, knob: 'classic', handle: 'round' };
      }),
    );
    expect(lookPackParts(theme)).toEqual(['colours', 'rack', 'knob', 'slider']);
    // A knob pack is a knob, a slider pack a slider, whatever else it carries.
    expect(lookPackParts(controlsPack('brass-knob'))).toEqual(['knob']);
    expect(
      lookPackParts(controlsPack('brass-handle', { knob: undefined })),
    ).toEqual(['slider']);
  });

  it('is listed only as the parts this app names, in its own order', () => {
    const [look] = parseLookListing([
      {
        id: 'a-theme',
        kind: 'theme',
        version: 1,
        price: 5,
        names: { en: 'A theme' },
        previews: [],
        parts: ['slider', 'hologram', 'colours', 7],
        owned: false,
        onSale: true,
      },
    ]);
    expect(look.parts).toEqual(['colours', 'slider']);
    // From a server before 0157, nothing is listed and nothing is made up.
    expect(parseLookListing([{ ...look, parts: undefined }])[0].parts).toEqual(
      [],
    );
  });
});

describe("a window theme's surfaces", () => {
  const themeFile = (surfaces: unknown) =>
    rackFile((file) => {
      file.kind = 'theme';
      file.theme = { shade: 20, surfaces };
    });

  it('reads textures and gradients per surface, and holds a strength above the cap at the cap', () => {
    const pack = packOf(
      themeFile({
        ground: {
          strength: 0.9,
          layers: [
            { picture: 'grain', width: 192, height: 192, blend: 'screen' },
            {
              radial: {
                at: [20, 0],
                stops: [
                  ['#ff8a4c', 0],
                  ['#1a0c08', 100],
                ],
              },
            },
          ],
        },
        cards: {
          strength: 0.2,
          layers: [
            {
              gradient: {
                angle: 160,
                stops: [
                  ['#8a4a2a', 0],
                  ['#2a1610', 70],
                ],
              },
            },
          ],
        },
        // Controls: an unknown surface, an unknown blend, a layer with nothing usable.
        ceiling: {
          strength: 0.3,
          layers: [
            {
              gradient: {
                angle: 0,
                stops: [
                  ['#000000', 0],
                  ['#ffffff', 100],
                ],
              },
            },
          ],
        },
        bars: { strength: 0.3, layers: [{ hologram: true }] },
        panes: {
          strength: 0.3,
          layers: [
            {
              gradient: {
                angle: 0,
                stops: [
                  ['#000000', 0],
                  ['#ffffff', 100],
                ],
              },
              blend: 'glitter',
            },
          ],
        },
      }),
    );
    const surfaces = pack.theme?.surfaces;
    expect(Object.keys(surfaces ?? {}).sort()).toEqual([
      'cards',
      'ground',
      'panes',
    ]);
    expect(surfaces?.ground?.strength).toBe(0.35);
    expect(surfaces?.cards?.strength).toBe(0.2);
    expect(surfaces?.panes?.layers[0]).not.toHaveProperty('blend');
    expect(surfaces?.ground?.layers[0]).toMatchObject({
      picture: 'grain',
      blend: 'screen',
    });
  });

  it('is drawn as each surface’s layers, its veil and its blends, and nothing for a theme without them', () => {
    const pack = packOf(
      themeFile({
        ground: {
          strength: 0.3,
          layers: [
            { picture: 'grain', width: 192, height: 192, blend: 'screen' },
            {
              radial: {
                at: [20, 0],
                stops: [
                  ['#ff8a4c', 0],
                  ['#1a0c08', 100],
                ],
              },
            },
          ],
        },
      }),
    );
    const surfaces = pack.theme?.surfaces;
    if (!surfaces) {
      throw new Error('no surfaces');
    }
    const css = windowSurfacesCss({ surfaces }, pack.pictures);
    expect(css).toContain('--theme-ground-veil: 70%;');
    expect(css).toContain('--theme-ground-blend: screen, normal;');
    expect(css).toContain('0% 0% / 192px 192px repeat');
    expect(css).toContain(
      'radial-gradient(circle at 20% 0%, #ff8a4c 0%, #1a0c08 100%)',
    );
    expect(css).not.toContain('--theme-cards');
    expect(windowSurfacesCss({}, pack.pictures)).toBe('');
  });
});

/**
 * A window theme dresses the compact player too (Ivan, 2026-12-13: "each
 * look need to come with the amp version too"): its floor and its panes,
 * read and capped as the window's surfaces are.
 */
describe("a window theme's compact player", () => {
  const WOOD = {
    strength: 0.9,
    layers: [{ picture: 'grain', width: 192, height: 192, blend: 'multiply' }],
  };
  const themeFile = (theme: Record<string, unknown>) =>
    rackFile((file) => {
      file.kind = 'theme';
      file.theme = { shade: 30, ...theme };
    });

  it('reads its floor and panes, held at the cap, and names the compact player among what it brings', () => {
    const pack = packOf(
      themeFile({ amp: { floor: WOOD, panes: { ...WOOD, strength: 0.2 } } }),
    );
    expect(pack.theme?.amp?.floor?.strength).toBe(0.35);
    expect(pack.theme?.amp?.panes?.strength).toBe(0.2);
    expect(pack.theme?.amp?.floor?.layers[0]).toMatchObject({
      picture: 'grain',
      blend: 'multiply',
    });
    expect(lookPackParts(pack)).toContain('amp');
  });

  it('keeps the theme and leaves the player alone when its part is broken or names no surface it knows', () => {
    [
      { amp: 'wood' },
      { amp: { stage: WOOD } },
      { amp: { floor: { strength: 0.3, layers: [] } } },
      {
        amp: {
          panes: {
            ...WOOD,
            layers: [{ picture: 'nowhere', width: 8, height: 8 }],
          },
        },
      },
    ].forEach((theme) => {
      const pack = packOf(themeFile(theme));
      expect(pack.theme?.shade).toBe(30);
      expect(pack.theme?.amp).toBeUndefined();
      expect(lookPackParts(pack)).not.toContain('amp');
    });
  });

  it('is drawn as the player’s own variables, beside the window’s or alone', () => {
    const pack = packOf(
      themeFile({ amp: { floor: { ...WOOD, strength: 0.3 } } }),
    );
    const css = windowSurfacesCss(pack.theme ?? {}, pack.pictures);
    expect(css).toContain('--theme-amp-floor-veil: 70%;');
    expect(css).toContain('--theme-amp-floor-blend: multiply;');
    expect(css).not.toContain('--theme-amp-panes');
    expect(css).not.toContain('--theme-ground');
    expect(windowSurfacesCss({}, pack.pictures)).toBe('');
  });
});

describe('a window theme that brings its own knob and slider', () => {
  const kit = controlsPackFile('kit');
  const themeWith = (
    controls: unknown,
    names: Record<string, string> = { knob: 'classic', handle: 'round' },
  ) =>
    readLookPack(
      JSON.stringify({
        ...kit,
        id: 'brass-theme',
        kind: 'theme',
        theme: { shade: 30, ...names },
        controls,
      }),
    );

  it('carries them as a knob and slider pack does, and says it brings them', () => {
    // Naming none of the app's own, so the parts come from what it carries.
    const read = themeWith(kit.controls, {});
    if (!read.ok) {
      throw new Error(read.reason);
    }
    expect(read.pack.controls?.knob).toBeDefined();
    expect(read.pack.controls?.slider).toBeDefined();
    expect(lookPackParts(read.pack)).toEqual(['colours', 'knob', 'slider']);
  });

  it('drops a recipe too new or unreadable and still wears its colours (the control above carries it)', () => {
    [{ ...kit.controls, schema: 99 }, { knob: 'nothing' }, 7].forEach(
      (controls) => {
        const read = themeWith(controls);
        expect(read.ok).toBe(true);
        expect(read.ok && read.pack.controls).toBeUndefined();
        expect(read.ok && read.pack.theme?.shade).toBe(30);
      },
    );
  });
});
