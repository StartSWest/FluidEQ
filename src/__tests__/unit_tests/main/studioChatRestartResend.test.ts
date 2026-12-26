/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * @jest-environment node
 */

/**
 * A chat cut off by a restart of main answers by itself (Ivan, 2026-12-18:
 * his Tune with AI chat held only his message and never answered). The
 * FluidEQ that follows takes up a reply still being written and says so;
 * one whose Claude Code ended in the middle of it, or was gone with the
 * helper holding it, is sent again once, on the brief it was started with;
 * and a Claude Code that cannot be started says so in the chat rather than
 * leaving the message unanswered.
 */

jest.mock('../../../main/studioChat/chatVersions', () => ({
  keepReplyVersion: jest.fn(() => undefined),
  nextReplyVersion: jest.fn(() => 1),
}));
jest.mock('../../../main/studioChat/claudeCode', () => ({
  findClaudeCode: () => 'claude',
  systemEnv: () => ({ platform: 'win32', env: {} }),
}));

/* eslint-disable import/first -- the mocks above must be installed first */
import fs from 'fs';
import os from 'os';
import path from 'path';
import type { TStudioChatEntry } from '../../../common/studioChat';
import {
  writeKeptSessions,
  type IKeptSession,
} from '../../../main/studioChat/chatAdopt';
import type { IChatSession } from '../../../main/studioChat/chatLaunch';
import { resendOf } from '../../../main/studioChat/chatMessage';
import type { TChatPictures } from '../../../main/studioChat/chatPictures';
import type {
  IChatAdoption,
  IChatLauncher,
  IChatProcess,
} from '../../../main/studioChat/chatProcess';
import createChatQueue from '../../../main/studioChat/chatQueue';
import createChatSessions from '../../../main/studioChat/chatSessions';
import type { IChatTranscript } from '../../../main/studioChat/chatTranscript';
import createChatTurns from '../../../main/studioChat/chatTurns';
/* eslint-enable import/first */

const say = (message: Record<string, unknown>) => JSON.stringify(message);
const words = (text: string) =>
  say({
    type: 'stream_event',
    event: {
      type: 'content_block_delta',
      delta: { type: 'text_delta', text },
    },
  });
const result = say({ type: 'result', subtype: 'success', result: 'done' });

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'chat-restart-'));

const fakeProcess = (): IChatProcess => ({
  write: () => undefined,
  end: () => undefined,
  position: () => 0,
});

/** What the FluidEQ before wrote down as it restarted, mid-reply. */
const keptMidReply = (over: Partial<IKeptSession> = {}): IKeptSession => ({
  projectId: 'tune',
  folder: 'C:/Sound/record',
  model: 'sonnet',
  effort: 'medium',
  seen: 0,
  reply: { id: 'r-1', from: 0 },
  stopping: false,
  sendingNow: false,
  brief: 'brief-key',
  ...over,
});

const myMessage: TStudioChatEntry = {
  kind: 'me',
  id: 'm-1',
  text: 'Tune this song.',
};

/** The chat as the FluidEQ after reads it: the reply read back as stopped. */
const cutReply = (
  over: Partial<Extract<TStudioChatEntry, { kind: 'claude' }>> = {},
): TStudioChatEntry => ({
  kind: 'claude',
  id: 'r-1',
  text: 'Measuring',
  steps: [],
  state: 'stopped',
  ...over,
});

const setUp = (
  root: string,
  {
    kept = [],
    held = [],
    entries = [myMessage, cutReply()],
    ownDirOf = (projectId: string) =>
      path.join(root, encodeURIComponent(projectId)),
  }: {
    kept?: IKeptSession[];
    held?: ((adopt: (adoption: IChatAdoption) => void) => void)[];
    entries?: TStudioChatEntry[];
    ownDirOf?: (projectId: string) => string;
  } = {},
) => {
  if (kept.length > 0) {
    writeKeptSessions(path.join(root, 'relay-sessions.json'), kept);
  }
  // The brief the Claude Code that was cut off was started with.
  fs.mkdirSync(ownDirOf('tune'), { recursive: true });
  fs.writeFileSync(path.join(ownDirOf('tune'), 'brief.txt'), 'the brief');
  const transcripts = new Map<string, IChatTranscript>([
    ['tune', { entries: [...entries] }],
  ]);
  const transcriptOf = (projectId: string) => {
    const known = transcripts.get(projectId) ?? { entries: [] };
    transcripts.set(projectId, known);
    return known;
  };
  const upsert = (projectId: string, entry: TStudioChatEntry) => {
    const transcript = transcriptOf(projectId);
    const at = transcript.entries.findIndex(({ id }) => id === entry.id);
    if (at === -1) {
      transcript.entries.push(entry);
    } else {
      transcript.entries[at] = entry;
    }
  };
  const queue = createChatQueue(() => undefined);
  const turns = createChatTurns({
    queue,
    upsert,
    tell: () => undefined,
    save: () => undefined,
    saveWith: () => undefined,
    versionsOf: () => 'versions',
    entriesOf: () => [],
    dropAsks: () => undefined,
  });
  const launcher: IChatLauncher = {
    start: () => fakeProcess(),
    restarting: () => false,
    takeUp: async (adopt) => {
      await Promise.resolve();
      held.forEach((hand) => hand(adopt));
    },
    close: () => undefined,
    rest: () => undefined,
  };
  const pictures = {
    asks: { tool: jest.fn(async () => true) },
    address: jest.fn(async () => ({
      url: 'http://127.0.0.1:5000/mcp',
      key: 'k',
    })),
    serversChanged: () => 0,
    noteServers: jest.fn(),
  } as unknown as TChatPictures;
  const resend = jest.fn();
  const warn = jest.fn();
  const sessions = new Map<string, IChatSession>();
  const chat = createChatSessions({
    root,
    ownDirOf,
    resend,
    sessions,
    launcher,
    transcriptOf,
    save: () => undefined,
    upsert,
    turns,
    queue,
    pictures,
    noteUsage: () => undefined,
    logger: { info: () => undefined, warn },
  });
  return { chat, sessions, resend, warn, transcriptOf };
};

/** A Claude Code held across the restart, which said `lines` meanwhile. */
const heldChild =
  (lines: string[], ended: boolean) =>
  (adopt: (adoption: IChatAdoption) => void) => {
    // Handed over a line at a time with the position at that line, as the
    // helper hands what was said while main was away (`chatProcess.ts`).
    let position = 0;
    adopt({
      child: {
        id: 'tune',
        lines: [],
        next: lines.length,
        ended,
        failed: false,
      },
      process: { ...fakeProcess(), position: () => position },
      attach: (events) => {
        lines.forEach((line, seq) => {
          position = seq + 1;
          events.line(line);
        });
        if (ended) {
          events.closed();
        }
      },
    });
  };

const replyOf = (transcript: IChatTranscript) =>
  transcript.entries.find((entry) => entry.id === 'r-1');

describe('a reply a restart of main came in the middle of', () => {
  it('is taken up where it was when its Claude Code still answers, and says so', async () => {
    const root = tmp();
    try {
      const fluid = setUp(root, {
        kept: [keptMidReply()],
        held: [heldChild([words('Measuring the song.')], false)],
      });
      await fluid.chat.ready;
      // Still being written: the chat's reply is the session's own.
      expect(fluid.sessions.get('tune')?.reply).toMatchObject({
        id: 'r-1',
        state: 'working',
        text: 'Measuring the song.',
        restarted: 'went-on',
      });
      expect(fluid.resend).not.toHaveBeenCalled();
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('goes again once, on the brief and picks it was started with, when its Claude Code ended in the middle of it', async () => {
    const root = tmp();
    try {
      const fluid = setUp(root, {
        kept: [keptMidReply()],
        held: [heldChild([words('Measuring')], true)],
      });
      await fluid.chat.ready;
      expect(fluid.resend).toHaveBeenCalledTimes(1);
      expect(fluid.resend).toHaveBeenCalledWith(
        'tune',
        'C:/Sound/record',
        'r-1',
        {
          brief: 'the brief',
          model: 'sonnet',
          effort: 'medium',
        },
        'sent-again',
        // The chat on disk has only the member's words of what it was asked.
        undefined,
      );
      // What the chat would send: the member's own words, once.
      expect(resendOf(fluid.transcriptOf('tune').entries, 'r-1')).toEqual({
        replyId: 'r-1',
        messages: [{ words: 'Tune this song.' }],
      });
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('is not sent again when its Claude Code finished it while main was away', async () => {
    const root = tmp();
    try {
      // Control for the case above: the same end, after the reply's result.
      const fluid = setUp(root, {
        kept: [keptMidReply()],
        held: [heldChild([words('Done.'), result], true)],
      });
      await fluid.chat.ready;
      expect(replyOf(fluid.transcriptOf('tune'))).toMatchObject({
        state: 'done',
        text: 'Done.',
      });
      expect(fluid.resend).not.toHaveBeenCalled();
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('goes again when nothing held its Claude Code any more, and not when Stop was pressed', async () => {
    const root = tmp();
    try {
      const gone = setUp(root, { kept: [keptMidReply()] });
      await gone.chat.ready;
      expect(gone.resend).toHaveBeenCalledWith(
        'tune',
        'C:/Sound/record',
        'r-1',
        expect.objectContaining({ brief: 'the brief' }),
        'sent-again',
        undefined,
      );

      const stopped = setUp(root, {
        kept: [keptMidReply({ stopping: true })],
      });
      await stopped.chat.ready;
      expect(stopped.resend).not.toHaveBeenCalled();

      const { reply: _between, ...betweenReplies } = keptMidReply();
      const idle = setUp(root, { kept: [betweenReplies] });
      await idle.chat.ready;
      expect(idle.resend).not.toHaveBeenCalled();
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('is sent again only once, whatever restarts follow', async () => {
    const root = tmp();
    try {
      // The reply sent again is cut off by a second restart.
      const fluid = setUp(root, {
        kept: [keptMidReply()],
        entries: [myMessage, cutReply({ restarted: 'sent-again' })],
        held: [heldChild([words('Measuring')], true)],
      });
      await fluid.chat.ready;
      const reply = replyOf(fluid.transcriptOf('tune'));
      expect(reply).toMatchObject({ state: 'failed', restarted: 'sent-again' });
      expect(
        resendOf(fluid.transcriptOf('tune').entries, 'r-1'),
      ).toBeUndefined();
      // Control: the same chat cut off for the first time goes again.
      expect(
        resendOf([myMessage, cutReply({ restarted: 'went-on' })], 'r-1'),
      ).toBeDefined();
      expect(
        resendOf([myMessage, cutReply({ state: 'done' })], 'r-1'),
      ).toBeUndefined();
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('a Claude Code that cannot be started', () => {
  it('says so in the chat, where the member waited on nothing', async () => {
    const root = tmp();
    try {
      // Its own folder's name past what a folder's name may be: the brief
      // is never written (the YouTube song's chat, 2026-12-18).
      const tooLong = path.join(root, 'x'.repeat(382));
      const fluid = setUp(root, {
        entries: [myMessage],
        ownDirOf: (projectId) =>
          projectId === 'tune' ? path.join(root, 'tune') : tooLong,
      });
      const session = await fluid.chat.sessionFor('long', 'C:/Sound/long', {
        brief: 'the brief',
        model: 'default',
        effort: 'default',
      });
      expect(session).toBeUndefined();
      expect(fluid.transcriptOf('long').entries).toEqual([
        expect.objectContaining({
          kind: 'claude',
          state: 'failed',
          failure: 'crashed',
        }),
      ]);
      expect(fluid.warn).toHaveBeenCalledWith(
        expect.stringContaining('was not started'),
      );
      // Control: the same chat, its folder fit to be made, is started.
      expect(
        await fluid.chat.sessionFor('tune', 'C:/Sound/record', {
          brief: 'the brief',
          model: 'default',
          effort: 'default',
        }),
      ).toBeDefined();
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
