/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/
import fs from 'fs';
import os from 'os';
import path from 'path';

import type { TStudioChatEntry } from '../../../common/studioChat';
import type { IChatSession } from '../../../main/studioChat/chatLaunch';
import createChatQueue from '../../../main/studioChat/chatQueue';
import { readStreamLine } from '../../../main/studioChat/chatStream';
import { readEntry } from '../../../main/studioChat/chatTranscript';
import createChatTurns from '../../../main/studioChat/chatTurns';
import { readClaudeHistory } from '../../../main/studioChat/claudeHistory';
import { pictureHashOf } from '../../../main/studioChat/picturesOnce';

/**
 * Every picture once in a chat (Ivan, 2026-11-29: "we don't want
 * duplicates, we need to fix this properly"). His Higgsfield outpaint came
 * back three times: the generation, "Imagen skyline-wide.png creada" when
 * Claude saved it into art/, and "Leyó …" when Claude opened it. Same
 * picture by content - the hash of its bytes - never by name: a crop or an
 * edit is a picture of its own.
 */

jest.mock('../../../main/studioChat/chatVersions', () => ({
  keepReplyVersion: jest.fn(() => undefined),
  nextReplyVersion: jest.fn(() => 1),
}));
jest.mock('../../../main/studioChat/chatPicture', () => ({
  chatPictureFromBytes: jest.fn(() => 'data:image/jpeg;base64,c2F2ZWQ='),
  chatPictureFromDataUrl: jest.fn(() => 'data:image/jpeg;base64,cmVhZA=='),
  chatPictureKeepingAlpha: jest.fn(() => 'data:image/png;base64,cmVhZA=='),
  chatPictureKeepingAlphaBytes: jest.fn(() => 'data:image/png;base64,c2F2ZWQ='),
}));

type TReply = Extract<TStudioChatEntry, { kind: 'claude' }>;

const JOB = '9d3026d0-8318-4d3c-8435-be3bfb48e616';
const CARD = 'data:image/png;base64,Y2FyZA==';

/** The picture Higgsfield made, as main fetched it and Claude saved it. */
const MADE = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4]);
/** The same picture edited (a crop, the dust taken out): other bytes. */
const EDITED = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 9, 9, 9, 9]);
/** What Claude Code hands back of a large picture: made smaller. */
const SHOWN_TO_CLAUDE = Buffer.from([0xff, 0xd8, 0xff, 7, 7]).toString(
  'base64',
);

const fixture = fs
  .readFileSync(
    path.join(__dirname, '../../data/higgsfield-generation.jsonl'),
    'utf8',
  )
  .split(/\r?\n/)
  .filter(Boolean);

let folder: string;
beforeEach(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), 'feq-pictures-once-'));
  fs.mkdirSync(path.join(folder, 'art'));
});
afterEach(() => fs.rmSync(folder, { recursive: true, force: true }));

const toolUse = (id: string, name: string, input: Record<string, unknown>) =>
  JSON.stringify({
    type: 'assistant',
    message: { content: [{ type: 'tool_use', id, name, input }] },
  });
const result = (id: string, content: unknown) =>
  JSON.stringify({
    type: 'user',
    message: {
      content: [{ type: 'tool_result', tool_use_id: id, content }],
    },
  });
const imageBlock = [
  {
    type: 'image',
    source: { type: 'base64', media_type: 'image/jpeg', data: SHOWN_TO_CLAUDE },
  },
];

const setUp = (
  fetchMade?: () => Promise<{ picture: string; hash: string } | undefined>,
) => {
  const entries: TStudioChatEntry[] = [];
  let latest: TReply | undefined;
  // A fetch landing tells the window: waited on as that event, never polled.
  const waiting: Array<() => void> = [];
  const heard = () => waiting.splice(0).forEach((wake) => wake());
  const nextTold = () =>
    new Promise<void>((resolve) => {
      waiting.push(resolve);
    });
  const turns = createChatTurns({
    queue: createChatQueue(() => undefined),
    upsert: (_projectId, entry) => {
      const at = entries.findIndex(({ id }) => id === entry.id);
      if (at === -1) {
        entries.push(entry);
      } else {
        entries[at] = entry;
      }
      if (entry.kind === 'claude') {
        latest = entry;
      }
      heard();
    },
    tell: (_projectId, entry) => {
      if (entry.kind === 'claude') {
        latest = entry;
      }
      heard();
    },
    save: () => undefined,
    saveWith: () => undefined,
    versionsOf: () => 'versions',
    entriesOf: () => entries,
    dropAsks: () => undefined,
    ...(fetchMade ? { fetchMade } : {}),
  });
  const session: IChatSession = {
    process: { write: () => undefined, end: jest.fn(), position: () => 0 },
    folder,
    brief: 'brief-key',
    model: 'default',
    effort: 'default',
    stopping: false,
    sendingNow: false,
  };
  turns.begin('project', session, [{ words: 'widen it' }]);
  const play = (lines: readonly string[]) =>
    lines
      .flatMap((line) => readStreamLine(line))
      .forEach((event) => {
        if (event.type !== 'session' && event.type !== 'permission') {
          turns.onEvent('project', session, event);
        }
      });
  return { play, entries, nextTold, reply: () => latest as TReply };
};

/** Claude saves a picture into art/ with a command of its own. */
const save = (
  play: (lines: readonly string[]) => void,
  name: string,
  bytes: Uint8Array,
) => {
  play([toolUse('toolu_save', 'Bash', { command: `curl -s -o ${name} …` })]);
  fs.writeFileSync(path.join(folder, 'art', name), bytes);
  play([result('toolu_save', '')]);
};

/** Claude opens a picture file to look at it. */
const read = (play: (lines: readonly string[]) => void, name: string) => {
  play([
    toolUse('toolu_read', 'Read', {
      file_path: path.join(folder, 'art', name),
    }),
    result('toolu_read', imageBlock),
  ]);
};

const shown = (reply: TReply) =>
  reply.steps.flatMap((step) => (step.picture ? [step.id] : []));

describe('each picture once in the chat', () => {
  it('a generation, then Claude saving it, then reading it: one picture, on the card', async () => {
    const { play, reply, nextTold } = setUp(() =>
      Promise.resolve({ picture: CARD, hash: pictureHashOf(MADE) }),
    );
    play(fixture);
    await nextTold();
    expect(reply().steps.find((s) => s.id === 'toolu_generate')?.picture).toBe(
      CARD,
    );
    save(play, 'skyline-wide.png', MADE);
    read(play, 'skyline-wide.png');

    expect(shown(reply())).toEqual(['toolu_generate']);
    // The later steps keep their lines: the file saved, the file read.
    const kinds = reply().steps.map(({ id, kind }) => `${kind}:${id}`);
    expect(kinds).toContain('picture:toolu_save/made-0');
    expect(kinds).toContain('read:toolu_read');
  });

  it('the card keeps the picture even when Claude’s own copy came first', async () => {
    let finish: (made: { picture: string; hash: string }) => void = () =>
      undefined;
    const { play, reply, nextTold } = setUp(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    play(fixture);
    save(play, 'skyline-wide.png', MADE);
    // Shown on the save until the card has it: the first to carry it.
    expect(shown(reply())).toEqual(['toolu_save/made-0']);
    const landed = nextTold();
    finish({ picture: CARD, hash: pictureHashOf(MADE) });
    await landed;
    expect(shown(reply())).toEqual(['toolu_generate']);
  });

  it('a generation, then an edited copy saved: two pictures', async () => {
    const { play, reply, nextTold } = setUp(() =>
      Promise.resolve({ picture: CARD, hash: pictureHashOf(MADE) }),
    );
    play(fixture);
    await nextTold();
    expect(shown(reply())).toEqual(['toolu_generate']);
    save(play, 'skyline-clean.png', EDITED);
    expect(shown(reply())).toEqual(['toolu_generate', 'toolu_save/made-0']);
  });

  it('a picture read with nothing made before it: shown once, then not again', () => {
    fs.writeFileSync(path.join(folder, 'art', 'reference.png'), MADE);
    const { play, reply } = setUp();
    read(play, 'reference.png');
    expect(shown(reply())).toEqual(['toolu_read']);
    play([
      toolUse('toolu_again', 'Read', {
        file_path: path.join(folder, 'art', 'reference.png'),
      }),
      result('toolu_again', imageBlock),
    ]);
    expect(shown(reply())).toEqual(['toolu_read']);
  });

  it('a picture shown in an earlier reply is not shown again in a later one', () => {
    fs.writeFileSync(path.join(folder, 'art', 'reference.png'), MADE);
    const { play, entries } = setUp();
    read(play, 'reference.png');
    play(['{"type":"result","subtype":"success","is_error":false}']);
    const later = setUp();
    // The same chat: the earlier reply is in it.
    later.entries.push(...entries);
    later.play([
      toolUse('toolu_later', 'Read', {
        file_path: path.join(folder, 'art', 'reference.png'),
      }),
      result('toolu_later', imageBlock),
    ]);
    expect(shown(later.reply())).toEqual([]);
  });
});

describe('a chat opened again', () => {
  it('a saved chat reads back with each picture once, as it was kept', () => {
    const hash = pictureHashOf(MADE);
    const saved = readEntry({
      kind: 'claude',
      id: 'reply',
      text: '',
      state: 'done',
      steps: [
        {
          id: 'generate',
          kind: 'make',
          state: 'done',
          picture: CARD,
          pictureHash: hash,
          made: { job: JOB, state: 'done' },
        },
        {
          id: 'read',
          kind: 'read',
          file: 'wide.png',
          state: 'done',
          pictureHash: hash,
        },
        { id: 'odd', kind: 'read', state: 'done', pictureHash: 'not a hash' },
      ],
    }) as TReply;
    expect(saved.steps.map((s) => [s.id, !!s.picture, s.pictureHash])).toEqual([
      ['generate', true, hash],
      ['read', false, hash],
      ['odd', false, undefined],
    ]);
  });

  it('a chat rebuilt from Claude Code’s history shows each picture once', () => {
    const file = path.join(folder, 'art', 'reference.png');
    fs.writeFileSync(file, MADE);
    const line = (message: Record<string, unknown>) =>
      JSON.stringify({ cwd: folder, sessionId: 'session-1234', ...message });
    const history = [
      line({ type: 'user', message: { role: 'user', content: 'Look at it.' } }),
      line({
        type: 'assistant',
        message: {
          content: [
            {
              type: 'tool_use',
              id: 'r1',
              name: 'Read',
              input: { file_path: file },
            },
          ],
        },
      }),
      line({
        type: 'user',
        message: {
          content: [
            { type: 'tool_result', tool_use_id: 'r1', content: imageBlock },
          ],
        },
      }),
      line({
        type: 'assistant',
        message: {
          content: [
            {
              type: 'tool_use',
              id: 'r2',
              name: 'Read',
              input: { file_path: file },
            },
          ],
        },
      }),
      line({
        type: 'user',
        message: {
          content: [
            { type: 'tool_result', tool_use_id: 'r2', content: imageBlock },
          ],
        },
      }),
    ].join('\n');
    const rebuilt = readClaudeHistory(history, folder);
    const replies = (rebuilt?.entries ?? []).filter(
      (entry): entry is TReply => entry.kind === 'claude',
    );
    expect(replies.flatMap(shown)).toEqual(['r1']);
  });
});

describe('a reply’s words', () => {
  it('streamed, then repeated whole and as the result: shown once', () => {
    const { play, reply } = setUp();
    play([
      JSON.stringify({
        type: 'stream_event',
        event: { type: 'content_block_start', content_block: { type: 'text' } },
      }),
      JSON.stringify({
        type: 'stream_event',
        event: {
          type: 'content_block_delta',
          delta: { type: 'text_delta', text: 'A calm pink ' },
        },
      }),
      JSON.stringify({
        type: 'stream_event',
        event: {
          type: 'content_block_delta',
          delta: { type: 'text_delta', text: 'and gold city.' },
        },
      }),
      JSON.stringify({
        type: 'assistant',
        message: {
          content: [{ type: 'text', text: 'A calm pink and gold city.' }],
        },
      }),
      JSON.stringify({
        type: 'result',
        subtype: 'success',
        is_error: false,
        result: 'A calm pink and gold city.',
      }),
    ]);
    expect(reply().text).toBe('A calm pink and gold city.');
  });
});
