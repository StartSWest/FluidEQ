/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What a theme hangs on the window and on the pet (Ivan, 2026-12-20). A theme
 * published after a release must be worn by that release: what it does not
 * know is dropped and the rest is worn, and nothing a pack says may stand
 * where it would cover a control.
 */

import { lookPackParts } from 'common/lookPack';
import {
  ORNAMENT_CORNERS,
  ORNAMENT_EDGES,
  ORNAMENT_MAX_HEIGHT,
  isUprightEdge,
} from 'common/lookPackOrnaments';
import { packOf, themeFile } from '../../utils/lookPackKit';

const LIGHTS = {
  place: 'outside-top',
  picture: 'grain',
  width: 150,
  height: 43,
  lights: ['screw', 'grain'],
  overlap: 4,
  past: 30,
};
const HAT = {
  picture: 'screw',
  spot: 'crown',
  width: 0.9,
  pin: [48, 80],
  turn: -9,
};

const ornamentsOf = (...ornaments: unknown[]) =>
  packOf(themeFile({ ornaments })).theme?.ornaments;
const accessoryOf = (accessory: unknown) =>
  packOf(themeFile({ pet: { accessory } })).theme?.pet?.accessory;

describe('a theme’s ornaments, as the app reads them', () => {
  it('reads one as it was written', () => {
    expect(ornamentsOf(LIGHTS)).toEqual([LIGHTS]);
  });

  it.each([...ORNAMENT_EDGES, ...ORNAMENT_CORNERS])(
    'holds %s to how far it may stand out, over which it is dropped',
    (place) => {
      const tallest = ORNAMENT_MAX_HEIGHT[place];
      // Down a side it is the width that stands out.
      const at = (out: number) =>
        ornamentsOf({
          place,
          picture: 'grain',
          width: isUprightEdge(place) ? out : 16,
          height: isUprightEdge(place) ? 16 : out,
        });
      expect(at(tallest)).toHaveLength(1);
      expect(at(tallest + 1)).toBeUndefined();
    },
  );

  it('drops one it cannot place and wears the rest', () => {
    expect(
      ornamentsOf(
        { ...LIGHTS, place: 'sky' },
        { ...LIGHTS, picture: 'nowhere' },
        { ...LIGHTS, window: 'sepia' },
        'garland',
        LIGHTS,
      ),
    ).toEqual([LIGHTS]);
  });

  it('keeps nothing where it means nothing: no running past inside the window', () => {
    expect(ornamentsOf({ ...LIGHTS, place: 'pane-top', height: 16 })).toEqual([
      expect.not.objectContaining({ past: 30 }),
    ]);
    // Control: on a dialog the same words are kept.
    expect(ornamentsOf({ ...LIGHTS, place: 'dialog-top' })).toEqual([
      expect.objectContaining({ past: 30 }),
    ]);
  });

  it('ignores a field from a later app', () => {
    expect(ornamentsOf({ ...LIGHTS, sways: true })).toEqual([LIGHTS]);
  });

  it('wears sixteen at most', () => {
    expect(ornamentsOf(...Array(20).fill(LIGHTS))).toHaveLength(16);
  });
});

describe('the season a theme’s ornaments are worn in', () => {
  const themeOf = (season: unknown) =>
    packOf(themeFile({ ornaments: [LIGHTS], season })).theme;

  it('reads one as it was written, over the new year too', () => {
    const season = { from: [12, 1], to: [1, 6] };
    expect(themeOf(season)?.season).toEqual(season);
    expect(themeOf(season)?.ornaments).toEqual([LIGHTS]);
  });

  // Worn all year it would be the opposite of what its maker asked.
  it.each([
    ['a word', 'christmas'],
    ['a month there is not', { from: [13, 1], to: [1, 6] }],
    ['half of it', { from: [12, 1] }],
  ])('hangs nothing when it is %s', (_what, season) => {
    expect(themeOf(season)?.ornaments).toBeUndefined();
    expect(themeOf(season)?.season).toBeUndefined();
  });

  it('says no season for a theme that hangs nothing', () => {
    expect(
      packOf(themeFile({ season: { from: [12, 1], to: [1, 6] } })).theme
        ?.season,
    ).toBeUndefined();
  });
});

describe('what the pet wears', () => {
  it('reads it as it was written', () => {
    expect(accessoryOf(HAT)).toEqual(HAT);
  });

  it.each([
    ['a spot this app does not know', { spot: 'tail' }],
    ['a picture the pack has not', { picture: 'nowhere' }],
    ['a size past her own', { width: 3 }],
    ['no pin, which is what lines it up', { pin: undefined }],
  ])('leaves her bare for %s, and the theme is worn', (_why, change) => {
    const pack = packOf(
      themeFile({ pet: { accessory: { ...HAT, ...change } } }),
    );
    expect(pack.theme?.pet).toBeUndefined();
    expect(pack.theme?.shade).toBe(30);
  });
});

it('names both among what the theme brings, and neither for one without', () => {
  const dressed = themeFile({ ornaments: [LIGHTS], pet: { accessory: HAT } });
  expect(lookPackParts(packOf(dressed))).toEqual(
    expect.arrayContaining(['ornaments', 'pet']),
  );
  const bare = lookPackParts(packOf(themeFile({})));
  expect(bare).toContain('colours');
  expect(bare).not.toContain('ornaments');
  expect(bare).not.toContain('pet');
});

it('reads a theme that still brings a crown and a base for the compact player without them', () => {
  const player = {
    crown: { picture: 'grain', light: 'screw', height: 56, past: 22 },
    plinth: { picture: 'screw', height: 44, past: 14 },
  };
  const bare = packOf(themeFile({}));
  const older = packOf(themeFile({ player }));
  expect(older.theme).toEqual(bare.theme);
  expect(lookPackParts(older)).toEqual(lookPackParts(bare));
  // A piece the app does know tells the two apart, so the match above says something.
  expect(packOf(themeFile({ ornaments: [LIGHTS] })).theme).not.toEqual(
    bare.theme,
  );
});
