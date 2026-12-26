/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A chat's Claude Code kept only while it is used (Ivan, 2026-12-20:
 * "release claude agent when not being used ... make sure nothing is
 * working"; `chatRest.ts`). The whole chat, with Claude Code faked: its pane
 * as the window reports it (`studio-chat-panes`), a reply as Claude Code
 * writes it. Every release stands beside the control that keeps it: the
 * pane up, or a reply still being written.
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
jest.mock('../../../main/studioChat/chatUsageRead', () => ({
  __esModule: true,
  default: () => ({ read: () => false, dispose: () => undefined }),
}));
// A tuning reached as a chat with its own key and folder; its brief, door
// and tools are not this test's (`soundChatFolderAndFacts.test.ts`).
jest.mock('../../../main/soundChat/soundChat', () => ({
  createSoundChat: ({ userDataDir }: { userDataDir: string }) => ({
    folderOf: () => userDataDir,
    tuningOf: () => undefined,
    dispose: async () => undefined,
  }),
}));
jest.mock('../../../main/studioChat/chatPictures', () => {
  const { createChatAsks } = jest.requireActual(
    '../../../main/studioChat/chatAsks',
  );
  return {
    createChatPictures: ({ root }: { root: string }) => ({
      asks: createChatAsks({ root, show: () => undefined }),
      noteServers: () => undefined,
      serversChanged: () => 0,
      forget: () => undefined,
      end: () => undefined,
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
import { SOUND_CHAT_KEY } from '../../../common/soundChat/soundChat';
import { soundChatKeyOf } from '../../../common/soundChat/soundChatKeys';
import type { TStudioChatEntry } from '../../../common/studioChat';
import type {
  IChatCommand,
  IChatLauncher,
  IChatProcessEvents,
} from '../../../main/studioChat/chatProcess';
import { createStudioChat } from '../../../main/studioChat/studioChat';
/* eslint-enable import/first */

const PROJECT = 'night-drive';
const SESSION = '0b8f8f0e-5d1c-4d0b-9a55-3c3f2f1c8e11';

const say = (message: Record<string, unknown>) => JSON.stringify(message);
const initLine = say({ type: 'system', subtype: 'init', session_id: SESSION });
const doneLine = say({ type: 'result', subtype: 'success', is_error: false });

let base: string;
let front = PROJECT;
/** Whether an idle one is let go of rather than ended (`chatProcess.ts`). */
let canLeave = false;
let started: {
  command: IChatCommand;
  events: IChatProcessEvents;
  end: jest.Mock;
  leave: jest.Mock;
  /** What it was written, line by line. */
  written: string[];
}[];
let rest: jest.Mock;
/** Every entry the window was shown, in order. */
let shown: TStudioChatEntry[];
let chat: ReturnType<typeof createStudioChat> | undefined;

const page = {
  isDestroyed: () => false,
  send: (channel: string, payload: { entry: TStudioChatEntry }) => {
    if (channel === 'studio-chat-entry') {
      shown.push(payload.entry);
    }
  },
};
const window = { isDestroyed: () => false, webContents: page };

const call = async (channel: string, arg?: unknown): Promise<unknown> => {
  const handler = mockHandlers.get(channel);
  if (!handler) {
    throw new Error(`nothing handles ${channel}`);
  }
  return handler({ sender: page }, arg);
};

/** What the chat does on a reply's end, after the turn it ended on. */
const turnOver = () =>
  new Promise((resolve) => {
    setImmediate(resolve);
  });

const start = () => {
  rest = jest.fn();
  const launcher: IChatLauncher = {
    start: (_id, command, events) => {
      const end = jest.fn();
      const leave = jest.fn();
      const written: string[] = [];
      started.push({ command, events, end, leave, written });
      return {
        write: (line) => written.push(line),
        end,
        ...(canLeave ? { leave } : {}),
        position: () => 0,
      };
    },
    restarting: () => false,
    takeUp: async () => undefined,
    close: () => undefined,
    rest,
  };
  chat = createStudioChat({
    userDataDir: path.join(base, 'userData'),
    getMainWindow: () => window as never,
    agentProject: () => ({ ok: true, id: front, folder: base }),
    door: { look: jest.fn(), hear: jest.fn() } as never,
    version: '9.9.9',
    launcher,
    logger: { info: jest.fn(), warn: jest.fn() },
  });
};

/** The member's message, and Claude Code starting on it. */
const ask = async (text: string) => {
  await call('studio-chat-send', {
    text,
    brief: 'brief',
    model: 'default',
    effort: 'default',
  });
  const now = started[started.length - 1];
  if (!now) {
    throw new Error('no Claude Code was started');
  }
  now.events.line(initLine);
  return now;
};

/** Claude Code finishes its reply. */
const answer = async (one: { events: IChatProcessEvents }) => {
  one.events.line(doneLine);
  await turnOver();
};

const panes = (keys: readonly string[]) => call('studio-chat-panes', keys);

/**
 * The pane comes up before anything runs: with nothing running, that report
 * lets what would hold the chats rest already, which changes nothing.
 */
const paneUp = async (key: string) => {
  await panes([key]);
  rest.mockClear();
};

beforeEach(() => {
  base = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-chat-rest-'));
  front = PROJECT;
  started = [];
  shown = [];
  mockHandlers.clear();
  start();
});

afterEach(() => {
  chat?.dispose();
  chat = undefined;
  fs.rmSync(base, { recursive: true, force: true });
});

describe("a chat's Claude Code, kept only while it is used", () => {
  it('is kept between replies while its pane is up, and goes the moment the pane does', async () => {
    await paneUp(PROJECT);
    const one = await ask('Rain on the glass');
    await answer(one);

    // Control: the pane up, the reply over: kept for the next message.
    expect(one.end).not.toHaveBeenCalled();
    expect(rest).not.toHaveBeenCalled();

    await panes([]);
    expect(one.end).toHaveBeenCalledTimes(1);
    // Nothing else runs: what held it may go too.
    expect(rest).toHaveBeenCalledTimes(1);
  });

  it('is never cut while it answers: with the pane gone, it goes at its reply end', async () => {
    await paneUp(PROJECT);
    const one = await ask('Rain on the glass');
    await panes([]);

    // Writing its reply: kept, however long that takes.
    expect(one.end).not.toHaveBeenCalled();

    await answer(one);
    expect(one.end).toHaveBeenCalledTimes(1);
    expect(rest).toHaveBeenCalledTimes(1);
  });

  it('is kept when the pane comes back before the reply ends', async () => {
    await paneUp(PROJECT);
    const one = await ask('Rain on the glass');
    await panes([]);
    await panes([PROJECT]);
    await answer(one);

    expect(one.end).not.toHaveBeenCalled();
  });

  it('comes back on the next message, on the same conversation', async () => {
    await paneUp(PROJECT);
    const one = await ask('Rain on the glass');
    await answer(one);
    await panes([]);
    expect(one.end).toHaveBeenCalledTimes(1);

    await panes([PROJECT]);
    const two = await ask('And thunder');

    expect(started).toHaveLength(2);
    const args = two.command.args.join(' ');
    expect(args).toContain(`--resume ${SESSION}`);
  });

  it("lets another project's chat go when the pane moves to a new one, keeping the one shown", async () => {
    await paneUp(PROJECT);
    const one = await ask('Rain on the glass');
    await answer(one);

    front = 'city-lights';
    await panes(['city-lights']);
    const two = await ask('Neon signs');
    await answer(two);

    expect(one.end).toHaveBeenCalledTimes(1);
    expect(two.end).not.toHaveBeenCalled();
    // One runs: what holds the chats stays from then on.
    rest.mockClear();
    await panes(['city-lights']);
    expect(rest).not.toHaveBeenCalled();
  });

  it("keeps an album's tuning while Tune with AI's pane is up on any tab, and lets it go when only the Studio's is", async () => {
    // The pane counts itself once, as Tune with AI; the tab in front is
    // an album's.
    await call(
      'sound-chat-front',
      soundChatKeyOf({ kind: 'album', id: '676c6f72' }),
    );
    await paneUp(SOUND_CHAT_KEY);
    const one = await ask('Like Daft Punk');
    await answer(one);

    // Control: the sound pane up.
    expect(one.end).not.toHaveBeenCalled();

    // The Studio's pane is no tuning's.
    await panes([PROJECT]);
    expect(one.end).toHaveBeenCalledTimes(1);
  });
});

describe('one that leaves by itself', () => {
  beforeEach(() => {
    canLeave = true;
  });
  afterEach(() => {
    canLeave = false;
  });

  it('is asked to go, not ended, so its last answer is written down', async () => {
    await paneUp(PROJECT);
    const one = await ask('Rain on the glass');
    await answer(one);
    await panes([]);
    expect(one.leave).toHaveBeenCalledTimes(1);
    expect(one.end).not.toHaveBeenCalled();
  });

  it('puts back nothing the next one holds when it is slow to go', async () => {
    await paneUp(PROJECT);
    const one = await ask('Rain on the glass');
    await answer(one);
    await panes([]);
    await panes([PROJECT]);
    const two = await ask('And thunder');
    // Written while it answers, and handed over at its next step.
    await call('studio-chat-send', {
      text: 'Louder',
      brief: 'brief',
      model: 'default',
      effort: 'default',
    });
    two.events.line(
      say({
        type: 'assistant',
        message: {
          content: [{ type: 'tool_use', id: 't-1', name: 'Read', input: {} }],
        },
      }),
    );
    const times = () => two.written.join('').split('Louder').length - 1;
    expect(times()).toBe(1);

    one.events.closed();
    two.events.line(
      say({
        type: 'assistant',
        message: {
          content: [{ type: 'tool_use', id: 't-2', name: 'Read', input: {} }],
        },
      }),
    );
    expect(times()).toBe(1);
  });
});

/**
 * A chat left for over a month, or whose project was renamed: Claude Code
 * says it has no such conversation, and says it of every message after. The
 * line is its own, read on 2.1.336 (2026-12-22), its usage left out.
 */
describe('a conversation Claude Code no longer has', () => {
  const goneLine = say({
    type: 'result',
    subtype: 'error_during_execution',
    is_error: true,
    num_turns: 0,
    session_id: SESSION,
    errors: [`No conversation found with session ID: ${SESSION}`],
    startup_failure_reason: 'resume_target_not_found',
  });
  const replies = () =>
    shown.filter((entry) => entry.kind === 'claude').slice(-1);

  it('gives way to a new one, which answers the same message and says so', async () => {
    await paneUp(PROJECT);
    await answer(await ask('Rain on the glass'));
    await panes([]);
    await panes([PROJECT]);
    await call('studio-chat-send', {
      text: 'And thunder',
      brief: 'brief',
      model: 'default',
      effort: 'default',
    });
    const [, two] = started;
    expect(two.command.args).toContain('--resume');

    two.events.line(goneLine);
    expect(two.end).toHaveBeenCalled();
    two.events.closed();
    await turnOver();

    expect(started).toHaveLength(3);
    const [, , three] = started;
    expect(three.command.args).not.toContain('--resume');
    expect(three.written.join('')).toContain('And thunder');
    expect(replies()).toMatchObject([
      { state: 'working', restarted: 'new-conversation' },
    ]);
    // The new one is a conversation like any other from here.
    three.events.line(initLine);
    await answer(three);
    expect(replies()).toMatchObject([{ state: 'done' }]);
    expect(shown.some((entry) => 'failure' in entry)).toBe(false);
  });

  it('says so at the next message when nothing was asked of it in words', async () => {
    await paneUp(PROJECT);
    await answer(await ask('Rain on the glass'));
    await panes([]);
    await panes([PROJECT]);
    await call('studio-chat-compact', {
      brief: 'brief',
      model: 'default',
      effort: 'default',
    });
    const [, two] = started;
    two.events.line(goneLine);
    two.events.closed();
    await turnOver();
    // Nothing to make smaller, and no "Stopped" nobody pressed.
    expect(started).toHaveLength(2);
    expect(replies()).toMatchObject([
      { state: 'done', restarted: 'new-conversation' },
    ]);
  });

  it('is not answered for the member when they pressed Stop on it', async () => {
    await paneUp(PROJECT);
    await answer(await ask('Rain on the glass'));
    await panes([]);
    await panes([PROJECT]);
    await call('studio-chat-send', {
      text: 'And thunder',
      brief: 'brief',
      model: 'default',
      effort: 'default',
    });
    const [, two] = started;
    await call('studio-chat-stop');
    two.events.line(goneLine);
    two.events.closed();
    await turnOver();
    expect(started).toHaveLength(2);

    // What it had been is gone all the same, and the next answer says it.
    const three = await ask('Thunder, then');
    expect(three.command.args).not.toContain('--resume');
    expect(replies()).toMatchObject([
      { state: 'working', restarted: 'new-conversation' },
    ]);
  });
});
