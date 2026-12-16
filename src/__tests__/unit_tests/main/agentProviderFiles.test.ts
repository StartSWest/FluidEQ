/*
Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later

@jest-environment node
*/

/**
 * FluidEQ's server in an AI assistant's own settings file: its address and
 * key put in, brought up to date and taken out by the server's own lines
 * and keys alone, every other line and key of the member's file kept, and
 * a file it cannot read as plainly its own refused rather than rewritten.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  withTomlServer,
  withoutTomlServer,
} from 'main/soundChat/agentProviders/tomlSection';
import {
  withJsonServer,
  withoutJsonServer,
} from 'main/soundChat/agentProviders/jsonSection';
import {
  createFileProviders,
  createRetiredProviders,
} from 'main/soundChat/agentProviders/fileProviders';

const NAME = 'fluideq-sound';
const TABLE = [
  `[mcp_servers.${NAME}]`,
  'url = "http://127.0.0.1:2/mcp"',
  'http_headers = { "Authorization" = "Bearer NEW" }',
];

const okText = (edit: ReturnType<typeof withTomlServer>) => {
  if (!edit.ok) {
    throw new Error(edit.reason);
  }
  return edit.text;
};

describe("Codex's config.toml", () => {
  const MINE = [
    '# my settings',
    'model = "gpt-5"',
    '',
    `[mcp_servers.${NAME}]`,
    'url = "http://127.0.0.1:1/mcp"',
    'enabled = true',
    '',
    `[mcp_servers.${NAME}.http_headers]`,
    'Authorization = "Bearer OLD"',
    '',
    `[mcp_servers.${NAME}.tools.read_sound]`,
    'approval_mode = "approve"',
    '',
    '# the next one is mine too',
    '[mcp_servers.other]',
    'url = "http://x/mcp"',
    '',
  ].join('\n');

  it('changes the address and the key, and keeps everything else the member set', () => {
    const text = okText(withTomlServer(MINE, NAME, TABLE));
    expect(text).toBe(
      [
        '# my settings',
        'model = "gpt-5"',
        '',
        ...TABLE,
        'enabled = true',
        '',
        `[mcp_servers.${NAME}.tools.read_sound]`,
        'approval_mode = "approve"',
        '',
        '# the next one is mine too',
        '[mcp_servers.other]',
        'url = "http://x/mcp"',
        '',
      ].join('\n'),
    );
    // Put again, nothing changes.
    expect(withTomlServer(text, NAME, TABLE)).toEqual({
      ok: true,
      text,
      changed: false,
    });
  });

  it('adds the server at the end of a file without it, and takes it out whole', () => {
    const other = 'model = "gpt-5"\r\n\r\n[mcp_servers.other]\r\nurl = "x"\r\n';
    const put = okText(withTomlServer(other, NAME, TABLE));
    expect(put).toBe(`${other}\r\n${TABLE.join('\r\n')}\r\n`);
    expect(okText(withoutTomlServer(put, NAME))).toBe(other);
    expect(okText(withoutTomlServer(MINE, NAME))).toBe(
      '# my settings\nmodel = "gpt-5"\n\n# the next one is mine too\n[mcp_servers.other]\nurl = "http://x/mcp"\n',
    );
  });

  it('never takes a server whose name only begins the same', () => {
    const lookalike = `[mcp_servers.${NAME}-2]\nurl = "x"\n`;
    expect(withoutTomlServer(lookalike, NAME)).toEqual({
      ok: true,
      text: lookalike,
      changed: false,
    });
  });

  it('refuses a server written in another form rather than guess at it', () => {
    expect(
      withTomlServer(`[mcp_servers]\n${NAME} = { url = "x" }\n`, NAME, TABLE),
    ).toEqual({ ok: false, reason: 'foreign' });
    expect(withoutTomlServer(`mcp_servers.${NAME}.url = "x"\n`, NAME)).toEqual({
      ok: false,
      reason: 'foreign',
    });
  });
});

describe("an assistant's JSON settings", () => {
  const entry = {
    url: 'http://127.0.0.1:2/mcp',
    headers: { Authorization: 'Bearer NEW' },
  };
  const OWNED = ['url', 'headers'];

  it('puts the server beside the member’s, keeping their keys on it', () => {
    const mine = JSON.stringify(
      {
        theme: 'dark',
        mcpServers: { other: { url: 'x' }, [NAME]: { url: 'old', timeout: 5 } },
      },
      null,
      4,
    );
    const edit = withJsonServer(mine, 'mcpServers', NAME, entry, OWNED);
    if (!edit.ok) {
      throw new Error(edit.reason);
    }
    expect(JSON.parse(edit.text)).toEqual({
      theme: 'dark',
      mcpServers: { other: { url: 'x' }, [NAME]: { ...entry, timeout: 5 } },
    });
    // The member's four-space indent stays.
    expect(edit.text).toContain('\n    "theme"');
    expect(
      withJsonServer(edit.text, 'mcpServers', NAME, entry, OWNED),
    ).toMatchObject({ changed: false });
    const off = withoutJsonServer(edit.text, 'mcpServers', NAME);
    expect(off.ok && JSON.parse(off.text)).toEqual({
      theme: 'dark',
      mcpServers: { other: { url: 'x' } },
    });
  });

  it('refuses a file with comments, which writing it back would lose', () => {
    expect(
      withJsonServer('{\n  // mine\n}', 'mcpServers', NAME, entry, OWNED),
    ).toEqual({ ok: false, reason: 'format' });
  });
});

describe('the assistants with a settings file', () => {
  const home = () => fs.mkdtempSync(path.join(os.tmpdir(), 'feq-providers-'));
  const places = (dir: string) => () => ({
    home: dir,
    env: {},
    isDir: (target: string) =>
      fs.existsSync(target) && fs.statSync(target).isDirectory(),
  });

  it('counts as installed only an assistant whose folder is there', () => {
    const dir = home();
    fs.mkdirSync(path.join(dir, '.codex'));
    const installed = createFileProviders(NAME, places(dir)).filter(
      (provider) => provider.installed(),
    );
    expect(installed.map(({ id }) => id)).toEqual(['codex']);
  });

  it('keeps a copy of a member’s file it changes, once, and never of one it made', async () => {
    const dir = home();
    fs.mkdirSync(path.join(dir, '.cursor'));
    fs.mkdirSync(path.join(dir, '.copilot'));
    const cursor = path.join(dir, '.cursor', 'mcp.json');
    fs.writeFileSync(cursor, '{"mcpServers":{"other":{"url":"x"}}}');
    const providers = createFileProviders(NAME, places(dir));
    const at = { url: 'http://127.0.0.1:2/mcp', key: 'KEY1' };
    await Promise.all(
      providers.filter((p) => p.installed()).map((p) => p.put(at)),
    );
    await Promise.all(
      providers
        .filter((p) => p.installed())
        .map((p) => p.put({ ...at, key: 'KEY2' })),
    );
    expect(fs.readFileSync(`${cursor}.fluideq-backup`, 'utf8')).toBe(
      '{"mcpServers":{"other":{"url":"x"}}}',
    );
    // Copilot's file was FluidEQ's from the start: no copy of an old key.
    expect(
      fs.existsSync(
        path.join(dir, '.copilot', 'mcp-config.json.fluideq-backup'),
      ),
    ).toBe(false);
    expect(
      JSON.parse(fs.readFileSync(cursor, 'utf8')).mcpServers[NAME].headers
        .Authorization,
    ).toBe('Bearer KEY2');
    await Promise.all(
      providers.filter((p) => p.installed()).map((p) => p.take()),
    );
    expect(JSON.parse(fs.readFileSync(cursor, 'utf8'))).toEqual({
      mcpServers: { other: { url: 'x' } },
    });
    // Switched on again: the copy is still the member's file as it was,
    // and putting the server back still works beside it.
    const again = await Promise.all(
      providers.filter((p) => p.installed()).map((p) => p.put(at)),
    );
    // Copilot asks by its own rule; Cursor keeps its allowlist in its app.
    expect(again).toEqual([
      { ok: true, allow: 'asks' },
      { ok: true, allow: 'not-set' },
    ]);
    expect(fs.readFileSync(`${cursor}.fluideq-backup`, 'utf8')).toBe(
      '{"mcpServers":{"other":{"url":"x"}}}',
    );
  });

  it('takes itself out of Gemini CLI, which it no longer joins, and leaves the member’s', async () => {
    const dir = home();
    fs.mkdirSync(path.join(dir, '.gemini'));
    const settings = path.join(dir, '.gemini', 'settings.json');
    fs.writeFileSync(
      settings,
      JSON.stringify({
        theme: 'dark',
        mcpServers: {
          other: { httpUrl: 'x' },
          [NAME]: { httpUrl: 'http://127.0.0.1:2/mcp', headers: {} },
        },
      }),
    );
    // Gemini has no line any more: its folder makes no assistant installed.
    expect(
      createFileProviders(NAME, places(dir)).map(({ id }) => id),
    ).not.toContain('gemini');
    const [gemini] = createRetiredProviders(NAME, places(dir));
    expect(gemini.installed()).toBe(true);
    expect(await gemini.take()).toEqual({ ok: true });
    expect(JSON.parse(fs.readFileSync(settings, 'utf8'))).toEqual({
      theme: 'dark',
      mcpServers: { other: { httpUrl: 'x' } },
    });
  });
});
