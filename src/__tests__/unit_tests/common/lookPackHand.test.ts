/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What a theme may say of its own hand (`theme.hand`): each part on its own,
 * what the app cannot use dropped and named to the pack's maker, the rest worn.
 */

import { lookPackParts, readLookPack } from 'common/lookPack';
import { HAND_FACES, parseThemeHand } from 'common/lookPackHand';
import type { ILookRefusal } from 'common/lookPackRefuse';
import { packOf, themeFile, TILE } from '../../utils/lookPackKit';

const PICTURES = { grain: TILE, screw: TILE };

const refusalsOf = (theme: Record<string, unknown>) => {
  const said: ILookRefusal[] = [];
  readLookPack(themeFile(theme), (refusal) => said.push(refusal));
  return said.map(({ at, wrong }) => `${at} ${wrong}`);
};

const HAND = {
  numbers: 'vt323',
  titles: 'jost',
  icons: {
    size: 1.16,
    pen: {
      width: 1.35,
      nib: 'cut',
      echo: { at: [0.4, -0.4], colour: '#000000bf' },
    },
  },
};

describe('a theme’s hand', () => {
  it('is read as it was written, with nothing refused', () => {
    expect(packOf(themeFile({ hand: HAND })).theme?.hand).toEqual(HAND);
    expect(refusalsOf({ hand: HAND })).toEqual([]);
  });

  it.each(HAND_FACES)('may write with %s', (face) => {
    expect(parseThemeHand({ numbers: face }, PICTURES)).toEqual({
      numbers: face,
    });
  });

  it('keeps the parts it can use and drops the one it cannot', () => {
    const { theme } = packOf(
      themeFile({ hand: { ...HAND, numbers: 'comic-sans' } }),
    );
    expect(theme?.hand).toEqual({ titles: HAND.titles, icons: HAND.icons });
    expect(theme?.shade).toBe(30);
  });

  it.each([
    ['a face this app does not have', { titles: 'arial' }, 'titles not-known'],
    [
      'a strip the pack has no picture of',
      { icons: { strip: 'nowhere' } },
      'icons.strip no-such-picture',
    ],
    [
      'a pen thicker than its drawings are clear at',
      { icons: { pen: { width: 6, nib: 'cut' } } },
      'icons.pen.width out-of-range',
    ],
    [
      'an echo far enough to read as a second drawing',
      { icons: { pen: { nib: 'cut', echo: { at: [9, 0] } } } },
      'icons.pen.echo.at out-of-range',
    ],
    ['icons with neither', { icons: { size: 1 } }, 'icons incomplete'],
  ])('says so of %s', (_what, hand, said) => {
    expect(refusalsOf({ hand })).toEqual([`theme.hand.${said}`]);
  });

  it('is none for a theme that brings nothing of one', () => {
    expect(parseThemeHand({}, PICTURES)).toBeUndefined();
    expect(parseThemeHand(undefined, PICTURES)).toBeUndefined();
  });
});

it('is named among what the theme brings, and not for one without', () => {
  const dressed = packOf(themeFile({ hand: HAND }));
  expect(lookPackParts(dressed)).toContain('hand');
  expect(lookPackParts(packOf(themeFile({})))).not.toContain('hand');
});
