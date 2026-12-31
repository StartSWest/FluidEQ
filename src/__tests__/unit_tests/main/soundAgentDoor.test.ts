/*
Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later

@jest-environment node
*/

/**
 * The door that opens Tune with AI's tools to an assistant of the member's
 * own: shut until switched on, on this computer and behind the member's
 * key, and holding the tools it was given with the chat's brief.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createSoundAgentDoor } from 'main/soundChat/soundAgentDoor';
import type { IStudioAgentDoor } from 'common/studioAgent';
import type { TSoundAgentChange } from 'common/soundChat/soundAgentActivity';
import { createSoundSongNotes } from 'main/soundChat/soundSongNotes';
import { hexPinId } from 'common/soundChat/soundPins';
import { createSoundAgentLog } from 'main/soundChat/soundAgentLog';
import { createAgentRegistry } from 'main/soundChat/agentProviders/agentRegistry';
import type { IAgentProvider } from 'main/soundChat/agentProviders/agentProvider';

type TListener = (arg: unknown) => unknown;

/** A song of another player, as FluidEQ knows it. */
const SONG_ID = hexPinId('karaoke:a song-1-2\u001fA Song\u001f');

const open = async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'feq-sound-door-'));
  const handlers = new Map<string, TListener>();
  const changes: TSoundAgentChange[] = [];
  // One AI assistant on the computer, which says what FluidEQ asked of it.
  const asked: string[] = [];
  const called: Record<string, unknown>[] = [];
  const assistant: IAgentProvider = {
    id: 'codex',
    installed: () => true,
    put: async ({ url, key }) => {
      asked.push(`put ${url} ${key}`);
      return { ok: true };
    },
    take: async () => {
      asked.push('take');
      return { ok: true };
    },
  };
  const door = createSoundAgentDoor({
    userDataDir: dir,
    version: '0.0.0',
    notes: createSoundSongNotes(dir),
    log: createSoundAgentLog((change) => changes.push(change)),
    about: () => ({}),
    registry: createAgentRegistry({
      providers: [assistant],
      send: () => undefined,
    }),
    tools: [
      {
        name: 'read_sound',
        title: 'Read the sound playing',
        description: 'What is playing.',
        inputSchema: { type: 'object', properties: {} },
        call: async () => ({ content: [{ type: 'text', text: '{"ok":1}' }] }),
      },
      {
        name: 'measure_track',
        title: 'Measure a song',
        description: 'Measures a song.',
        inputSchema: { type: 'object', properties: {} },
        call: async (args) => {
          called.push(args);
          return { content: [{ type: 'text', text: `{"id":"${SONG_ID}"}` }] };
        },
      },
    ],
    handle: (channel, _refused, listener) => {
      handlers.set(channel, listener as TListener);
    },
  });
  const call = (channel: string, arg?: unknown) =>
    handlers.get(channel)?.(arg) as Promise<IStudioAgentDoor>;
  return { dir, door, call, changes, asked, called };
};

const rpc = (url: string, key: string, body: unknown) =>
  fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      Authorization: `Bearer ${key}`,
      // Every case opens the door on the same port: a socket kept from the
      // case before is one its door has since closed.
      Connection: 'close',
    },
    body: JSON.stringify(body),
  });

const hello = {
  jsonrpc: '2.0',
  id: 1,
  method: 'initialize',
  params: {
    protocolVersion: '2025-03-26',
    capabilities: {},
    clientInfo: { name: 'test', version: '0' },
  },
};

describe("the sound door for the member's own AI", () => {
  it('is shut until switched on, and gives no address while shut', async () => {
    const { door, call } = await open();
    expect(await call('sound-agent-door')).toEqual({ open: false });
    await door.dispose();
  });

  it('answers whoever holds the key, with the tools and the brief', async () => {
    const { door, call } = await open();
    const state = await call('sound-agent-door-set', true);
    expect(state.open).toBe(true);
    const url = state.url ?? '';
    const key = state.key ?? '';
    expect(url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/mcp$/);

    const greeted = await rpc(url, key, hello);
    expect(greeted.status).toBe(200);
    const about = (await greeted.json()) as {
      result: { serverInfo: { name: string }; instructions: string };
    };
    expect(about.result.serverInfo.name).toBe('fluideq-sound');
    expect(about.result.instructions).toContain('try_draft');

    const listed = await rpc(url, key, {
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/list',
    });
    const tools = (await listed.json()) as {
      result: { tools: { name: string }[] };
    };
    expect(tools.result.tools.map((tool) => tool.name)).toEqual([
      'read_sound',
      'measure_track',
    ]);

    // The control: the same request with another key gets nothing.
    const refused = await rpc(url, `${key.slice(0, -1)}_`, hello);
    expect(refused.status).toBe(401);
    await door.dispose();
  });

  it('locks the old key out the moment a new one is made', async () => {
    const { door, call } = await open();
    const before = await call('sound-agent-door-set', true);
    const after = await call('sound-agent-new-key');
    expect(after.key).not.toBe(before.key);
    // The new key first: a refusal closes its connection, and the next
    // request must not be sent down it.
    expect((await rpc(after.url ?? '', after.key ?? '', hello)).status).toBe(
      200,
    );
    expect((await rpc(after.url ?? '', before.key ?? '', hello)).status).toBe(
      401,
    );
    await door.dispose();
  });

  it('is gone once switched off', async () => {
    const { door, call } = await open();
    const state = await call('sound-agent-door-set', true);
    expect(await call('sound-agent-door-set', false)).toEqual({ open: false });
    await expect(
      rpc(state.url ?? '', state.key ?? '', hello),
    ).rejects.toThrow();
    await door.dispose();
  });

  it('writes down who said hello and each call, for the window to read whole', async () => {
    const { door, call, changes } = await open();
    const { url = '', key = '' } = await call('sound-agent-door-set', true);
    await rpc(url, key, hello);
    await rpc(url, key, {
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: { name: 'read_sound', arguments: {} },
    });
    const activity = (await call('sound-agent-activity')) as unknown as {
      client?: { name: string };
      steps: { tool: string; state: string; answer?: string }[];
    };
    expect(activity.client?.name).toBe('test');
    expect(activity.steps).toEqual([
      expect.objectContaining({
        tool: 'read_sound',
        state: 'done',
        answer: '{"ok":1}',
      }),
    ]);
    expect(changes.map((change) => change.kind)).toEqual([
      'door',
      'step',
      'step',
    ]);
    await door.dispose();
  });

  it('names a song of another player by a note, and the window by its id', async () => {
    const { door, call, called } = await open();
    const { url = '', key = '' } = await call('sound-agent-door-set', true);
    const measure = async (track: string) =>
      (
        await rpc(url, key, {
          jsonrpc: '2.0',
          id: 2,
          method: 'tools/call',
          params: { name: 'measure_track', arguments: { track } },
        })
      ).text();
    const said = await measure('any');
    const note = /song-[0-9a-f]{24}/.exec(said)?.[0] ?? 'none';
    expect(said).not.toContain(SONG_ID);
    expect(await measure(note)).toContain(note);
    expect(called[1]).toEqual({ track: SONG_ID });
    const activity = (await call('sound-agent-activity')) as unknown as {
      steps: { answer?: string }[];
    };
    expect(activity.steps[0].answer).toContain(SONG_ID);
    await door.dispose();
  });

  it('tells of a knock with an old key once, however often it knocks', async () => {
    const { door, call, changes } = await open();
    const before = await call('sound-agent-door-set', true);
    const after = await call('sound-agent-new-key');
    await rpc(after.url ?? '', before.key ?? '', hello);
    await rpc(after.url ?? '', before.key ?? '', hello);
    const knocks = changes.filter(
      (change) => change.kind === 'door' && change.oldKeyAt !== undefined,
    );
    expect(knocks).toHaveLength(1);
    await door.dispose();
  });

  it('adds itself to the assistants when switched on, and stays when FluidEQ quits', async () => {
    const { door, call, asked } = await open();
    const on = await call('sound-agent-door-set', true);
    // Quitting waits for the assistants it was bringing up to date.
    await door.dispose();
    expect(asked).toEqual([`put ${on.url} ${on.key}`]);
  });

  it('brings the assistants to a new key', async () => {
    const { door, call, asked } = await open();
    await call('sound-agent-door-set', true);
    const renewed = await call('sound-agent-new-key');
    await door.dispose();
    expect(asked[asked.length - 1]).toBe(`put ${renewed.url} ${renewed.key}`);
    expect(asked).not.toContain('take');
  });

  it('leaves the assistants when the member switches it off, and only then', async () => {
    const { door, call, asked } = await open();
    await call('sound-agent-door-set', true);
    await call('sound-agent-door-set', false);
    await door.dispose();
    expect(asked[asked.length - 1]).toBe('take');
    // The control: a door that was never opened asks nothing of anybody.
    const shut = await open();
    await shut.door.dispose();
    expect(shut.asked).toEqual([]);
  });
});
