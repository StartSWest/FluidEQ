/*
Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later

@jest-environment node
*/

/**
 * `presets.json` is written by the repository's workflow
 * (`.github/scripts/presets-feed.cjs`) and read by the app
 * (`readPresetFeed`): the two are held together here, so a field renamed on
 * one side fails a test instead of emptying Community for everybody. The
 * shaping is also what decides what Community is: the Presets board's open
 * posts that carry a code, a post closed by its author left out.
 */

import {
  readGamingFeed,
  readPresetFeed,
} from '../../../common/presetShare/presetCommunity';

// The workflow's own script, run here exactly as the Action runs it.
const { shapePresets, shapeGamingPresets, codeIn, gamingCodeIn } =
  // eslint-disable-next-line @typescript-eslint/no-var-requires, global-require -- a CommonJS file outside src, required as the workflow requires it.
  require('../../../../.github/scripts/presets-feed.cjs') as {
    shapePresets: (raw: unknown, generatedAt: string) => { presets: unknown[] };
    shapeGamingPresets: (
      raw: unknown,
      generatedAt: string,
    ) => { presets: unknown[] };
    codeIn: (text: unknown) => string | null;
    gamingCodeIn: (text: unknown) => string | null;
  };

const CODE = `FQP1.${'Ab3_-x'.repeat(10)}`;
const OTHER = `FQP1.${'Zz9'.repeat(12)}`;
const URL_OF = (number: number) =>
  `https://github.com/StartSWest/FluidEQ/discussions/${number}`;

const person = (login: string) => ({ login });

const discussion = (fields: Record<string, unknown> = {}) => ({
  number: 41,
  title: 'Night Drive',
  url: URL_OF(41),
  createdAt: '2026-11-28T12:00:00Z',
  body: `**Night Drive**\n\`\`\`fluideq-preset\n${CODE}\n\`\`\`\nPaste it in FluidEQ.`,
  bodyText: `Night Drive ${CODE} Paste it in FluidEQ.`,
  closed: false,
  category: { slug: 'presets' },
  author: person('night-owl'),
  votes: { totalCount: 7 },
  labels: { nodes: [] },
  comments: { totalCount: 0, nodes: [] },
  ...fields,
});

const comment = (
  login: string,
  createdAt: string,
  bodyText: string,
  isMinimized = false,
) => ({ author: person(login), createdAt, bodyText, isMinimized });

describe('the community file the workflow writes', () => {
  it('lists an open Presets post with a code, as the app reads it', () => {
    const feed = shapePresets(
      { discussions: [discussion()] },
      '2026-11-30T00:00:00Z',
    );
    const read = readPresetFeed(feed);
    expect(read).toEqual([
      {
        post: 41,
        title: 'Night Drive',
        url: URL_OF(41),
        author: 'night-owl',
        at: '2026-11-28T12:00:00Z',
        votes: 7,
        replies: 0,
        featured: false,
        code: CODE,
        latest: [],
      },
    ]);
  });

  it('leaves out another board, a closed post and a post with no code', () => {
    const feed = shapePresets(
      {
        discussions: [
          discussion({ number: 1, url: URL_OF(1), category: { slug: 'q-a' } }),
          discussion({ number: 2, url: URL_OF(2), closed: true }),
          discussion({
            number: 3,
            url: URL_OF(3),
            body: 'Just words',
            bodyText: 'Just words',
          }),
          discussion({ number: 4, url: URL_OF(4) }),
        ],
      },
      'now',
    );
    expect(readPresetFeed(feed)?.map((preset) => preset.post)).toEqual([4]);
  });

  it('marks a post labelled featured, whatever its case', () => {
    const feed = shapePresets(
      {
        discussions: [
          discussion({ labels: { nodes: [{ name: 'Featured' }] } }),
        ],
      },
      'now',
    );
    expect(readPresetFeed(feed)?.[0].featured).toBe(true);
  });

  it('carries the newest three comments, a hidden one left out, the count kept', () => {
    const feed = shapePresets(
      {
        discussions: [
          discussion({
            comments: {
              totalCount: 5,
              nodes: [
                comment('a', '2026-11-28T13:00:00Z', 'first'),
                comment('b', '2026-11-28T14:00:00Z', 'second'),
                comment('c', '2026-11-28T15:00:00Z', 'hidden', true),
                comment('d', '2026-11-28T16:00:00Z', 'third'),
                comment('e', '2026-11-28T17:00:00Z', `  fourth\n  line  `),
              ],
            },
          }),
        ],
      },
      'now',
    );
    const [preset] = readPresetFeed(feed) ?? [];
    expect(preset.replies).toBe(5);
    expect(preset.latest).toEqual([
      { author: 'e', at: '2026-11-28T17:00:00Z', text: 'fourth line' },
      { author: 'd', at: '2026-11-28T16:00:00Z', text: 'third' },
      { author: 'b', at: '2026-11-28T14:00:00Z', text: 'second' },
    ]);
  });

  it('reads a topic made through the website from its first comment', () => {
    const feed = shapePresets(
      {
        discussions: [
          discussion({
            author: person('giscus'),
            body: 'Container for a comment box',
            bodyText: 'Container for a comment box',
            comments: {
              totalCount: 2,
              nodes: [
                comment('sofia', '2026-11-28T12:01:00Z', `Mine: ${CODE}`),
                comment('kai', '2026-11-28T13:00:00Z', 'Lovely'),
              ],
            },
          }),
        ],
      },
      'now',
    );
    const [preset] = readPresetFeed(feed) ?? [];
    expect(preset.author).toBe('sofia');
    expect(preset.code).toBe(CODE);
    expect(preset.replies).toBe(1);
    expect(preset.latest.map((one) => one.author)).toEqual(['kai']);
  });

  it('puts the newest post first', () => {
    const feed = shapePresets(
      {
        discussions: [
          discussion({
            number: 5,
            url: URL_OF(5),
            createdAt: '2026-11-01T00:00:00Z',
          }),
          discussion({
            number: 6,
            url: URL_OF(6),
            createdAt: '2026-11-20T00:00:00Z',
          }),
        ],
      },
      'now',
    );
    expect(readPresetFeed(feed)?.map((preset) => preset.post)).toEqual([6, 5]);
  });
});

describe('finding the code in a post', () => {
  it('takes the fenced block first, then a bare code', () => {
    expect(codeIn(`see ${OTHER}\n\`\`\`fluideq-preset\n${CODE}\n\`\`\``)).toBe(
      CODE,
    );
    expect(codeIn(`Try this: ${OTHER}.`)).toBe(OTHER);
  });

  it('finds nothing in words, in part of a longer token, or in no text', () => {
    expect(codeIn('No preset here')).toBeNull();
    expect(codeIn(`xFQP1.${'A'.repeat(20)}`)).toBeNull();
    expect(codeIn(undefined)).toBeNull();
  });
});

describe('the Gaming presets file the workflow writes beside it', () => {
  const GAMING = `FQG1.${'Gm4_-q'.repeat(1500)}`;
  const gamingPost = (fields: Record<string, unknown> = {}) =>
    discussion({
      number: 77,
      url: URL_OF(77),
      title: 'Ranked nights',
      body: `**Ranked nights**\n\`\`\`fluideq-gaming\n${GAMING}\n\`\`\``,
      bodyText: `Ranked nights ${GAMING}`,
      category: { slug: 'gaming-presets' },
      ...fields,
    });

  it('lists a Gaming presets post with a profile code, longer than a preset’s', () => {
    expect(GAMING.length).toBeGreaterThan(4000);
    const feed = shapeGamingPresets(
      { discussions: [gamingPost(), discussion()] },
      'now',
    );
    const read = readGamingFeed(feed);
    expect(read?.map((one) => [one.post, one.code])).toEqual([[77, GAMING]]);
    // The control: the Presets file of the same forum holds only the preset.
    expect(
      readPresetFeed(
        shapePresets({ discussions: [gamingPost(), discussion()] }, 'now'),
      )?.map((one) => one.post),
    ).toEqual([41]);
  });

  it('never takes a preset’s code on the Gaming board, nor a profile’s on Presets', () => {
    const crossed = shapeGamingPresets(
      {
        discussions: [
          gamingPost({
            body: `\`\`\`fluideq-preset\n${CODE}\n\`\`\``,
            bodyText: CODE,
          }),
        ],
      },
      'now',
    );
    expect(crossed.presets).toEqual([]);
    expect(
      shapePresets(
        { discussions: [discussion({ body: GAMING, bodyText: GAMING })] },
        'now',
      ).presets,
    ).toEqual([]);
    expect(gamingCodeIn(`see ${GAMING}.`)).toBe(GAMING);
    expect(gamingCodeIn(`see ${CODE}.`)).toBeNull();
  });
});
