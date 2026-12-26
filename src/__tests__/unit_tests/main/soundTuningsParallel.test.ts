/**
 * @jest-environment node
 */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Tunings of different records at once (Ivan, 2026-12-16: "it needs to show
 * and work parallel for different albums"): each record's tuning measures
 * songs with a player of its own, side by side, while what needs the output
 * waits its turn - a second listen_live waits for the first and goes on by
 * itself when it is done, and the member's Cancel ends a wait.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import type { WebContents } from 'electron';
import type { IMcpToolResult } from '../../../main/studioAgent/mcpProtocol';
import { createSoundChat } from '../../../main/soundChat/soundChat';
import { soundChatKeyOf } from '../../../common/soundChat/soundChatKeys';

/** Each measuring player made, and every render it was asked for. */
const mockRenders: { player: number; finish: () => void }[] = [];
let mockPlayers = 0;
jest.mock('../../../main/soundChat/soundRender', () => ({
  SOUND_MEASURE_MOST_SECONDS: 480,
  createSoundRender: () => {
    mockPlayers += 1;
    const player = mockPlayers;
    return {
      // A render finishes when the test says so: two in flight at once is
      // two tunings measuring side by side.
      render: () =>
        new Promise((resolve) => {
          mockRenders.push({
            player,
            finish: () =>
              resolve({
                ok: true,
                figures: {
                  seconds: 10,
                  spectrumDb: [],
                  truePeakDbtp: -1,
                  integratedLufs: -14,
                  crestDb: 10,
                },
              }),
          });
        }),
      stop: async () => undefined,
    };
  },
}));

interface ISent {
  channel: string;
  payload: Record<string, unknown>;
}

/** The window: what main sends it, each awaited as it is sent. */
const fakePage = () => {
  const sent: ISent[] = [];
  const waiters: { channel: string; resolve: (sent: ISent) => void }[] = [];
  const page = {
    send: (channel: string, payload: Record<string, unknown>) => {
      const one = { channel, payload };
      sent.push(one);
      const at = waiters.findIndex((waiter) => waiter.channel === channel);
      if (at >= 0) {
        const [waiter] = waiters.splice(at, 1);
        waiter.resolve(one);
      }
    },
    on: () => page,
    once: () => page,
    removeListener: () => page,
  };
  return {
    page: page as unknown as WebContents,
    sent,
    /** The next message on `channel`, as it is sent. */
    next: (channel: string) =>
      new Promise<ISent>((resolve) => {
        waiters.push({ channel, resolve });
      }),
  };
};

const track = (id: string) => ({
  kind: 'audio',
  isPlayable: true,
  id,
  path: `C:/music/${id}.flac`,
  title: `Song ${id}`,
  album: `Album ${id}`,
  durationMs: 60_000,
});

const textOf = (result: IMcpToolResult) => {
  const [first] = result.content;
  return first && 'text' in first ? String(first.text) : '';
};

const albumA = soundChatKeyOf({ kind: 'album', id: 'x41' });
const albumB = soundChatKeyOf({ kind: 'album', id: 'x42' });

describe('tunings of different records', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-tunings-'));
  const handlers = new Map<string, (arg: unknown) => unknown>();
  const window = fakePage();
  const quiet = new AbortController();
  const sound = createSoundChat({
    userDataDir: dir,
    pageOf: () => window.page,
    handle: (channel, _refused, listener) => {
      handlers.set(channel, listener);
    },
    signalOf: () => quiet.signal,
    library: () => ({
      answer: (request) =>
        request.type === 'tracks' ? request.ids.map(track) : undefined,
    }),
    version: '0.0.0',
  });

  const toolOf = (key: string, name: string) => {
    const tool = sound.tuningOf(key)?.tools.find((one) => one.name === name);
    if (!tool) {
      throw new Error(`no ${name} in ${key}`);
    }
    return tool;
  };

  /** The window answers an ask of a tuning. */
  const answer = (ask: ISent, value: unknown) =>
    handlers.get('sound-chat-answer')?.({
      id: ask.payload.id,
      answer: { ok: true, value },
    });

  afterAll(async () => {
    await sound.dispose();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('keeps each in a folder of its own, the general one where it was', () => {
    expect(sound.folderOf(albumA)).not.toBe(sound.folderOf(albumB));
    expect(path.basename(sound.folderOf(soundChatKeyOf()))).toBe('profile');
    expect(sound.tuningOf('scene-project')).toBeUndefined();
  });

  it('measures two records side by side, each with its own player', async () => {
    const before = mockRenders.length;
    const one = toolOf(albumA, 'measure_track').call({ track: 'a1' });
    const two = toolOf(albumB, 'measure_track').call({ track: 'b1' });
    // Let both calls reach their players.
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    const running = mockRenders.slice(before);
    // Both are measuring at once, on two players: neither waited.
    expect(running).toHaveLength(2);
    expect(running[0]?.player).not.toBe(running[1]?.player);
    running.forEach((render) => render.finish());
    expect(textOf(await one)).toContain('Song a1');
    expect(textOf(await two)).toContain('Song b1');
  });

  it('makes a second listen wait for the first, then goes on by itself', async () => {
    const firstAsk = window.next('sound-chat-ask');
    const first = toolOf(albumA, 'listen_live').call({ seconds: 10 });
    const asked = await firstAsk;
    expect(asked.payload).toMatchObject({ what: 'live', chat: albumA });

    const told = window.next('sound-output-lock');
    const asksBefore = window.sent.filter(
      ({ channel }) => channel === 'sound-chat-ask',
    ).length;
    const secondAsk = window.next('sound-chat-ask');
    const second = toolOf(albumB, 'listen_live').call({ seconds: 10 });
    // The window is told B waits for A, and B asks the window nothing yet.
    expect((await told).payload).toMatchObject({
      holder: { key: albumA, why: 'listening' },
      waiting: [{ key: albumB }],
    });
    expect(
      window.sent.filter(({ channel }) => channel === 'sound-chat-ask'),
    ).toHaveLength(asksBefore);

    answer(asked, { heard: 'A' });
    expect(textOf(await first)).toContain('"heard":"A"');
    // A is done: B listens now, on its own.
    const askedB = await secondAsk;
    expect(askedB.payload).toMatchObject({ what: 'live', chat: albumB });
    answer(askedB, { heard: 'B' });
    const heardB = textOf(await second);
    expect(heardB).toContain('"heard":"B"');
    // Its AI is told it waited, and for what.
    expect(heardB).toContain('waited for the output');
  });

  it("ends a tuning's wait when its Cancel is pressed", async () => {
    const firstAsk = window.next('sound-chat-ask');
    const first = toolOf(albumA, 'listen_live').call({ seconds: 10 });
    const asked = await firstAsk;

    const told = window.next('sound-output-lock');
    const waiting = toolOf(albumB, 'listen_live').call({ seconds: 10 });
    await told;
    handlers.get('sound-chat-cancel')?.(albumB);
    const cancelled = await waiting;
    expect(cancelled.isError).toBe(true);
    expect(textOf(cancelled)).toContain('cancelled');

    // A was not touched: it still listens, and finishes.
    answer(asked, { heard: 'A again' });
    expect(textOf(await first)).toContain('A again');
  });
});

describe('a draft on the output across a restart', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-holder-'));
  const quiet = new AbortController();
  const open = (handlers: Map<string, (arg: unknown) => unknown>) =>
    createSoundChat({
      userDataDir: dir,
      pageOf: () => undefined,
      handle: (channel, _refused, listener) => {
        handlers.set(channel, listener);
      },
      signalOf: () => quiet.signal,
      library: () => undefined,
      version: '0.0.0',
    });
  const holderOf = (handlers: Map<string, (arg: unknown) => unknown>) =>
    (
      handlers.get('sound-output-lock-read')?.(undefined) as {
        holder?: { key: string; why: string };
      }
    ).holder;
  /** FluidEQ closed with A's draft on the output, as main notes it. */
  const closedWithDraftOf = async (key: string, hasDraft: boolean) => {
    const before = open(new Map());
    before.tuningOf(key)?.kept.write(
      hasDraft
        ? ({
            kind: 'draft',
            profile: { name: 'A', settings: {} },
            before: { settings: {} },
          } as never)
        : undefined,
    );
    await before.dispose();
    fs.writeFileSync(
      path.join(dir, 'sound-chat', 'output.json'),
      JSON.stringify({ key }),
    );
  };

  afterAll(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('holds the output again for the tuning whose draft was on', async () => {
    await closedWithDraftOf(albumA, true);
    const handlers = new Map<string, (arg: unknown) => unknown>();
    const sound = open(handlers);
    expect(holderOf(handlers)).toMatchObject({ key: albumA, why: 'draft' });
    // A new chat in A's tab: the draft still plays, and is still A's.
    sound.tuningOf(albumA)?.forget();
    expect(holderOf(handlers)).toMatchObject({ key: albumA, why: 'draft' });
    // The member keeps it: the output is free, now and at the next start.
    handlers.get('sound-chat-playing')?.(null);
    expect(holderOf(handlers)).toBeUndefined();
    await sound.dispose();
    const next = new Map<string, (arg: unknown) => unknown>();
    const later = open(next);
    expect(holderOf(next)).toBeUndefined();
    await later.dispose();
  });

  it('holds nothing for a tuning whose draft is gone (control)', async () => {
    await closedWithDraftOf(albumB, false);
    const handlers = new Map<string, (arg: unknown) => unknown>();
    const sound = open(handlers);
    expect(holderOf(handlers)).toBeUndefined();
    await sound.dispose();
  });
});
