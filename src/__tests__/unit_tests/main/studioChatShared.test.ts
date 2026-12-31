/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Studio's chat shared with FluidWallpapers (Ivan, 2026-12-02: "no
 * copy", "both apps work on the same" chats; `studioShare/sharedChats.ts`).
 * The whole chat, on real files, with Claude Code faked:
 * - FluidEQ's old `studio-chat/<id>/` moves into the shared place at start;
 * - a reply takes the chat's `writer.lock`, and lets it go when it ends;
 * - while FluidWallpapers holds it, the chat says so, nothing is written,
 *   and what is sent waits, then goes on FluidWallpapers' latest the moment
 *   it lets go.
 */

const mockHandlers = new Map<string, (...args: unknown[]) => unknown>();

jest.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, fn: (...args: unknown[]) => unknown) =>
      mockHandlers.set(channel, fn),
    removeHandler: (channel: string) => mockHandlers.delete(channel),
  },
}));
jest.mock('../../../main/studioChat/chatVersions', () => ({
  keepReplyVersion: jest.fn(() => undefined),
  nextReplyVersion: jest.fn(() => 1),
}));
jest.mock('../../../main/studioChat/claudeCode', () => ({
  ...jest.requireActual('../../../main/studioChat/claudeCode'),
  findClaudeCode: () => 'claude',
  systemEnv: () => ({ platform: 'win32', env: {} }),
  signedInAccount: async () => undefined,
  claudeConfigFolder: () => 'no-claude-config',
}));
jest.mock('../../../main/studioChat/claudeModels', () => ({
  createClaudeModels: () => ({
    list: async () => [],
    known: () => undefined,
    refresh: () => undefined,
    refuse: () => undefined,
  }),
  CREDENTIALS: '.credentials.json',
  watchFolder: () => () => undefined,
}));
jest.mock('../../../main/studioChat/studioSkills', () => ({
  readShippedSkills: () => [],
  removeOldChatPlugin: () => undefined,
  shippedPluginDir: () => 'skills',
  skillsDigest: () => 'digest',
}));
// The plan's usage is read by a Claude Code of its own after a reply:
// never started here.
jest.mock('../../../main/studioChat/chatUsageRead', () => ({
  __esModule: true,
  default: () => ({ read: () => false, dispose: () => undefined }),
}));
// The door, the pictures and the videos are not this test's: only the
// chat's "Always allow", kept in its shared folder.
jest.mock('../../../main/studioChat/chatPictures', () => {
  const { createChatAsks } = jest.requireActual(
    '../../../main/studioChat/chatAsks',
  );
  return {
    createChatPictures: ({
      root,
      chatDirOf,
    }: {
      root: string;
      chatDirOf?: (projectId: string) => string;
    }) => ({
      asks: createChatAsks({
        root,
        ...(chatDirOf ? { dirOf: chatDirOf } : {}),
        show: () => undefined,
      }),
      noteServers: () => undefined,
      serversChanged: () => 0,
      address: async () => {
        throw new Error('no door in this test');
      },
      close: async () => undefined,
      dispose: async () => undefined,
    }),
  };
});

/* eslint-disable import/first -- the mocks above must be installed first */
import fs from 'fs';
import os from 'os';
import path from 'path';
import type { IStudioChat } from '../../../common/studioChat';
import type {
  IChatCommand,
  IChatLauncher,
  IChatProcessEvents,
} from '../../../main/studioChat/chatProcess';
import { createStudioChat } from '../../../main/studioChat/studioChat';
import {
  CHAT_LOCK_FILE,
  readChatLock,
  sharedChatDir,
} from '../../../main/studioShare/sharedChats';
import { holdFile, releaseHeldFiles } from '../../utils/studioChatModules';
/* eslint-enable import/first */

const PROJECT = 'night-drive';
const SESSION = '0b8f8f0e-5d1c-4d0b-9a55-3c3f2f1c8e11';

const say = (message: Record<string, unknown>) => JSON.stringify(message);

let base: string;
let userData: string;
let shared: string;
let folder: string;
let started: { command: IChatCommand; events: IChatProcessEvents }[];
let sent: { channel: string; payload: unknown }[];
let chat: ReturnType<typeof createStudioChat> | undefined;

const page = {
  isDestroyed: () => false,
  send: (channel: string, payload: unknown) => sent.push({ channel, payload }),
};
const window = { isDestroyed: () => false, webContents: page };

const call = async <T>(channel: string, arg?: unknown): Promise<T> => {
  const handler = mockHandlers.get(channel);
  if (!handler) {
    throw new Error(`nothing handles ${channel}`);
  }
  return (await handler({ sender: page }, arg)) as T;
};

const launcher: IChatLauncher = {
  start: (_id, command, events) => {
    started.push({ command, events });
    return { write: () => undefined, end: () => undefined, position: () => 0 };
  },
  restarting: () => false,
  takeUp: async () => undefined,
  close: () => undefined,
  rest: () => undefined,
};

const start = () => {
  chat = createStudioChat({
    userDataDir: userData,
    sharedRoot: shared,
    folderOf: (id) => (id === PROJECT ? folder : undefined),
    getMainWindow: () => window as never,
    agentProject: () => ({ ok: true, id: PROJECT, folder }),
    door: { look: jest.fn(), hear: jest.fn() } as never,
    version: '9.9.9',
    launcher,
    logger: { info: jest.fn(), warn: jest.fn() },
  });
};

const ask = (text: string) =>
  call('studio-chat-send', {
    text,
    brief: 'brief',
    model: 'default',
    effort: 'default',
  });

/** Until `check` holds, on the events the files and the chat make. */
const until = async (check: () => boolean) => {
  for (let tries = 0; tries < 200 && !check(); tries += 1) {
    // eslint-disable-next-line no-await-in-loop
    await new Promise((resolve) => {
      setTimeout(resolve, 10);
    });
  }
  if (!check()) {
    throw new Error('it never happened');
  }
};

const sharedDir = () => sharedChatDir(shared, folder);
const sharedFile = () => path.join(sharedDir(), 'chat.json');

/** FluidWallpapers, running now, answering in the chat. */
const wallpapersTakes = () => {
  fs.mkdirSync(sharedDir(), { recursive: true });
  fs.writeFileSync(
    path.join(sharedDir(), CHAT_LOCK_FILE),
    JSON.stringify({
      app: 'fluidwallpapers',
      pid: process.pid,
      boot: Date.now() - os.uptime() * 1000,
      at: Date.now(),
    }),
  );
};

beforeEach(() => {
  base = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-shared-chat-'));
  userData = path.join(base, 'userData');
  shared = path.join(base, 'home', '.ivancosoftware', 'studio-chat');
  folder = path.join(base, 'Documents', 'FluidEQ Studio', 'Night Drive');
  fs.mkdirSync(folder, { recursive: true });
  started = [];
  sent = [];
  mockHandlers.clear();
});

afterEach(() => {
  chat?.dispose();
  chat = undefined;
  releaseHeldFiles();
  fs.rmSync(base, { recursive: true, force: true });
});

describe('a chat shared with FluidWallpapers', () => {
  it("moves FluidEQ's own old chat into the shared place at start", async () => {
    const old = path.join(userData, 'studio-chat', PROJECT);
    fs.mkdirSync(old, { recursive: true });
    fs.writeFileSync(
      path.join(old, 'chat.json'),
      JSON.stringify({
        sessionId: SESSION,
        entries: [{ kind: 'me', id: 'me-1', text: 'Rain on the glass' }],
      }),
    );

    start();

    expect(fs.existsSync(path.join(old, 'chat.json'))).toBe(false);
    expect(JSON.parse(fs.readFileSync(sharedFile(), 'utf8')).sessionId).toBe(
      SESSION,
    );
    const shown = await call<IStudioChat>('studio-chat-load');
    expect(shown.entries.map(({ id }) => id)).toEqual(['me-1']);
    expect(shown.elsewhere).toBeUndefined();
  });

  it('joins its old chat with what FluidWallpapers said after it, read in place there: each entry once', async () => {
    // FluidWallpapers showed FluidEQ's old chat where it is and wrote only
    // what was said after it, going on from its last entry.
    const old = path.join(userData, 'studio-chat', PROJECT);
    fs.mkdirSync(old, { recursive: true });
    fs.writeFileSync(
      path.join(old, 'chat.json'),
      JSON.stringify({
        sessionId: SESSION,
        entries: [
          { kind: 'me', id: 'me-1', text: 'Rain on the glass' },
          {
            kind: 'claude',
            id: 'reply-1',
            text: 'Raining.',
            steps: [],
            state: 'done',
          },
        ],
      }),
    );
    fs.mkdirSync(sharedDir(), { recursive: true });
    fs.writeFileSync(
      sharedFile(),
      JSON.stringify({
        sessionId: SESSION,
        history: { app: 'fluideq', last: 'reply-1' },
        entries: [
          { kind: 'me', id: 'me-2', text: 'And thunder' },
          {
            kind: 'claude',
            id: 'reply-2',
            text: 'Thunder rolls.',
            steps: [],
            state: 'done',
          },
        ],
      }),
    );

    start();

    const shown = await call<IStudioChat>('studio-chat-load');
    expect(shown.entries.map(({ id }) => id)).toEqual([
      'me-1',
      'reply-1',
      'me-2',
      'reply-2',
    ]);
    const written = JSON.parse(fs.readFileSync(sharedFile(), 'utf8'));
    expect(written.history).toBeUndefined();
    expect(written.sessionId).toBe(SESSION);
    expect(fs.existsSync(path.join(old, 'chat.json'))).toBe(false);
    expect(fs.existsSync(path.join(sharedDir(), 'past'))).toBe(false);
  });

  it('keeps what the shared chat goes on from when it writes it, to be joined at a later start', async () => {
    // FluidWallpapers was answering at this start: the old chat stays.
    const old = path.join(userData, 'studio-chat', PROJECT);
    fs.mkdirSync(old, { recursive: true });
    fs.writeFileSync(
      path.join(old, 'chat.json'),
      JSON.stringify({
        entries: [{ kind: 'me', id: 'me-1', text: 'Rain on the glass' }],
      }),
    );
    wallpapersTakes();
    fs.writeFileSync(
      sharedFile(),
      JSON.stringify({
        history: { app: 'fluideq', last: 'me-1' },
        entries: [{ kind: 'me', id: 'me-2', text: 'And thunder' }],
      }),
    );
    start();
    expect(fs.existsSync(path.join(old, 'chat.json'))).toBe(true);
    fs.rmSync(path.join(sharedDir(), CHAT_LOCK_FILE));

    await ask('And wind');
    await until(() => started.length === 1);

    const written = JSON.parse(fs.readFileSync(sharedFile(), 'utf8'));
    // Written by this start, with what was said here and its reply...
    const said = (written.entries as { kind: string; text: string }[])
      .filter(({ kind }) => kind === 'me')
      .map(({ text }) => text);
    expect(said).toEqual(['And thunder', 'And wind']);
    expect(written.entries).toHaveLength(3);
    // ...and still going on from the old chat.
    expect(written.history).toEqual({ app: 'fluideq', last: 'me-1' });
  });

  it('takes the chat for a reply, and lets it go when the reply ends', async () => {
    start();
    await ask('Make it rain');

    expect(started).toHaveLength(1);
    expect(readChatLock(sharedDir())).toMatchObject({
      app: 'fluideq',
      pid: process.pid,
    });

    started[0].events.line(
      say({ type: 'result', subtype: 'success', is_error: false }),
    );
    await until(() => !fs.existsSync(path.join(sharedDir(), CHAT_LOCK_FILE)));
    const written = JSON.parse(fs.readFileSync(sharedFile(), 'utf8'));
    expect(written.entries[0]).toMatchObject({ kind: 'me' });
  });

  it("holds what is sent while FluidWallpapers answers, then sends it on FluidWallpapers' latest", async () => {
    fs.mkdirSync(sharedDir(), { recursive: true });
    fs.writeFileSync(
      sharedFile(),
      JSON.stringify({
        sessionId: SESSION,
        entries: [{ kind: 'me', id: 'me-1', text: 'Rain on the glass' }],
      }),
    );
    start();
    wallpapersTakes();

    expect(await call<IStudioChat>('studio-chat-load')).toMatchObject({
      elsewhere: 'fluidwallpapers',
    });
    const before = fs.readFileSync(sharedFile(), 'utf8');
    await ask('And thunder');

    // Nothing started, nothing written: the message waits in the queue.
    expect(started).toEqual([]);
    expect(fs.readFileSync(sharedFile(), 'utf8')).toBe(before);
    expect(sent).toContainEqual({
      channel: 'studio-chat-queue',
      payload: expect.objectContaining({ projectId: PROJECT }),
    });

    // FluidWallpapers' reply ends: it wrote the chat, and lets go.
    const written = JSON.parse(before);
    written.entries.push(
      { kind: 'me', id: 'me-from-wallpapers', text: 'Slower' },
      {
        kind: 'claude',
        id: 'reply-from-wallpapers',
        text: 'Slower now.',
        steps: [],
        state: 'done',
      },
    );
    fs.writeFileSync(sharedFile(), JSON.stringify(written));
    fs.rmSync(path.join(sharedDir(), CHAT_LOCK_FILE));
    await until(() => started.length === 1);

    expect(started[0].command.args.join(' ')).toContain(`--resume ${SESSION}`);
    expect(sent).toContainEqual({
      channel: 'studio-chat-shared',
      payload: { projectId: PROJECT },
    });
    const shown = await call<IStudioChat>('studio-chat-load');
    const ids = shown.entries.map(({ id }) => id);
    expect(ids.slice(0, 3)).toEqual([
      'me-1',
      'me-from-wallpapers',
      'reply-from-wallpapers',
    ]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(shown.elsewhere).toBeUndefined();
    expect(readChatLock(sharedDir())?.app).toBe('fluideq');
  });

  /** A conversation two apps have been writing, with one message in it. */
  const writeShared = (entries: unknown[]) => {
    fs.mkdirSync(sharedDir(), { recursive: true });
    fs.writeFileSync(
      sharedFile(),
      JSON.stringify({ sessionId: SESSION, entries }),
    );
  };
  const rain = { kind: 'me', id: 'me-1', text: 'Rain on the glass' };

  it.each([
    ['as the chat is first opened', false],
    ['after another app wrote what was read before', true],
  ])(
    'never writes over a chat it cannot read, %s: what is sent waits',
    async (_when, readBefore) => {
      writeShared([rain]);
      start();
      if (readBefore) {
        await call('studio-chat-load');
        writeShared([rain, { kind: 'me', id: 'me-2', text: 'Slower' }]);
      }
      const before = fs.readFileSync(sharedFile(), 'utf8');
      const release = holdFile(sharedFile());

      await call('studio-chat-load');
      await ask('And thunder');
      release();

      // Nothing answered on a chat it could not read, nothing written over.
      expect(fs.readFileSync(sharedFile(), 'utf8')).toBe(before);
      expect(started).toEqual([]);

      // Read at the next look: the window is told to load it again, and what
      // waited goes on the conversation it was written for.
      sent = [];
      await call('studio-chat-load');
      // Told as it is read, before any watcher of the folder can have spoken.
      expect(sent).toContainEqual({
        channel: 'studio-chat-shared',
        payload: { projectId: PROJECT },
      });
      await until(() => started.length === 1);
      expect(started[0].command.args.join(' ')).toContain(
        `--resume ${SESSION}`,
      );
      const shown = await call<IStudioChat>('studio-chat-load');
      expect(
        shown.entries.flatMap((entry) =>
          entry.kind === 'me' ? [entry.text] : [],
        ),
      ).toEqual([
        'Rain on the glass',
        ...(readBefore ? ['Slower'] : []),
        'And thunder',
      ]);
    },
  );

  it('puts no chat aside that it cannot read, and keeps what waits for it', async () => {
    writeShared([rain]);
    const before = fs.readFileSync(sharedFile(), 'utf8');
    start();
    const release = holdFile(sharedFile());
    await ask('And thunder');

    await expect(call('studio-chat-past')).resolves.toEqual([]);
    await call('studio-chat-new');
    release();

    expect(fs.readFileSync(sharedFile(), 'utf8')).toBe(before);
    expect(fs.existsSync(path.join(sharedDir(), 'past'))).toBe(false);
    await call('studio-chat-load');
    await until(() => started.length === 1);
  });

  it('keeps a project no list names a folder for in its own chat folder', async () => {
    start();
    chat?.dispose();
    chat = createStudioChat({
      userDataDir: userData,
      sharedRoot: shared,
      folderOf: () => undefined,
      getMainWindow: () => window as never,
      agentProject: () => ({ ok: true, id: PROJECT, folder }),
      door: { look: jest.fn(), hear: jest.fn() } as never,
      version: '9.9.9',
      launcher,
      logger: { info: jest.fn(), warn: jest.fn() },
    });

    await ask('Make it rain');

    expect(
      fs.existsSync(path.join(userData, 'studio-chat', PROJECT, 'chat.json')),
    ).toBe(true);
    expect(fs.existsSync(shared)).toBe(false);
  });
});
