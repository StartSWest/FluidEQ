/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What a theme may stand round the compact player (`theme.player`): a piece the
 * app cannot use is dropped and named to the pack's maker, the other worn.
 */

import { lookPackParts, readLookPack } from 'common/lookPack';
import { parsePlayerPieces } from 'common/lookPackPlayer';
import type { ILookRefusal } from 'common/lookPackRefuse';
import { packOf, themeFile, TILE } from '../../utils/lookPackKit';

const PICTURES = { grain: TILE, screw: TILE };

const refusalsOf = (theme: Record<string, unknown>) => {
  const said: ILookRefusal[] = [];
  readLookPack(themeFile(theme), (refusal) => said.push(refusal));
  return said.map(({ at, wrong }) => `${at} ${wrong}`);
};

const PLAYER = {
  crown: { picture: 'grain', light: 'screw', height: 56, past: 22 },
  plinth: { picture: 'screw', height: 44 },
};

describe('what stands round the compact player', () => {
  it('is read as it was written, with nothing refused', () => {
    expect(packOf(themeFile({ player: PLAYER })).theme?.player).toEqual(PLAYER);
    expect(refusalsOf({ player: PLAYER })).toEqual([]);
  });

  it.each([
    ['a picture the pack has not', { picture: 'nowhere' }],
    ['taller than its strip has room for', { height: 57 }],
    ['no height, which is what it is drawn at', { height: undefined }],
  ])('drops a crown for %s and keeps the plinth', (_why, change) => {
    expect(
      parsePlayerPieces(
        { ...PLAYER, crown: { ...PLAYER.crown, ...change } },
        PICTURES,
      ),
    ).toEqual({ plinth: PLAYER.plinth });
  });

  it('lights the crown alone', () => {
    const plinth = { ...PLAYER.plinth, light: 'grain' };
    expect(parsePlayerPieces({ plinth }, PICTURES)).toEqual({
      plinth: PLAYER.plinth,
    });
    expect(refusalsOf({ player: { plinth } })).toEqual([
      'theme.player.plinth.light not-known',
    ]);
  });
});

it('is named among what the theme brings, and not for one without', () => {
  const dressed = packOf(themeFile({ player: PLAYER }));
  expect(lookPackParts(dressed)).toContain('player');
  expect(lookPackParts(packOf(themeFile({})))).not.toContain('player');
});
