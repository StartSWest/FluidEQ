/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A chat whose file cannot be read is not an empty chat: taken for one, the
 * next save wrote over everything said in it. A file another program holds is
 * left alone until it reads; one that holds no chat is kept beside before
 * anything is written where it was. A project with no file is a new chat. Run
 * on real folders, through the modules main runs; what the whole chat does
 * meanwhile is in `studioChatShared.test.ts`.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  holdFile,
  launchChatModules,
  releaseHeldFiles,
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
/** A chat cut off half way through being written. */
const HALF = '{"entries":[{"kind":"me","id":"me-1","text":"make it';

let outer: string;
let root: string;

const chatDir = () => path.join(root, PROJECT);
const chatFile = () => path.join(chatDir(), 'chat.json');
const text = (file: string = chatFile()) => fs.readFileSync(file, 'utf8');
const onDisk = () =>
  JSON.parse(text()) as { entries: { id: string }[]; picks?: unknown };

const put = (contents: string) => {
  fs.mkdirSync(chatDir(), { recursive: true });
  fs.writeFileSync(chatFile(), contents);
};

/** The files kept beside the chat for being no chat. */
const keptAside = () =>
  fs
    .readdirSync(chatDir())
    .filter((name) => /^chat\.damaged-\d+\.json$/.test(name))
    .map((name) => text(path.join(chatDir(), name)));

const launch = () =>
  launchChatModules({
    root,
    folder: path.join(outer, 'scene'),
    projectId: PROJECT,
    handlers: mockHandlers,
  });

beforeEach(() => {
  outer = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-chat-unread-'));
  root = path.join(outer, 'studio-chat');
  fs.mkdirSync(root);
});

afterEach(() => {
  releaseHeldFiles();
  fs.rmSync(outer, { recursive: true, force: true });
});

describe("a chat's file that cannot be read", () => {
  it('is not written over by a pick made meanwhile, and is once it reads', () => {
    put(JSON.stringify({ entries: [said('me-1', 'make it rain')] }));
    const before = text();
    const main = launch();
    const release = holdFile(chatFile());

    main.pick('sonnet', 'low');
    main.say('me-2', 'and now snow');
    release();

    expect(text()).toBe(before);
    // The control: the same pick, on the file it can read again.
    main.pick('sonnet', 'low');
    expect(onDisk()).toEqual({
      picks: { model: 'sonnet', effort: 'low' },
      entries: [said('me-1', 'make it rain')],
    });
  });

  it('that holds no chat is kept beside before a chat is written there', () => {
    put(HALF);
    const main = launch();

    main.say('me-2', 'anew');
    main.say('me-3', 'and more');

    expect(keptAside()).toEqual([HALF]);
    expect(onDisk().entries.map(({ id }) => id)).toEqual(['me-2', 'me-3']);
  });

  it('that holds no chat is kept when an earlier chat is opened in its place', async () => {
    put(JSON.stringify({ entries: [said('me-1', 'make it rain')] }));
    await launch().newChat();
    const [id] = fs.readdirSync(path.join(chatDir(), 'past'));
    put(HALF);

    await launch().openPast(id as string);

    expect(keptAside()).toEqual([HALF]);
    expect(onDisk().entries).toEqual([said('me-1', 'make it rain')]);
  });

  it.each([
    ['no file', undefined],
    ['an empty file', ''],
  ])('is not what %s is: a new chat, with nothing kept', (_name, contents) => {
    fs.mkdirSync(chatDir(), { recursive: true });
    if (contents !== undefined) {
      put(contents);
    }

    launch().say('me-1', 'first');

    expect(keptAside()).toEqual([]);
    expect(onDisk().entries).toEqual([said('me-1', 'first')]);
  });
});
