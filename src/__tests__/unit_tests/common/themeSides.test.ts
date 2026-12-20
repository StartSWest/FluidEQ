/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A window theme's side columns (Ivan, 2026-12-14: "some themes can set the
 * left pane bg", "the right pane bg so they don't sit on the texture"): each
 * side a surface of its own, read and capped as the theme's surfaces are,
 * with the line where it meets the page; a side the app cannot read is left
 * standing on the ground, never the theme lost for it.
 */

import { lookPackParts } from 'common/lookPack';
import { windowSurfacesCss } from 'renderer/store/lookPackCss';
import { packOf, themeFile } from '../../utils/lookPackKit';

const STONE = {
  strength: 0.9,
  layers: [{ picture: 'grain', width: 128, height: 128, blend: 'multiply' }],
};

describe("a window theme's side columns", () => {
  it('reads both sides, held at the surfaces’ cap, each with its edge', () => {
    const pack = packOf(
      themeFile({
        sides: {
          left: { ...STONE, edge: '#c8a050' },
          right: { ...STONE, strength: 0.2 },
        },
      }),
    );
    expect(pack.theme?.sides?.left?.strength).toBe(0.35);
    expect(pack.theme?.sides?.left?.edge).toBe('#c8a050');
    expect(pack.theme?.sides?.left?.layers[0]).toMatchObject({
      picture: 'grain',
      blend: 'multiply',
    });
    expect(pack.theme?.sides?.right?.strength).toBe(0.2);
    expect(pack.theme?.sides?.right?.edge).toBeUndefined();
  });

  it('keeps the side it can read and drops the other, and an edge it cannot read', () => {
    const pack = packOf(
      themeFile({
        sides: {
          left: { ...STONE, edge: 'not a colour' },
          right: { strength: 0.3, layers: [] },
          middle: STONE,
        },
      }),
    );
    expect(pack.theme?.sides?.left?.strength).toBe(0.35);
    expect(pack.theme?.sides?.left).not.toHaveProperty('edge');
    expect(pack.theme?.sides).not.toHaveProperty('right');
    expect(pack.theme?.sides).not.toHaveProperty('middle');
  });

  it('keeps the theme with no sides when the part is broken or draws nothing', () => {
    [
      { sides: 'stone' },
      { sides: { left: 'stone' } },
      {
        sides: {
          right: {
            ...STONE,
            layers: [{ picture: 'nowhere', width: 8, height: 8 }],
          },
        },
      },
    ].forEach((theme) => {
      const pack = packOf(themeFile(theme));
      expect(pack.theme?.shade).toBe(30);
      expect(pack.theme?.sides).toBeUndefined();
      expect(lookPackParts(pack)).toContain('colours');
    });
  });

  it('is drawn as each side’s own variables, its edge only beside its surface', () => {
    const pack = packOf(
      themeFile({
        sides: { left: { ...STONE, strength: 0.3, edge: '#c8a050' } },
      }),
    );
    const css = windowSurfacesCss(pack.theme ?? {}, pack.pictures);
    // Its veil, as the theme's own Brightness has it: 70%, rising as the
    // surfaces give (`themeSurfaceGive.ts`).
    expect(css).toContain(
      '--theme-side-left-veil: calc(100% - 30% * (1 - 0.75 * var(--theme-surface-give, 0)));',
    );
    expect(css).toContain('--theme-side-left-blend: multiply;');
    expect(css).toContain('--theme-side-left-edge: #c8a050;');
    expect(css).not.toContain('--theme-side-right');
    expect(css).not.toContain('--theme-ground');

    // An edge with no surface it stands beside draws nothing: a line round
    // a column that stands on the ground as always would be a stray border.
    const pictureless = windowSurfacesCss(
      {
        sides: {
          left: {
            strength: 0.3,
            layers: [{ picture: 'nowhere', width: 8, height: 8 }],
            edge: '#c8a050',
          },
        },
      },
      pack.pictures,
    );
    expect(pictureless).toBe('');
  });
});
