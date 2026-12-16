/*
Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later

@jest-environment node
*/

/**
 * The door's record of an AI of the member's own at work: every call
 * pushed as it starts and as it ends, with the answer it gave and why it
 * failed, and the tool's own answer handed back untouched.
 */
import type { TSoundAgentChange } from 'common/soundChat/soundAgentActivity';
import type { IMcpTool } from 'main/studioAgent/mcpProtocol';
import { createSoundAgentLog } from 'main/soundChat/soundAgentLog';

const tool = (name: string, call: IMcpTool['call']): IMcpTool => ({
  name,
  title: name,
  description: name,
  inputSchema: { type: 'object' },
  call,
});

const setUp = () => {
  const changes: TSoundAgentChange[] = [];
  let clock = 1000;
  const log = createSoundAgentLog(
    (change) => changes.push(change),
    () => {
      clock += 1;
      return clock;
    },
  );
  return { changes, log };
};

const states = (changes: TSoundAgentChange[]) =>
  changes.map((change) =>
    change.kind === 'step'
      ? `${change.step.tool}:${change.step.state}${change.step.why ? `/${change.step.why}` : ''}`
      : change.kind,
  );

describe('the own-AI door’s activity log', () => {
  it('pushes a call as it starts and as it ends, with its answer and what it was about', async () => {
    const { changes, log } = setUp();
    const answer = {
      content: [
        { type: 'text' as const, text: '{"card":"kept","name":"Mine"}' },
      ],
    };
    const [watched] = log.watched(
      [tool('keep_as_preset', async () => answer)],
      (_tool, args) => ({ subject: String(args.name) }),
    );
    // The assistant gets the very answer the tool gave.
    await expect(watched.call({ name: 'Mine' })).resolves.toBe(answer);
    expect(states(changes)).toEqual([
      'keep_as_preset:running',
      'keep_as_preset:done',
    ]);
    const done = changes[1];
    expect(done.kind === 'step' && done.step).toMatchObject({
      id: 1,
      subject: 'Mine',
      answer: '{"card":"kept","name":"Mine"}',
    });
    // Every change carries a higher rev, so the window keeps the newest.
    expect(
      changes.map((change) =>
        change.kind === 'step' ? change.step.rev : change.rev,
      ),
    ).toEqual([1, 2]);
    expect(log.read().steps).toHaveLength(1);
  });

  it('says why a call failed, and keeps prose out of the answer', async () => {
    const { changes, log } = setUp();
    const [refused, cancelled, unknown, prose] = log.watched(
      [
        tool('try_draft', async () => ({
          content: [
            {
              type: 'text',
              text: 'The draft was not put on: on "x" it peaks at 0.2 dBTP',
            },
          ],
          isError: true,
        })),
        tool('measure_track', async () => ({
          content: [
            {
              type: 'text',
              text: 'The member cancelled this measurement. Do not start it again unless they ask; work from what you have and say what was not measured.',
            },
          ],
          isError: true,
        })),
        tool('read_sound', async () => {
          throw new Error('boom');
        }),
        tool('read_preset', async () => ({
          content: [{ type: 'text', text: 'Plain words.' }],
        })),
      ],
      () => ({}),
    );
    await refused.call({});
    await cancelled.call({});
    await expect(unknown.call({})).rejects.toThrow('boom');
    await prose.call({});
    expect(
      states(changes).filter((state) => !state.endsWith(':running')),
    ).toEqual([
      'try_draft:failed/refused',
      'measure_track:failed/cancelled',
      'read_sound:failed/other',
      'read_preset:done',
    ]);
    const last = changes[changes.length - 1];
    expect(last.kind === 'step' && last.step.answer).toBeUndefined();
  });

  it('leaves a tool it does not know as it is', () => {
    const { log } = setUp();
    const other = tool('capture_scene', async () => ({ content: [] }));
    expect(log.watched([other], () => ({}))[0]).toBe(other);
  });

  it('names who connected, notes an old key, and clears with the door', () => {
    const { changes, log } = setUp();
    log.connected({ name: 'codex-mcp-client', version: '0.145.0' });
    log.oldKey();
    expect(log.read().client?.name).toBe('codex-mcp-client');
    expect(log.read().oldKeyAt).toBeDefined();
    log.keyChanged();
    expect(log.read().client).toBeUndefined();
    log.clear();
    expect(states(changes)).toEqual(['door', 'door', 'door']);
    // Nothing to clear after a new key with no calls: no change is pushed.
    log.connected(undefined);
    log.clear();
    expect(states(changes)).toEqual([
      'door',
      'door',
      'door',
      'door',
      'cleared',
    ]);
    expect(log.read()).toEqual({ rev: 5, steps: [] });
  });
});

/**
 * The last sitting kept across FluidEQ closing (Ivan, 2026-12-16: "can we
 * recover the state of the external chat if we get out of the chat by
 * accident like we do for claude?").
 */
describe('the own-AI sitting, kept', () => {
  it('starts from the sitting read back, a call left running shown failed, ids going on', async () => {
    const saved: number[] = [];
    const log = createSoundAgentLog(
      () => undefined,
      () => 5000,
      {
        initial: {
          rev: 7,
          client: { name: 'codex-mcp-client', since: 10 },
          steps: [
            { id: 3, rev: 5, tool: 'read_sound', at: 1, state: 'done' },
            { id: 4, rev: 7, tool: 'try_draft', at: 2, state: 'running' },
          ],
        },
        save: (activity) => saved.push(activity.rev),
      },
    );
    expect(log.read().client?.name).toBe('codex-mcp-client');
    expect(log.read().steps.map((step) => step.state)).toEqual([
      'done',
      'failed',
    ]);
    const [watched] = log.watched(
      [tool('read_sound', async () => ({ content: [] }))],
      () => ({}),
    );
    await watched.call({});
    // The next call is number 5, after the sitting's 4, and each change of
    // it was handed over to be kept.
    expect(log.read().steps.map((step) => step.id)).toEqual([3, 4, 5]);
    expect(saved).toEqual([8, 9]);
  });

  it('starts empty with nothing kept, as it always did', () => {
    const log = createSoundAgentLog(
      () => undefined,
      () => 1,
      { save: () => undefined },
    );
    expect(log.read()).toEqual({ rev: 0, steps: [] });
  });
});
