/*
Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later

@jest-environment node
*/

/**
 * FluidEQ's entry in each AI assistant carries its setup's version, and is
 * checked whenever FluidEQ puts it: FluidEQ's own of an older setup is
 * rewritten by itself beside a copy of the file, the current one is left
 * as it is, and one changed by hand is left alone until the member's
 * Update. An assistant that says hello on an older setup is told a new
 * conversation has the newest.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  OLD_SETUP_NOTE,
  SOUND_SETUP_HEADER,
  entryKind,
  withSetupNote,
} from 'main/soundChat/agentProviders/agentSetup';
import { seenInGet } from 'main/soundChat/agentProviders/claudeCodeProvider';
import { UPDATE_BACKUP_SUFFIX } from 'main/soundChat/agentProviders/configFile';
import { createFileProviders } from 'main/soundChat/agentProviders/fileProviders';
import { readTomlServer } from 'main/soundChat/agentProviders/tomlSection';

const NAME = 'fluideq-sound';
const AT = { url: 'http://127.0.0.1:47392/mcp', key: 'KEY' };
const CURRENT_HEADERS = {
  Authorization: 'Bearer KEY',
  [SOUND_SETUP_HEADER]: '2',
};

describe('what an entry is', () => {
  it('tells current, moved, old and hand-edited apart', () => {
    expect(entryKind(undefined, AT)).toBe('absent');
    expect(entryKind({ url: AT.url, headers: CURRENT_HEADERS }, AT)).toBe(
      'current',
    );
    // FluidEQ's own, at an older key or port: no word about it.
    expect(
      entryKind(
        {
          url: 'http://127.0.0.1:40000/mcp',
          headers: { ...CURRENT_HEADERS, Authorization: 'Bearer OLD' },
        },
        AT,
      ),
    ).toBe('moved');
    // The first setup had no version header.
    expect(
      entryKind({ url: AT.url, headers: { Authorization: 'Bearer KEY' } }, AT),
    ).toBe('old');
    // Changed by hand: another host, a header of the member's, another key
    // FluidEQ owns.
    expect(
      entryKind(
        { url: 'http://localhost:47392/mcp', headers: CURRENT_HEADERS },
        AT,
      ),
    ).toBe('edited');
    expect(
      entryKind(
        { url: AT.url, headers: { ...CURRENT_HEADERS, 'X-Mine': '1' } },
        AT,
      ),
    ).toBe('edited');
    expect(
      entryKind(
        { url: AT.url, headers: CURRENT_HEADERS, rest: { type: 'sse' } },
        AT,
        { type: 'http' },
      ),
    ).toBe('edited');
  });
});

describe('the door telling an assistant on an older setup', () => {
  const hello = {
    status: 200 as const,
    body: { jsonrpc: '2.0', id: 1, result: { instructions: 'Brief.' } },
  };

  it('adds the note to the hello of an older setup only', () => {
    expect(withSetupNote(hello, undefined).body?.result).toEqual({
      instructions: `Brief.${OLD_SETUP_NOTE}`,
    });
    expect(withSetupNote(hello, '2')).toBe(hello);
    // Any answer but the hello is left as it came.
    const call = { status: 200 as const, body: { result: { content: [] } } };
    expect(withSetupNote(call, undefined)).toBe(call);
  });
});

describe("the assistants' settings files", () => {
  const home = () => fs.mkdtempSync(path.join(os.tmpdir(), 'feq-setup-'));
  const places = (dir: string) => () => ({
    home: dir,
    env: {},
    isDir: (target: string) =>
      fs.existsSync(target) && fs.statSync(target).isDirectory(),
  });
  const cursorWith = (dir: string, entry: Record<string, unknown>) => {
    fs.mkdirSync(path.join(dir, '.cursor'));
    const file = path.join(dir, '.cursor', 'mcp.json');
    fs.writeFileSync(
      file,
      JSON.stringify({ mcpServers: { [NAME]: entry, other: { url: 'x' } } }),
    );
    return file;
  };
  const cursorOf = (dir: string) => {
    const cursor = createFileProviders(NAME, places(dir)).find(
      ({ id }) => id === 'cursor',
    );
    if (!cursor) {
      throw new Error('no cursor');
    }
    return cursor;
  };

  it('rewrites an older setup by itself, beside a copy of the file', async () => {
    const dir = home();
    const file = cursorWith(dir, {
      url: AT.url,
      headers: { Authorization: 'Bearer KEY' },
    });
    const before = fs.readFileSync(file, 'utf8');
    expect(await cursorOf(dir).put(AT)).toEqual({
      ok: true,
      updated: true,
      allow: 'not-set',
    });
    const now = JSON.parse(fs.readFileSync(file, 'utf8'));
    expect(now.mcpServers[NAME].headers).toEqual(CURRENT_HEADERS);
    expect(now.mcpServers.other).toEqual({ url: 'x' });
    expect(fs.readFileSync(`${file}${UPDATE_BACKUP_SUFFIX}`, 'utf8')).toBe(
      before,
    );
    // Put again: current, nothing written, nothing said.
    const written = fs.readFileSync(file, 'utf8');
    expect(await cursorOf(dir).put(AT)).toEqual({ ok: true, allow: 'not-set' });
    expect(fs.readFileSync(file, 'utf8')).toBe(written);
  });

  it('leaves the current setup as it is, with no copy', async () => {
    const dir = home();
    const file = cursorWith(dir, { url: AT.url, headers: CURRENT_HEADERS });
    const before = fs.readFileSync(file, 'utf8');
    expect(await cursorOf(dir).put(AT)).toEqual({ ok: true, allow: 'not-set' });
    expect(fs.readFileSync(file, 'utf8')).toBe(before);
    expect(fs.existsSync(`${file}${UPDATE_BACKUP_SUFFIX}`)).toBe(false);
  });

  it('leaves one changed by hand alone until Update', async () => {
    const dir = home();
    const file = cursorWith(dir, {
      url: AT.url,
      headers: { ...CURRENT_HEADERS, 'X-Mine': 'kept' },
    });
    const before = fs.readFileSync(file, 'utf8');
    expect(await cursorOf(dir).put(AT)).toEqual({ ok: false, why: 'edited' });
    expect(fs.readFileSync(file, 'utf8')).toBe(before);
    // The member's Update writes FluidEQ's over it, beside a copy.
    expect(await cursorOf(dir).put(AT, { force: true })).toEqual({
      ok: true,
      updated: true,
      allow: 'not-set',
    });
    expect(
      JSON.parse(fs.readFileSync(file, 'utf8')).mcpServers[NAME].headers,
    ).toEqual(CURRENT_HEADERS);
    expect(fs.readFileSync(`${file}${UPDATE_BACKUP_SUFFIX}`, 'utf8')).toBe(
      before,
    );
  });

  it("brings Codex's older table up to date, its own lines alone", async () => {
    const dir = home();
    fs.mkdirSync(path.join(dir, '.codex'));
    const file = path.join(dir, '.codex', 'config.toml');
    fs.writeFileSync(
      file,
      [
        'model = "gpt-5"',
        '',
        `[mcp_servers.${NAME}]`,
        `url = "${AT.url}"`,
        'http_headers = { "Authorization" = "Bearer KEY" }',
        'enabled = true',
        '',
      ].join('\n'),
    );
    expect(readTomlServer(fs.readFileSync(file, 'utf8'), NAME)).toMatchObject({
      url: AT.url,
      headers: { Authorization: 'Bearer KEY' },
    });
    const codex = createFileProviders(NAME, places(dir)).find(
      ({ id }) => id === 'codex',
    );
    expect(await codex?.put(AT)).toEqual({
      ok: true,
      updated: true,
      allow: 'yes',
    });
    const text = fs.readFileSync(file, 'utf8');
    expect(readTomlServer(text, NAME)).toMatchObject({
      url: AT.url,
      headers: CURRENT_HEADERS,
    });
    expect(text).toContain('enabled = true');
    expect(await codex?.put(AT)).toEqual({ ok: true, allow: 'yes' });
  });
});

describe("Claude Code's own listing of the entry", () => {
  const listing = (headers: string[]) =>
    [
      `${NAME}:`,
      '  Scope: User config (available in all your projects)',
      '  Status: ✔ Connected',
      '  Type: http',
      `  URL: ${AT.url}`,
      '  Headers:',
      ...headers.map((line) => `    ${line}`),
      '',
      `To remove this server, run: claude mcp remove ${NAME} -s user`,
    ].join('\n');

  it('reads the address and the headers as Claude Code prints them', () => {
    expect(
      entryKind(
        seenInGet(
          listing(['Authorization: Bearer KEY', `${SOUND_SETUP_HEADER}: 2`]),
        ),
        AT,
      ),
    ).toBe('current');
    expect(
      entryKind(seenInGet(listing(['Authorization: Bearer KEY'])), AT),
    ).toBe('old');
    // One at project level is not the one FluidEQ keeps.
    expect(
      seenInGet(listing([]).replace('User config', 'Local config')),
    ).toBeUndefined();
  });
});
