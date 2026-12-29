/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A chat's file is FluidWallpapers' to write too (`studioShare/sharedChats.ts`),
 * with keys FluidEQ does not know, and every write of FluidEQ's keeps them.
 * Read into only the keys it knows, a chat lost the rest at the next save.
 * The keys here are made up, one at each depth a saved object is read at. Run
 * on real folders, through the modules main runs.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import type { TStudioChatEntry } from '../../../common/studioChat';
import createChatShown from '../../../main/studioChat/chatShown';
import { createTranscripts } from '../../../main/studioChat/chatTranscript';
import { createPastChats } from '../../../main/studioChat/pastChats';
import createTranscriptCache from '../../../main/studioChat/transcriptCache';
import { bringChatInto } from '../../../main/studioShare/sharedChats';

type THandler = (event: unknown, arg?: unknown) => unknown;
const mockHandlers = new Map<string, THandler>();
jest.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, listener: THandler) =>
      mockHandlers.set(channel, listener),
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
    entries: Record<string, unknown>[];
  };

const said = (id: string, text: string) => ({ kind: 'me' as const, id, text });

/** The chat's modules on `root`, as main makes them at launch. */
const launch = () => {
  mockHandlers.clear();
  const transcripts = createTranscripts(root);
  const { transcriptOf, save, saveWith, unload } =
    createTranscriptCache(transcripts);
  let reply: TReply | undefined;
  const target = { key: PROJECT, folder: path.join(outer, 'scene') };
  const { chatOf, setPicks } = createChatShown({
    transcriptOf,
    save,
    saveWith,
    replyOf: () => reply,
    isBusy: () => false,
    standingAsk: () => undefined,
    queuedOf: () => [],
  });
  createPastChats({
    root,
    transcripts,
    agentProject: () => ({ ok: true, id: PROJECT, folder: target.folder }),
    fromWindow: () => true,
    isBusy: () => false,
    letGo: unload,
    activeChat: () => chatOf(target),
  });
  const ask = (channel: string, arg?: unknown) => {
    const handler = mockHandlers.get(channel);
    if (!handler) {
      throw new Error(`${channel} is not handled`);
    }
    return handler({}, arg);
  };
  return {
    /** Something said in the open chat, and saved as a turn's end saves it. */
    say: (id: string, text: string) => {
      transcriptOf(PROJECT).entries.push(said(id, text));
      save(PROJECT);
    },
    pick: (model: string, effort: string) =>
      setPicks(target, { projectId: PROJECT, model, effort }),
    writing: (next: TReply) => {
      reply = next;
    },
    newChat: () => ask('studio-chat-new'),
    openPast: (id: string) => ask('studio-chat-open-past', id),
  };
};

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
