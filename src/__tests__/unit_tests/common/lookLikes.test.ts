/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Likes on the Store's looks as the server says them (premium 0216; Ivan,
 * 2026-12-25), and the order they make: the last 30 days first, so what was
 * liked long ago does not hold the front for good.
 */

import {
  anyLiked,
  mostLikedFirst,
  parseLookLikes,
  withLikes,
  withoutLikes,
} from '../../../common/lookLikes';
import { parseLookListing, type ILookListing } from '../../../common/lookStore';

const row = (id: string, more: Record<string, unknown> = {}) => ({
  id,
  kind: 'knob',
  version: 1,
  price: 1,
  names: { en: id },
  previews: [],
  parts: ['knob'],
  owned: false,
  onSale: true,
  ...more,
});
const listed = (more: Record<string, unknown>) =>
  parseLookListing([row('knob-a', more)])[0];

describe('a listed look’s likes', () => {
  it('are its count and the last 30 days’', () => {
    expect(listed({ likes: 212, recent: 77 })).toMatchObject({
      likes: 212,
      recentLikes: 77,
    });
    expect(listed({ likes: 0, recent: 0 }).likes).toBe(0);
  });

  it('are none from a server before them, which is not 0', () => {
    const before = listed({});
    expect(before).not.toHaveProperty('likes');
    expect(before).not.toHaveProperty('recentLikes');
  });

  it('are none when they do not read, and the look is still listed', () => {
    [-1, 1.5, '3', null, NaN].forEach((likes) => {
      expect(listed({ likes, recent: 1 }).id).toBe('knob-a');
      expect(listed({ likes, recent: 1 })).not.toHaveProperty('likes');
    });
  });
});

it('the answer to a like is read whole or not at all', () => {
  const answer = { likes: 3, recent: 2, liked: true };
  expect(parseLookLikes(answer)).toEqual(answer);
  [
    null,
    [],
    { ...answer, liked: 'yes' },
    { ...answer, likes: -1 },
    { likes: 3, liked: true },
  ].forEach((wrong) => {
    expect(parseLookLikes(wrong)).toBeUndefined();
  });
});

it('a look takes its likes and gives them up, and nothing else of it changes', () => {
  const look = listed({ likes: 1, recent: 1 });
  const lit = withLikes(look, { likes: 2, recent: 2, liked: true });
  expect(lit).toMatchObject({ likes: 2, recentLikes: 2, liked: true });
  const back = withLikes(lit, { likes: 1, recent: 1, liked: false });
  expect(back).toEqual(look);
  expect(withoutLikes(lit)).toEqual(withoutLikes(listed({})));
});

describe('the order', () => {
  const looks = ['a', 'b', 'c', 'd'].map(
    (id) => parseLookListing([row(`knob-${id}`)])[0],
  );
  const ids = (list: ILookListing[]) => list.map(({ id }) => id.slice(-1));

  it('goes by the last 30 days, then by all of them, then as the Store has it', () => {
    const standings = new Map([
      ['knob-a', { likes: 1, recent: 1 }],
      ['knob-b', { likes: 386, recent: 61 }],
      ['knob-c', { likes: 212, recent: 96 }],
      ['knob-d', { likes: 9, recent: 1 }],
    ]);
    expect(ids(mostLikedFirst(looks, standings))).toEqual(['c', 'b', 'd', 'a']);
    expect(anyLiked(looks, standings)).toBe(true);
  });

  it('is the one given before anybody likes any, or in the last 30 days', () => {
    expect(ids(mostLikedFirst(looks, new Map()))).toEqual(['a', 'b', 'c', 'd']);
    expect(anyLiked(looks, new Map())).toBe(false);
    expect(
      anyLiked(looks, new Map([['knob-a', { likes: 40, recent: 0 }]])),
    ).toBe(false);
  });
});
