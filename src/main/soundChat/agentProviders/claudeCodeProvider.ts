/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ChildProcess } from 'child_process';
import path from 'path';
import {
  findClaudeCode,
  startClaudeCode,
  systemEnv,
  type IClaudeCodeEnv,
} from '../../studioChat/claudeCode';
import type { IAgentProvider, TProviderDone } from './agentProvider';
import { entryKind, setupHeaders, type IEntrySeen } from './agentSetup';
import { allowingProvider } from './agentAllow';

/**
 * Claude Code, through its own documented commands, as the Studio adds
 * Higgsfield (`higgsfieldMcp.ts`): `claude mcp add --transport http --scope
 * user` puts the server in every session the member starts from now on,
 * `claude mcp remove --scope user` takes it out. Claude Code writes its own
 * server list; FluidEQ never edits it.
 *
 * Its tools are allowed by one rule in the member's user settings
 * (`agentAllow.ts`): `mcp__<server>__*` in `permissions.allow` of
 * settings.json in Claude Code's folder, `$CLAUDE_CONFIG_DIR` or ~/.claude
 * (code.claude.com/docs/en/permissions, "MCP"; /settings). No command adds
 * one. A deny or ask rule of the member's at any scope still comes first.
 *
 * The key is on the command line of a process of the member's own, as
 * Claude Code's documentation passes a header; nothing it prints is kept
 * or logged, since it may echo the header back.
 */

const MAX_OUTPUT = 64 * 1024;

interface IRun {
  code: number | null;
  out: string;
}

const run = (child: ChildProcess): Promise<IRun> =>
  new Promise((resolve) => {
    let out = '';
    const take = (chunk: Buffer) => {
      out = (out + chunk.toString('utf8')).slice(0, MAX_OUTPUT);
    };
    child.stdout?.on('data', take);
    child.stderr?.on('data', take);
    child.on('error', () => resolve({ code: null, out }));
    child.on('close', (code) => resolve({ code, out }));
  });

/**
 * Its settings file was being written by a Claude Code that is running:
 * Ivan's first `claude mcp add` failed this way and the second, run at
 * once, worked.
 */
const isLocked = ({ out }: IRun) => /\block(ed)?\b|\bbusy\b|EBUSY/i.test(out);

/**
 * The entry as `claude mcp get` prints it (seen 2026-12-15, Claude Code
 * 2.1.336): "Scope: User config", "Type: http", "URL: ...", then
 * "Headers:" and one indented "Name: value" a line. An entry at another
 * scope is not the one FluidEQ keeps, and one whose lines cannot be read is
 * taken as none: both are added at user level over it, as before setups had
 * versions.
 */
export const seenInGet = (out: string): IEntrySeen | undefined => {
  const url = /^\s*URL:\s*(\S+)\s*$/m.exec(out)?.[1];
  if (!/Scope:\s*User/i.test(out) || !url) {
    return undefined;
  }
  const type = /^\s*Type:\s*(\S+)\s*$/m.exec(out)?.[1];
  const lines = out.split(/\r?\n/);
  const from = lines.findIndex((line) => /^\s*Headers:\s*$/.test(line));
  const indent = (line: string) => line.length - line.trimStart().length;
  const headers: Record<string, string> = {};
  if (from >= 0) {
    // The indented lines under "Headers:", up to the first that is not.
    const after = lines.slice(from + 1);
    const end = after.findIndex(
      (line) => line.trim() === '' || indent(line) <= indent(lines[from]),
    );
    after.slice(0, end < 0 ? after.length : end).forEach((line) => {
      const [, header, value] = /^\s*([^:\s]+):\s*(.*?)\s*$/.exec(line) ?? [];
      if (header !== undefined && value !== undefined) {
        headers[header] = value;
      }
    });
  }
  return { url, headers, rest: type && type !== 'http' ? { type } : {} };
};

/** "No MCP server found with name ..." - already out. */
const isAbsent = ({ out }: IRun) => /not found|no mcp server/i.test(out);

const claudeCodeEntry = (
  name: string,
  where: () => IClaudeCodeEnv = systemEnv,
): IAgentProvider => {
  const claude = (args: string[]) => {
    const executable = findClaudeCode(where());
    return executable
      ? run(
          startClaudeCode(executable, args, {
            stdio: ['ignore', 'pipe', 'pipe'],
            windowsHide: true,
          }),
        )
      : Promise.resolve<IRun>({ code: null, out: '' });
  };
  const remove = () => claude(['mcp', 'remove', '--scope', 'user', name]);

  return {
    id: 'claude-code',
    installed: () => findClaudeCode(where()) !== undefined,
    put: async (
      { url, key },
      { force = false } = {},
    ): Promise<TProviderDone> => {
      // Left alone when it already says this address, key and setup at
      // user level: every launch of FluidEQ comes here, and rewriting the
      // member's settings each time for nothing is not ours to do. One
      // changed by hand is left alone until the member's Update.
      const now = await claude(['mcp', 'get', name]);
      const kind =
        now.code === 0 ? entryKind(seenInGet(now.out), { url, key }) : 'absent';
      if (kind === 'current') {
        return { ok: true };
      }
      if (kind === 'edited' && !force) {
        return { ok: false, why: 'edited' };
      }
      // Added again over whatever stood under the name: `add` refuses a
      // name that is there, and the address or the key may have moved.
      await remove();
      const add = () =>
        claude([
          'mcp',
          'add',
          '--transport',
          'http',
          '--scope',
          'user',
          name,
          url,
          ...Object.entries(setupHeaders(key)).flatMap(([header, value]) => [
            '--header',
            `${header}: ${value}`,
          ]),
        ]);
      let added = await add();
      if (added.code !== 0 && isLocked(added)) {
        added = await add();
      }
      if (added.code === 0) {
        return kind === 'old' || kind === 'edited'
          ? { ok: true, updated: true }
          : { ok: true };
      }
      return { ok: false, why: isLocked(added) ? 'busy' : 'command' };
    },
    take: async (): Promise<TProviderDone> => {
      let removed = await remove();
      if (removed.code !== 0 && isLocked(removed)) {
        removed = await remove();
      }
      if (removed.code === 0 || isAbsent(removed)) {
        return { ok: true };
      }
      return { ok: false, why: isLocked(removed) ? 'busy' : 'command' };
    },
  };
};

/** Claude Code's own folder: `$CLAUDE_CONFIG_DIR`, or .claude in the home. */
const claudeFolder = (where: IClaudeCodeEnv): string =>
  where.env.CLAUDE_CONFIG_DIR ?? path.join(where.home, '.claude');

const createClaudeCodeProvider = (
  name: string,
  where: () => IClaudeCodeEnv = systemEnv,
): IAgentProvider =>
  allowingProvider(claudeCodeEntry(name, where), {
    rule: {
      file: () => path.join(claudeFolder(where()), 'settings.json'),
      keys: ['permissions', 'allow'],
      rule: `mcp__${name}__*`,
      make: true,
      makeFolder: true,
      prune: true,
    },
    allowed: 'yes',
    // Its settings are always its own to make: never absent.
    absent: 'not-set',
  });

export default createClaudeCodeProvider;
