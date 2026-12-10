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

type TListener = (arg: unknown) => unknown;

const open = async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'feq-sound-door-'));
  const handlers = new Map<string, TListener>();
  const door = createSoundAgentDoor({
    userDataDir: dir,
    version: '0.0.0',
    tools: [
      {
        name: 'read_sound',
        title: 'Read the sound playing',
        description: 'What is playing.',
        inputSchema: { type: 'object', properties: {} },
        call: async () => ({ content: [{ type: 'text', text: '{"ok":1}' }] }),
      },
    ],
    handle: (channel, _refused, listener) => {
      handlers.set(channel, listener as TListener);
    },
  });
  const call = (channel: string, arg?: unknown) =>
    handlers.get(channel)?.(arg) as Promise<IStudioAgentDoor>;
  return { dir, door, call };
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
    expect(tools.result.tools.map((tool) => tool.name)).toEqual(['read_sound']);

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
});
