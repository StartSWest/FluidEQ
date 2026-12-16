/*
Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later

@jest-environment node
*/

/**
 * FluidEQ's sound tools allowed in an assistant, so it runs them without
 * asking each time (Ivan, 2026-12-16, for both apps: "this needs to be done
 * properly and the app needs to ship it"): one rule for FluidEQ's own
 * server, put in with its entry and taken out with it, the member's other
 * rules - deny and ask included - kept as they were; never a rule where the
 * entry under the name is somebody else's, never Cursor's allowlist made
 * from nothing, and Copilot left to ask.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import type { IAgentProvider } from 'main/soundChat/agentProviders/agentProvider';
import { allowingProvider } from 'main/soundChat/agentProviders/agentAllow';
import { createFileProviders } from 'main/soundChat/agentProviders/fileProviders';

const NAME = 'fluideq-sound';
const AT = { url: 'http://127.0.0.1:2/mcp', key: 'KEY' };
const RULE = `mcp__${NAME}__*`;
/** A member's own deny for one of FluidEQ's tools. */
const ONE_TOOL = `mcp__${NAME}__try_draft`;

const home = () => fs.mkdtempSync(path.join(os.tmpdir(), 'feq-allow-'));
const places =
  (dir: string, env: NodeJS.ProcessEnv = {}) =>
  () => ({
    home: dir,
    env,
    isDir: (target: string) =>
      fs.existsSync(target) && fs.statSync(target).isDirectory(),
  });
const read = (file: string): unknown =>
  JSON.parse(fs.readFileSync(file, 'utf8'));

/** An assistant whose entry always goes in, or is always somebody else's. */
const entry = (edited = false): IAgentProvider => ({
  id: 'claude-code',
  installed: () => true,
  put: async () => (edited ? { ok: false, why: 'edited' } : { ok: true }),
  take: async () => ({ ok: true }),
});

const claudeLike = (settings: string, edited = false) =>
  allowingProvider(entry(edited), {
    rule: {
      file: () => settings,
      keys: ['permissions', 'allow'],
      rule: RULE,
      make: true,
      makeFolder: true,
      prune: true,
    },
    allowed: 'yes',
    absent: 'not-set',
  });

describe("FluidEQ's tools allowed with its server", () => {
  it('adds the one rule once beside the member’s, and takes exactly it out again', async () => {
    const dir = home();
    const settings = path.join(dir, '.claude', 'settings.json');
    fs.mkdirSync(path.dirname(settings));
    const theirs = {
      theme: 'dark',
      permissions: { allow: ['Bash(git status)'], deny: [ONE_TOOL] },
    };
    fs.writeFileSync(settings, JSON.stringify(theirs, null, 2));
    const provider = claudeLike(settings);
    expect(await provider.put(AT)).toEqual({ ok: true, allow: 'yes' });
    expect(await provider.put(AT)).toEqual({ ok: true, allow: 'yes' });
    expect(read(settings)).toEqual({
      theme: 'dark',
      // Their deny stays: it is how a member keeps being asked.
      permissions: { allow: ['Bash(git status)', RULE], deny: [ONE_TOOL] },
    });
    expect(await provider.take()).toEqual({ ok: true });
    expect(read(settings)).toEqual(theirs);
    // The member's file as it was, kept once beside it.
    expect(
      JSON.parse(fs.readFileSync(`${settings}.fluideq-backup`, 'utf8')),
    ).toEqual(theirs);
  });

  it('makes the file where there is none, and leaves nothing of its own once off', async () => {
    const dir = home();
    const settings = path.join(dir, '.claude', 'settings.json');
    const provider = claudeLike(settings);
    expect(await provider.put(AT)).toEqual({ ok: true, allow: 'yes' });
    expect(read(settings)).toEqual({ permissions: { allow: [RULE] } });
    await provider.take();
    expect(read(settings)).toEqual({});
  });

  it('never allows a server under its name that it did not write', async () => {
    const dir = home();
    const settings = path.join(dir, '.claude', 'settings.json');
    fs.mkdirSync(path.dirname(settings));
    fs.writeFileSync(
      settings,
      JSON.stringify({ permissions: { allow: ['Read', RULE] } }),
    );
    expect(await claudeLike(settings, true).put(AT)).toEqual({
      ok: false,
      why: 'edited',
    });
    // And a rule left from before goes: it would allow that server's tools.
    expect(read(settings)).toEqual({ permissions: { allow: ['Read'] } });
  });

  it('leaves a file that is not plain JSON alone, and says the assistant asks', async () => {
    const dir = home();
    const settings = path.join(dir, 'settings.json');
    const written = '{ // mine\n "permissions": {} }';
    fs.writeFileSync(settings, written);
    expect(await claudeLike(settings).put(AT)).toEqual({
      ok: true,
      allow: 'not-set',
    });
    expect(fs.readFileSync(settings, 'utf8')).toBe(written);
  });
});

describe('each assistant by its own setting', () => {
  it('Codex: its own table approves its tools, and Copilot asks', async () => {
    const dir = home();
    fs.mkdirSync(path.join(dir, '.codex'));
    fs.mkdirSync(path.join(dir, '.copilot'));
    const providers = createFileProviders(NAME, places(dir));
    const codex = providers.find(({ id }) => id === 'codex');
    const copilot = providers.find(({ id }) => id === 'copilot');
    expect(await codex?.put(AT)).toEqual({ ok: true, allow: 'yes' });
    expect(
      fs.readFileSync(path.join(dir, '.codex', 'config.toml'), 'utf8'),
    ).toContain('default_tools_approval_mode = "approve"');
    expect(await copilot?.put(AT)).toEqual({ ok: true, allow: 'asks' });
  });

  it('Cursor: joins an allowlist the member keeps, and never starts one', async () => {
    const dir = home();
    fs.mkdirSync(path.join(dir, '.cursor'));
    const cursor = () =>
      createFileProviders(NAME, places(dir)).find(({ id }) => id === 'cursor');
    // No permissions file: its allowlist lives in Cursor's settings.
    expect(await cursor()?.put(AT)).toEqual({ ok: true, allow: 'not-set' });
    const permissions = path.join(dir, '.cursor', 'permissions.json');
    expect(fs.existsSync(permissions)).toBe(false);
    // A file without the list: still never started (it would replace theirs).
    fs.writeFileSync(permissions, JSON.stringify({ terminalAllowlist: [] }));
    expect(await cursor()?.put(AT)).toEqual({ ok: true, allow: 'not-set' });
    expect(read(permissions)).toEqual({ terminalAllowlist: [] });
    // The control: a list the member keeps gets FluidEQ's item.
    fs.writeFileSync(
      permissions,
      JSON.stringify({ mcpAllowlist: ['github:*'] }),
    );
    expect(await cursor()?.put(AT)).toEqual({ ok: true, allow: 'yes' });
    expect(read(permissions)).toEqual({
      mcpAllowlist: ['github:*', `${NAME}:*`],
    });
    await cursor()?.take();
    expect(read(permissions)).toEqual({ mcpAllowlist: ['github:*'] });
  });

  it('Antigravity: its command line where it is here, else it asks', async () => {
    const dir = home();
    fs.mkdirSync(path.join(dir, '.gemini', 'config'), { recursive: true });
    const antigravity = () =>
      createFileProviders(NAME, places(dir)).find(
        ({ id }) => id === 'antigravity',
      );
    expect(await antigravity()?.put(AT)).toEqual({ ok: true, allow: 'asks' });
    fs.mkdirSync(path.join(dir, '.gemini', 'antigravity-cli'));
    expect(await antigravity()?.put(AT)).toEqual({ ok: true, allow: 'cli' });
    expect(
      read(path.join(dir, '.gemini', 'antigravity-cli', 'settings.json')),
    ).toEqual({ permissions: { allow: [`mcp(${NAME}/*)`] } });
  });
});
