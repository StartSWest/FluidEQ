/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  NEW_SHOW_PLAY,
  NO_THEME,
  besideInShow,
  everyWithin,
  movedInShow,
  readShowList,
  readShowPlay,
  roundOver,
  showLeftMs,
  showWaitMs,
  shuffled,
} from 'common/themeShow';

/** The theme show's rules: what is stored, how long a wait is, what is next. */

const item = (id: string) => ({ id, names: { en: id } });
/** Always the last of what is left: a shuffle that can be written down. */
const last = () => 0.999;

describe('a stored show', () => {
  it('keeps each theme once, and the window without one', () => {
    const text = JSON.stringify({
      items: [item('cathedral'), item(NO_THEME), item('cathedral')],
    });
    expect(readShowList(text).items.map(({ id }) => id)).toEqual([
      'cathedral',
      NO_THEME,
    ]);
  });

  it('drops what cannot be a theme and survives a file that is not one', () => {
    const text = JSON.stringify({
      items: [{ id: '../x' }, 7, null, item('jade-temple')],
    });
    expect(readShowList(text).items.map(({ id }) => id)).toEqual([
      'jade-temple',
    ]);
    expect(readShowList('{').items).toEqual([]);
    expect(readShowPlay('[1]')).toEqual(NEW_SHOW_PLAY);
  });

  it('holds the wait to ten seconds at least, whatever was stored', () => {
    expect(readShowPlay('{"every":1,"unit":"seconds"}').every).toBe(10);
    expect(everyWithin(1, 'minutes')).toBe(1);
    expect(everyWithin(4000, 'days')).toBe(365);
    expect(everyWithin(Number.NaN, 'hours')).toBe(1);
  });
});

describe('what is left of a wait', () => {
  const minutes = { ...NEW_SHOW_PLAY, every: 2, unit: 'minutes' as const };
  const days = { ...NEW_SHOW_PLAY, every: 3, unit: 'days' as const };
  const NOW = 1_000_000_000_000;

  it('is time on screen under a day: the clock on the wall does not count', () => {
    expect(showLeftMs({ ...minutes, leftMs: 45_000 }, NOW)).toBe(45_000);
    expect(showLeftMs({ ...minutes, leftMs: 45_000 }, NOW + 1e9)).toBe(45_000);
  });

  it('is the calendar for days, and past due it is nothing', () => {
    const dueAt = NOW + 1000;
    expect(showLeftMs({ ...days, dueAt }, NOW)).toBe(1000);
    expect(showLeftMs({ ...days, dueAt }, NOW + 5e9)).toBe(0);
  });

  it('is never more than the whole: a clock set back leaves nobody waiting', () => {
    expect(showLeftMs({ ...days, dueAt: NOW + 1e12 }, NOW)).toBe(
      showWaitMs(days),
    );
    expect(showLeftMs({ ...minutes, leftMs: 1e12 }, NOW)).toBe(120_000);
  });

  it('is kept for days that were paused', () => {
    expect(showLeftMs({ ...days, leftMs: 5000 }, NOW)).toBe(5000);
  });
});

describe('what comes next', () => {
  const ids = ['a', 'b', 'c'];

  it('goes round the list, both ways', () => {
    expect(besideInShow(ids, 'a', 1)).toBe('b');
    expect(besideInShow(ids, 'c', 1)).toBe('a');
    expect(besideInShow(ids, 'a', -1)).toBe('c');
  });

  it('begins at the first from a window that wears none of them', () => {
    expect(besideInShow(ids, 'other', 1)).toBe('a');
    expect(besideInShow(ids, undefined, -1)).toBe('c');
  });

  it('is nothing where there is nothing to change to', () => {
    expect(besideInShow(['a'], 'a', 1)).toBeUndefined();
    expect(besideInShow([], undefined, 1)).toBeUndefined();
  });

  // Whole rounds, whatever chance deals: begun on a theme of the show, the
  // first round holds that one too, and it may come second.
  it('shuffled, is every theme once in each round', () => {
    const seen: string[] = [];
    let round: string[] = [];
    let current: string | undefined;
    for (let step = 0; step < 6; step += 1) {
      round = roundOver(round, ids, current, Math.random);
      [current] = round;
      seen.push(current);
    }
    expect(seen.slice(0, 3).sort()).toEqual(ids);
    expect(seen.slice(3).sort()).toEqual(ids);
  });

  it('never deals the theme worn now first', () => {
    // As written, this order begins with the one worn.
    expect(shuffled(['a', 'b'], undefined, last)[0]).toBe('a');
    expect(shuffled(['a', 'b'], 'a', last)[0]).toBe('b');
  });

  it('leaves out of the round what may no longer play', () => {
    expect(roundOver(['b', 'c'], ['a', 'c'], 'a', last)).toEqual(['c']);
  });
});

it('moves a theme to where another stands, held inside the list', () => {
  const items = ['a', 'b', 'c'].map(item);
  const order = (id: string, to: number) =>
    movedInShow(items, id, to).map((each) => each.id);
  expect(order('a', 2)).toEqual(['b', 'c', 'a']);
  expect(order('c', 0)).toEqual(['c', 'a', 'b']);
  expect(order('b', 9)).toEqual(['a', 'c', 'b']);
  expect(movedInShow(items, 'x', 1)).toBe(items);
});
