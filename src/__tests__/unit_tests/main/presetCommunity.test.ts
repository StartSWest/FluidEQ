/*
Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later

@jest-environment node
*/

/**
 * Community presets read from the forum's file (`presets.json`): every entry
 * is a stranger's post, read field by field, one bad entry left out alone
 * and never the whole list; and the three orders and the search the window
 * works out on what the file held.
 */

import {
  matchesPeopleSearch,
  readForumPreset,
  readPresetFeed,
  sortCommunity,
} from '../../../common/presetShare/presetCommunity';

const CODE = `FQP1.${'Ab3_-x'.repeat(10)}`;
const char = (code: number) => String.fromCharCode(code);

const entry = (fields: Record<string, unknown> = {}) => ({
  post: 41,
  title: 'Night Drive',
  url: 'https://github.com/StartSWest/FluidEQ/discussions/41',
  author: 'night-owl',
  at: '2026-11-28T12:00:00Z',
  votes: 7,
  replies: 2,
  labels: [],
  code: CODE,
  latest: [{ author: 'kai', at: '2026-11-28T13:00:00Z', text: 'Lovely' }],
  ...fields,
});

describe('reading one community preset', () => {
  it('takes exactly what the workflow writes', () => {
    expect(readForumPreset(entry())).toEqual({
      post: 41,
      title: 'Night Drive',
      url: 'https://github.com/StartSWest/FluidEQ/discussions/41',
      author: 'night-owl',
      at: '2026-11-28T12:00:00Z',
      votes: 7,
      replies: 2,
      featured: false,
      code: CODE,
      latest: [{ author: 'kai', at: '2026-11-28T13:00:00Z', text: 'Lovely' }],
    });
  });

  it.each([
    ['an address off GitHub', { url: 'https://evil.example/discussions/41' }],
    [
      'an address naming another post',
      { url: 'https://github.com/StartSWest/FluidEQ/discussions/42' },
    ],
    ['a login with a space', { author: 'night owl' }],
    ['a code of another shape', { code: 'FQP1.short' }],
    ['a code with a stray character', { code: `${CODE}!` }],
    ['a negative count', { votes: -1 }],
    ['a fractional count', { replies: 1.5 }],
    ['a time that is no time', { at: 'yesterday' }],
    ['a post number of zero', { post: 0 }],
    ['four newest comments', { latest: new Array(4).fill(entry().latest[0]) }],
    ['a title far too long', { title: 'x'.repeat(200) }],
  ])('refuses %s', (_name, fields) => {
    expect(readForumPreset(entry(fields))).toBeUndefined();
  });

  it('marks the featured label, whatever its case, and nothing else', () => {
    expect(readForumPreset(entry({ labels: [' Featured '] }))?.featured).toBe(
      true,
    );
    expect(readForumPreset(entry({ labels: ['feature'] }))?.featured).toBe(
      false,
    );
  });

  it('takes the invisible characters out of a title and a comment', () => {
    const read = readForumPreset(
      entry({
        title: `Night${char(0x202e)} Drive`,
        latest: [
          {
            author: 'kai',
            at: '2026-11-28T13:00:00Z',
            text: `Lo${char(0x200b)}vely`,
          },
        ],
      }),
    );
    expect(read?.title).toBe('Night Drive');
    expect(read?.latest[0].text).toBe('Lovely');
  });

  it('drops a bad comment and keeps the preset', () => {
    const read = readForumPreset(
      entry({ latest: [{ author: 'kai', at: 'never', text: 'x' }] }),
    );
    expect(read?.latest).toEqual([]);
  });
});

describe('reading the whole file', () => {
  it('leaves one bad entry out alone, and a post named twice once', () => {
    const read = readPresetFeed({
      generatedAt: '2026-11-30T00:00:00Z',
      presets: [
        entry(),
        entry({ url: 'http://github.com/x/y/discussions/7', post: 7 }),
        entry({ title: 'Second copy' }),
      ],
    });
    expect(read?.map((preset) => preset.title)).toEqual(['Night Drive']);
  });

  it('reads anything that is not the file as no file', () => {
    expect(readPresetFeed(null)).toBeUndefined();
    expect(readPresetFeed({ presets: 'all' })).toBeUndefined();
    expect(readPresetFeed([entry()])).toBeUndefined();
  });

  it('POSITIVE CONTROL: an empty file is an empty list, not a missing one', () => {
    expect(readPresetFeed({ presets: [] })).toEqual([]);
  });
});

describe('the orders and the search', () => {
  const NOW = Date.parse('2026-11-30T12:00:00Z');
  const presets = [
    { name: 'Old hit', votes: 50, at: '2026-10-01T00:00:00Z' },
    { name: 'Fresh', votes: 2, at: '2026-11-29T00:00:00Z' },
    { name: 'Week star', votes: 9, at: '2026-11-25T00:00:00Z' },
    { name: 'Tie newer', votes: 9, at: '2026-11-27T00:00:00Z' },
  ];
  const names = (list: Array<{ name: string }>) => list.map((one) => one.name);

  it('Top is the most liked first, a tie to the newer post', () => {
    expect(names(sortCommunity(presets, 'top', NOW))).toEqual([
      'Old hit',
      'Tie newer',
      'Week star',
      'Fresh',
    ]);
  });

  it('New is the newest first', () => {
    expect(names(sortCommunity(presets, 'new', NOW))).toEqual([
      'Fresh',
      'Tie newer',
      'Week star',
      'Old hit',
    ]);
  });

  it('This week is the last seven days, most liked first', () => {
    expect(names(sortCommunity(presets, 'week', NOW))).toEqual([
      'Tie newer',
      'Week star',
      'Fresh',
    ]);
  });

  it('never changes the list it was given', () => {
    const before = names(presets);
    sortCommunity(presets, 'new', NOW);
    expect(names(presets)).toEqual(before);
  });

  it('finds every word typed in the name, the title or the sharer', () => {
    const preset = { name: 'Night Drive', title: 'For my car', author: 'kai' };
    expect(matchesPeopleSearch(preset, 'night')).toBe(true);
    expect(matchesPeopleSearch(preset, 'CAR kai')).toBe(true);
    expect(matchesPeopleSearch(preset, 'night bass')).toBe(false);
    expect(matchesPeopleSearch(preset, '   ')).toBe(true);
  });
});
