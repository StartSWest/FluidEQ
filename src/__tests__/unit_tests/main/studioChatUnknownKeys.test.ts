/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A chat's file is FluidWallpapers' to write too (`studioShare/sharedChats.ts`),
 * with keys and steps FluidEQ does not know, and every write of FluidEQ's keeps
 * them. Read into only what it knows, a chat lost the rest at the next save.
 * The keys here are made up, one at each depth a saved object is read at. Run
 * on real folders, through the modules main runs.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import type { TStudioChatEntry } from '../../../common/studioChat';
import { bringChatInto } from '../../../main/studioShare/sharedChats';
import {
  launchChatModules,
  saidByMember as said,
  type TChatHandlers,
} from '../../utils/studioChatModules';

const mockHandlers: TChatHandlers = new Map();
jest.mock('electron', () => ({
  ipcMain: {
    handle: (
      channel: string,
      listener: (event: unknown, arg?: unknown) => unknown,
    ) => mockHandlers.set(channel, listener),
    removeHandler: (channel: string) => mockHandlers.delete(channel),
  },
}));

const PROJECT = '11111111-2222-4333-8444-555555555555';
type TReply = Extract<TStudioChatEntry, { kind: 'claude' }>;

/** A chat as another app left it: every value one FluidEQ reads as it is. */
const theirChat = () => ({
  sessionId: 'aaaaaaaa-1111-4222-8333-bbbbbbbbbbbb',
  otherChoice: { mode: 'picked', list: ['a', 'b'] },
  picks: { model: 'opus', effort: 'high', otherPick: true },
  context: { used: 1200, window: 200_000, otherRead: 'yes' },
  history: { app: 'fluidwallpapers', last: 'me-0', otherMark: 1 },
  entries: [
    {
      kind: 'me',
      id: 'me-1',
      text: 'make it rain',
      otherAttached: { name: 'a.png' },
    },
    {
      kind: 'claude',
      id: 'reply-1',
      text: 'Raining.',
      state: 'failed',
      failure: 'limit',
      limit: { window: 'week', resetsAt: 1_900_000_000_000, otherLimit: 'x' },
      otherAnsweredBy: 'a name',
      steps: [
        {
          id: 'step-1',
          kind: 'read',
          state: 'done',
          file: 'scene.json',
          tokens: { before: 10, after: 5, otherTokens: 2 },
          made: { job: 'job-1', state: 'done', otherMade: 'z' },
          otherWhy: ['one'],
        },
      ],
    },
  ],
});

const step = (id: string, kind: string, state = 'done') => ({
  id,
  kind,
  state,
});

/** A chat whose one reply has `steps`, as another app left it. */
const chatWithSteps = (steps: unknown[]) => ({
  entries: [
    said('me-1', 'make it rain'),
    {
      kind: 'claude',
      id: 'reply-1',
      text: 'Raining.',
      state: 'done',
      steps,
    },
  ],
});

let outer: string;
let root: string;

const chatFile = () => path.join(root, PROJECT, 'chat.json');

const write = (file: string, contents: unknown) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(contents));
};

const onDisk = (file: string = chatFile()) =>
  JSON.parse(fs.readFileSync(file, 'utf8')) as {
    sessionId?: string;
    entries: (Record<string, unknown> & { steps?: { id: string }[] })[];
  };

/** The chat's modules on `root`, as main makes them at launch. */
const launch = () =>
  launchChatModules({
    root,
    folder: path.join(outer, 'scene'),
    projectId: PROJECT,
    handlers: mockHandlers,
  });

beforeEach(() => {
  outer = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-chat-keys-'));
  root = path.join(outer, 'studio-chat');
  fs.mkdirSync(root);
});

afterEach(() => {
  fs.rmSync(outer, { recursive: true, force: true });
});

describe("the keys of a chat's file FluidEQ does not know", () => {
  it('are all still there after a save, at every depth', () => {
    write(chatFile(), theirChat());

    launch().say('me-2', 'and now snow');

    // The new message is the control: this is FluidEQ's own writing of it.
    expect(onDisk()).toEqual({
      ...theirChat(),
      entries: [...theirChat().entries, said('me-2', 'and now snow')],
    });
  });

  it('are still there after a pick, which changes the model and effort only', () => {
    write(chatFile(), theirChat());

    launch().pick('sonnet', 'low');

    expect(onDisk()).toEqual({
      ...theirChat(),
      picks: { model: 'sonnet', effort: 'low', otherPick: true },
    });
  });

  it('are still there in a save made while a reply is being written', () => {
    write(chatFile(), theirChat());
    const main = launch();
    const reply: TReply = {
      kind: 'claude',
      id: 'reply-2',
      text: 'Snowing',
      steps: [],
      state: 'working',
    };
    main.writing(reply);

    main.pick('opus', 'high');

    expect(onDisk()).toEqual({
      ...theirChat(),
      entries: [...theirChat().entries, reply],
    });
  });

  it('go aside with their chat and come back with it, and stay out of a new one', async () => {
    write(chatFile(), theirChat());
    const main = launch();

    await main.newChat();
    main.say('me-9', 'another chat');
    expect(onDisk()).toEqual({ entries: [said('me-9', 'another chat')] });

    const past = path.join(root, PROJECT, 'past');
    const [id] = fs.readdirSync(past);
    await main.openPast(id as string);
    main.say('me-2', 'back again');

    expect(onDisk()).toEqual({
      ...theirChat(),
      entries: [...theirChat().entries, said('me-2', 'back again')],
    });
  });

  it('are no way back in for a value FluidEQ refuses', () => {
    write(chatFile(), {
      sessionId: 'not a session id!',
      otherChoice: 'kept',
      entries: [
        {
          kind: 'me',
          id: 'me-1',
          text: 'hello',
          picture: 'https://example.com/a.png',
          otherAttached: 'kept',
        },
      ],
    });

    launch().say('me-2', 'again');

    expect(onDisk()).toEqual({
      otherChoice: 'kept',
      entries: [
        { kind: 'me', id: 'me-1', text: 'hello', otherAttached: 'kept' },
        said('me-2', 'again'),
      ],
    });
  });

  it("are still the shared chat's when an old chat is joined under it", () => {
    const old = path.join(outer, 'old');
    const shared = path.join(outer, 'shared');
    write(path.join(old, 'chat.json'), {
      entries: [said('me-0', 'from before')],
    });
    write(path.join(shared, 'chat.json'), {
      ...theirChat(),
      history: { app: 'fluideq', last: 'me-0' },
    });

    expect(bringChatInto(old, shared, 'fluideq')).toBe('merged');

    const { history, ...kept } = theirChat();
    expect(onDisk(path.join(shared, 'chat.json'))).toEqual({
      ...kept,
      entries: [said('me-0', 'from before'), ...theirChat().entries],
    });
  });
});

describe('the steps of a reply FluidEQ cannot read', () => {
  it('are written back where they were, and never shown', () => {
    // A kind it has no name for, and a state it has none for.
    const steps = [
      { ...step('theirs-1', 'their-kind'), otherName: 'a' },
      step('ours-1', 'read'),
      step('theirs-2', 'their-kind'),
      step('theirs-3', 'read', 'their-state'),
      step('ours-2', 'write'),
      step('theirs-4', 'their-kind'),
    ];
    write(chatFile(), chatWithSteps(steps));
    const main = launch();

    main.say('me-2', 'and now snow');
    main.say('me-3', 'and wind');
    // Read again from what was written, and written again: no step twice.
    launch().say('me-4', 'and hail');

    expect(onDisk().entries[1]?.steps).toEqual(steps);
    // What the window draws is what FluidEQ can read, and only that.
    expect(main.shown().entries[1]).toMatchObject({
      steps: [{ id: 'ours-1' }, { id: 'ours-2' }],
    });
  });

  it('are all kept when FluidEQ changes the steps it can read', () => {
    write(
      chatFile(),
      chatWithSteps([
        step('theirs-1', 'their-kind'),
        step('ours-1', 'read'),
        step('theirs-2', 'their-kind'),
        step('ours-2', 'write'),
        step('theirs-3', 'their-kind'),
      ]),
    );
    const { cache } = launch();
    const { entries } = cache.transcriptOf(PROJECT);
    const reply = entries[1] as TReply;

    // As a picture that finishes later changes a reply: copied, and its
    // steps changed. One gone that others stood after, one added.
    entries[1] = {
      ...reply,
      steps: [
        ...reply.steps.filter(({ id }) => id === 'ours-2'),
        { id: 'added', kind: 'picture', state: 'done' },
      ],
    };
    cache.save(PROJECT);

    expect(onDisk().entries[1]?.steps?.map(({ id }) => id)).toEqual([
      'theirs-1',
      'ours-2',
      'theirs-3',
      'added',
      // What it stood after is gone: at the end.
      'theirs-2',
    ]);
  });
});
