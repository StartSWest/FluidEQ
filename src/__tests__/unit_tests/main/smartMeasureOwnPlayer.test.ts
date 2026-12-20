/**
 * @jest-environment node
 */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { createSoundChat } from '../../../main/soundChat/soundChat';
import { SOUND_CHAT_KEY } from '../../../common/soundChat/soundChat';

// Each measuring player made, in the order it was made, counting its stops.
const mockPlayers: { stops: number }[] = [];
jest.mock('../../../main/soundChat/soundRender', () => ({
  SOUND_MEASURE_MOST_SECONDS: 480,
  createSoundRender: () => {
    const player = { stops: 0 };
    mockPlayers.push(player);
    return {
      render: async () => ({ ok: false, reason: 'failed' }),
      stop: async () => {
        player.stops += 1;
      },
    };
  },
}));

describe("Smart EQ's measuring player is its own", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-smart-'));
  const handlers = new Map<string, (arg: unknown) => unknown>();
  const quiet = new AbortController();
  const sound = createSoundChat({
    userDataDir: dir,
    pageOf: () => undefined,
    handle: (channel, _refused, listener) => {
      handlers.set(channel, listener);
    },
    signalOf: () => quiet.signal,
    library: () => undefined,
    version: '0.0.0',
  });

  afterAll(async () => {
    await sound.dispose();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  // Smart EQ's player, then the member's own AI's, are made with the sound
  // chat; a tuning's when its key is first used.
  const general = sound.tuningOf(SOUND_CHAT_KEY);

  it('is not the one the chat measures with', () => {
    expect(general).toBeDefined();
    expect(mockPlayers).toHaveLength(3);
  });

  it('a Smart EQ run ending leaves the chat its player', () => {
    const [smart, , chat] = mockPlayers;
    handlers.get('smart-eq-end')?.(undefined);
    expect(smart.stops).toBe(1);
    // A reply may be measuring with this one right now.
    expect(chat.stops).toBe(0);
  });

  it('a reply ending leaves Smart EQ its player', () => {
    const [smart, , chat] = mockPlayers;
    const before = smart.stops;
    general?.replyEnded();
    expect(chat.stops).toBe(1);
    expect(smart.stops).toBe(before);
  });
});
