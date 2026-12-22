/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/
import fs from 'fs';
import path from 'path';

import type { TStudioChatEntry } from '../../../common/studioChat';
import type { IChatSession } from '../../../main/studioChat/chatLaunch';
import createChatQueue from '../../../main/studioChat/chatQueue';
import { readStreamLine } from '../../../main/studioChat/chatStream';
import createChatTurns from '../../../main/studioChat/chatTurns';

/**
 * A Higgsfield generation played through a reply as Claude Code streams it
 * (`chatTurns.ts`): the card opens working on generate_image, main fetches
 * the picture the moment jobs_wait names it, and the picture lands on that
 * card - while the reply goes on, or after it has ended.
 */

jest.mock('../../../main/studioChat/chatVersions', () => ({
  keepReplyVersion: jest.fn(() => undefined),
  nextReplyVersion: jest.fn(() => 1),
}));
jest.mock('../../../main/studioChat/chatPicture', () => ({
  chatPictureFromBytes: jest.fn(() => 'data:image/jpeg;base64,AA=='),
  chatPictureFromDataUrl: jest.fn(() => 'data:image/jpeg;base64,AA=='),
  chatPictureKeepingAlpha: jest.fn(() => 'data:image/png;base64,AA=='),
}));

const PROJECT = 'project';
const JOB = '9d3026d0-8318-4d3c-8435-be3bfb48e616';
const URL = `https://d1fixture.cloudfront.net/user_fixture/hf_20261130_012653_${JOB}.png`;
const PICTURE = 'data:image/png;base64,bWFkZQ==';
const MADE = { picture: PICTURE, hash: 'a'.repeat(32) };

type TReply = Extract<TStudioChatEntry, { kind: 'claude' }>;

const fixture = fs
  .readFileSync(
    path.join(__dirname, '../../data/higgsfield-generation.jsonl'),
    'utf8',
  )
  .split(/\r?\n/)
  .filter(Boolean);

const setUp = (
  fetchMade: (
    url: string,
    signal: AbortSignal,
  ) => Promise<typeof MADE | undefined>,
) => {
  const entries: TStudioChatEntry[] = [];
  const told: TReply[] = [];
  // The window told of a reply, or the chat's file of an entry: what a
  // fetch landing does, waited on as the event it is, never polled.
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
        told.push(entry);
      }
      heard();
    },
    tell: (_projectId, entry) => {
      if (entry.kind === 'claude') {
        told.push(entry);
      }
      heard();
    },
    save: () => undefined,
    saveWith: () => undefined,
    versionsOf: () => 'versions',
    entriesOf: () => entries,
    dropAsks: () => undefined,
    fetchMade,
  });
  const session: IChatSession = {
    process: { write: () => undefined, end: jest.fn(), position: () => 0 },
    folder: 'folder',
    brief: 'brief-key',
    model: 'default',
    effort: 'default',
    stopping: false,
    sendingNow: false,
  };
  turns.begin(PROJECT, session, [{ words: 'widen it' }]);
  const play = (lines: readonly string[]) =>
    lines
      .flatMap((line) => readStreamLine(line))
      .forEach((event) => {
        if (event.type !== 'session' && event.type !== 'permission') {
          turns.onEvent(PROJECT, session, event);
        }
      });
  const last = () => told[told.length - 1];
  return { turns, session, entries, play, last, nextTold };
};

const deferred = () => {
  let settle: (made: typeof MADE | undefined) => void = () => undefined;
  const promise = new Promise<typeof MADE | undefined>((resolve) => {
    settle = resolve;
  });
  return { promise, resolve: (made: typeof MADE | undefined) => settle(made) };
};

const cardOf = (reply: TReply) =>
  reply.steps.find((step) => step.made?.job === JOB);

it('is said to be coming in until it is, though its reply has ended', async () => {
  const fetched = deferred();
  const { turns, play, nextTold } = setUp(() => fetched.promise);
  play(fixture);
  // The chat's pane may close now: what lets its Claude Code go asks this.
  expect(turns.isWorking(PROJECT, undefined)).toBe(false);
  expect(turns.isBringing(PROJECT)).toBe(true);
  expect(turns.isBringing('another')).toBe(false);
  const landed = nextTold();
  fetched.resolve(MADE);
  await landed;
  expect(turns.isBringing(PROJECT)).toBe(false);
});

describe('a Higgsfield generation in a reply', () => {
  it('shows the card working, then the picture on it once main has it', async () => {
    const fetched = deferred();
    const fetchMade = jest.fn(() => fetched.promise);
    const { play, last, nextTold } = setUp(fetchMade);

    play(fixture.slice(0, 6));
    expect(cardOf(last())).toMatchObject({
      id: 'toolu_generate',
      made: { job: JOB, state: 'working' },
    });
    expect(fetchMade).not.toHaveBeenCalled();

    play(fixture.slice(6));
    expect(fetchMade).toHaveBeenCalledTimes(1);
    expect(fetchMade).toHaveBeenCalledWith(URL, expect.any(AbortSignal));
    expect(cardOf(last())?.made).toEqual({ job: JOB, state: 'fetching' });

    const landed = nextTold();
    fetched.resolve(MADE);
    await landed;
    expect(cardOf(last())).toMatchObject({
      id: 'toolu_generate',
      picture: PICTURE,
      made: { job: JOB, state: 'done' },
    });
  });

  it('a picture that arrives after the reply ended lands in the chat all the same', async () => {
    const fetched = deferred();
    const { play, entries, nextTold } = setUp(() => fetched.promise);
    play(fixture);
    play(['{"type":"result","subtype":"success","is_error":false}']);
    const ended = entries.find(
      (entry): entry is TReply => entry.kind === 'claude',
    );
    expect(ended && cardOf(ended)?.made?.state).toBe('fetching');

    const landed = nextTold();
    fetched.resolve(MADE);
    await landed;
    const reply = entries.find(
      (entry): entry is TReply => entry.kind === 'claude',
    );
    expect(reply && cardOf(reply)).toMatchObject({
      picture: PICTURE,
      made: { job: JOB, state: 'done' },
    });
  });

  it('a picture main could not bring in says so on the card', async () => {
    const { play, last, nextTold } = setUp(() => Promise.resolve(undefined));
    play(fixture);
    await nextTold();
    expect(cardOf(last())?.made).toEqual({
      job: JOB,
      state: 'failed',
      reason: 'unreadable',
    });
  });

  it('the fetch outlives the reply’s own end: its signal is still running', async () => {
    const signals: AbortSignal[] = [];
    const fetched = deferred();
    const { play, nextTold } = setUp((_url, signal) => {
      signals.push(signal);
      return fetched.promise;
    });
    play(fixture);
    play(['{"type":"result","subtype":"success","is_error":false}']);
    expect(signals).toHaveLength(1);
    expect(signals[0].aborted).toBe(false);
    const landed = nextTold();
    fetched.resolve(MADE);
    await landed;
  });

  /** A fetch that runs until its signal lets it go, as `fetchMadePicture` does. */
  const untilLetGo =
    (signals: AbortSignal[]) => (_url: string, signal: AbortSignal) => {
      signals.push(signal);
      return new Promise<undefined>((resolve) => {
        signal.addEventListener('abort', () => resolve(undefined));
      });
    };

  it('Stop lets the fetch go, the card says so, and the next reply’s fetch runs on a fresh signal', async () => {
    const signals: AbortSignal[] = [];
    const { turns, session, play, last, nextTold } = setUp(untilLetGo(signals));
    play(fixture);
    expect(signals[0].aborted).toBe(false);
    const landed = nextTold();
    turns.stop(PROJECT, session);
    expect(signals[0].aborted).toBe(true);
    await landed;
    expect(cardOf(last())?.made).toEqual({
      job: JOB,
      state: 'failed',
      reason: 'unreadable',
    });

    play(['{"type":"result","subtype":"success","is_error":false}']);
    turns.begin(PROJECT, session, [{ words: 'again' }]);
    play(fixture.map((line) => line.replace(/toolu_/g, 'toolu_next_')));
    expect(signals).toHaveLength(2);
    expect(signals[1].aborted).toBe(false);
  });

  it('the process ending lets the fetch go', () => {
    const signals: AbortSignal[] = [];
    const { turns, session, play } = setUp(untilLetGo(signals));
    play(fixture);
    expect(signals[0].aborted).toBe(false);
    turns.ended(PROJECT, session, 'crashed');
    expect(signals[0].aborted).toBe(true);
  });

  it('fetches a picture once, however often it is asked of again', async () => {
    const fetched = deferred();
    const fetchMade = jest.fn(() => fetched.promise);
    const { play, last, nextTold } = setUp(fetchMade);
    play(fixture);
    // Asked of again, by another wait, while it is being brought in and after.
    const again = fixture
      .slice(8)
      .map((line) => line.replace(/toolu_wait2/g, 'toolu_wait3'));
    play(again);
    const landed = nextTold();
    fetched.resolve(MADE);
    await landed;
    expect(cardOf(last())?.made?.state).toBe('done');
    play(again.map((line) => line.replace(/toolu_wait3/g, 'toolu_wait4')));
    expect(fetchMade).toHaveBeenCalledTimes(1);
    expect(cardOf(last())?.picture).toBe(PICTURE);
  });
});
