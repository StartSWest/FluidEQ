/*
Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later

@jest-environment node
*/

/**
 * FluidEQ in every AI assistant on the computer, following the door: added
 * where installed, taken out on the switch, each one's state pushed, and one
 * pass at a time so a quick on-off ends off.
 */
import type { TAgentProviderStates } from 'common/soundChat/agentProviders';
import type {
  IAgentProvider,
  TProviderDone,
} from 'main/soundChat/agentProviders/agentProvider';
import type { TAgentOpener } from 'main/soundChat/agentProviders/agentOpen';
import { createAgentRegistry } from 'main/soundChat/agentProviders/agentRegistry';

const AT = { url: 'http://127.0.0.1:1/mcp', key: 'KEY' };

const provider = (
  id: IAgentProvider['id'],
  installed: boolean,
  done: TProviderDone = { ok: true },
) => {
  const calls: string[] = [];
  const it: IAgentProvider = {
    id,
    installed: () => installed,
    put: async ({ key }) => {
      calls.push(`put ${key}`);
      return done;
    },
    take: async () => {
      calls.push('take');
      return done;
    },
  };
  return { it, calls };
};

describe('an assistant FluidEQ no longer joins', () => {
  it('is taken out of once a sitting, whatever the switch says, and has no line', async () => {
    const claude = provider('claude-code', true);
    const takes: string[] = [];
    const retired = (installed: boolean) => ({
      id: 'gemini',
      installed: () => installed,
      take: async (): Promise<TProviderDone> => {
        takes.push(installed ? 'there' : 'missing');
        return { ok: true };
      },
    });
    const registry = createAgentRegistry({
      providers: [claude.it],
      retired: [retired(true), retired(false)],
      send: () => undefined,
    });
    await registry.follow(AT);
    await registry.follow(undefined);
    await registry.follow(AT);
    // The control: the live assistant followed every pass.
    expect(claude.calls).toEqual(['put KEY', 'take', 'put KEY']);
    // The retired one: once, and only where it is.
    expect(takes).toEqual(['there']);
    expect(Object.keys(registry.read())).not.toContain('gemini');
  });
});

describe('the AI assistants following the door', () => {
  it('adds itself to each installed one and says where it stands', async () => {
    const claude = provider('claude-code', true);
    const codex = provider('codex', true, { ok: false, why: 'busy' });
    const cursor = provider('cursor', false);
    const sent: TAgentProviderStates[] = [];
    const registry = createAgentRegistry({
      providers: [claude.it, codex.it, cursor.it],
      send: (states) => sent.push(states),
    });
    expect(registry.read()['claude-code']).toEqual({ state: 'off' });
    expect(registry.read().cursor).toEqual({ state: 'missing' });
    await registry.follow(AT);
    expect(claude.calls).toEqual(['put KEY']);
    expect(cursor.calls).toEqual([]);
    expect(registry.read()['claude-code']).toEqual({ state: 'connected' });
    expect(registry.read().codex).toEqual({ state: 'failed', why: 'busy' });
    expect(registry.read().cursor).toEqual({ state: 'missing' });
    // Pushed as it went: working first, then the answer.
    expect(
      sent.some((states) => states['claude-code'].state === 'working'),
    ).toBe(true);
    await registry.retry('codex');
    expect(codex.calls).toEqual(['put KEY', 'put KEY']);
  });

  it('ends where the switch ended, however quickly it was pressed', async () => {
    const claude = provider('claude-code', true);
    const registry = createAgentRegistry({
      providers: [claude.it],
      send: () => undefined,
    });
    registry.follow(AT).catch(() => undefined);
    await registry.follow(undefined);
    // Each pass does what the switch says when it runs: off, both times.
    expect(claude.calls).toEqual(['take', 'take']);
    expect(registry.read()['claude-code']).toEqual({ state: 'off' });
    // The control: a switch left on ends on.
    registry.follow(undefined).catch(() => undefined);
    await registry.follow(AT);
    expect(claude.calls.slice(-1)).toEqual(['put KEY']);
    expect(registry.read()['claude-code']).toEqual({ state: 'connected' });
  });

  it('says it failed when an assistant throws, without its words', async () => {
    const warn = jest.fn();
    const broken: IAgentProvider = {
      ...provider('codex', true).it,
      put: async () => {
        throw new Error('claude mcp add ... Bearer SECRET');
      },
    };
    const registry = createAgentRegistry({
      providers: [broken],
      send: () => undefined,
      logger: { warn },
    });
    await registry.follow(AT);
    expect(registry.read().codex).toEqual({ state: 'failed', why: 'command' });
    expect(warn.mock.calls.join(' ')).not.toContain('SECRET');
  });

  it('offers Open where an assistant can be started, and starts only those', async () => {
    const claude = provider('claude-code', true);
    const cursor = provider('cursor', true);
    const launched: TAgentOpener[] = [];
    const registry = createAgentRegistry({
      providers: [claude.it, cursor.it],
      send: () => undefined,
      openerOf: (id) =>
        id === 'claude-code'
          ? { kind: 'link', url: 'claude-cli://open' }
          : undefined,
      launch: async (opener) => {
        launched.push(opener);
        return true;
      },
    });
    // Shut: nothing is started, whatever could be.
    expect(await registry.open('claude-code')).toBe(false);
    await registry.follow(AT);
    expect(registry.read()['claude-code']).toEqual({
      state: 'connected',
      canOpen: true,
    });
    // The control: connected, with no documented way to start it.
    expect(registry.read().cursor).toEqual({ state: 'connected' });
    expect(await registry.open('cursor')).toBe(false);
    expect(await registry.open('claude-code')).toBe(true);
    expect(launched).toEqual([{ kind: 'link', url: 'claude-cli://open' }]);
  });

  it('says Updated, and leaves a hand-changed entry for the Update press', async () => {
    const forced: boolean[] = [];
    const edited: IAgentProvider = {
      id: 'codex',
      installed: () => true,
      put: async (_at, options) => {
        forced.push(options?.force === true);
        return options?.force
          ? { ok: true, updated: true }
          : { ok: false, why: 'edited' };
      },
      take: async () => ({ ok: true }),
    };
    const older = provider('claude-code', true, { ok: true, updated: true });
    const registry = createAgentRegistry({
      providers: [edited, older.it],
      send: () => undefined,
    });
    await registry.follow(AT);
    expect(registry.read().codex).toEqual({ state: 'edited' });
    expect(registry.read()['claude-code']).toEqual({
      state: 'connected',
      updated: true,
    });
    // A pass of the switch never forces; the member's Update does.
    await registry.retry('codex');
    expect(registry.read().codex).toEqual({ state: 'edited' });
    await registry.update('codex');
    expect(forced).toEqual([false, false, true]);
    expect(registry.read().codex).toEqual({
      state: 'connected',
      updated: true,
    });
  });
});
