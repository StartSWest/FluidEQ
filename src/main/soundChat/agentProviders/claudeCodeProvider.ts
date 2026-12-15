/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ChildProcess } from 'child_process';
import {
  findClaudeCode,
  startClaudeCode,
  systemEnv,
  type IClaudeCodeEnv,
} from '../../studioChat/claudeCode';
import type { IAgentProvider, TProviderDone } from './agentProvider';

/**
 * Claude Code, through its own documented commands, as the Studio adds
 * Higgsfield (`higgsfieldMcp.ts`): `claude mcp add --transport http --scope
 * user` puts the server in every session the member starts from now on,
 * `claude mcp remove --scope user` takes it out. Claude Code writes its own
 * settings; FluidEQ never edits them.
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

/** "No MCP server found with name ..." - already out. */
const isAbsent = ({ out }: IRun) => /not found|no mcp server/i.test(out);

const createClaudeCodeProvider = (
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
    put: async ({ url, key }): Promise<TProviderDone> => {
      // Left alone when it already says this address and key at user
      // level: every launch of FluidEQ comes here, and rewriting the
      // member's settings each time for nothing is not ours to do.
      const now = await claude(['mcp', 'get', name]);
      if (
        now.code === 0 &&
        /Scope:\s*User/i.test(now.out) &&
        now.out.includes(`URL: ${url}`) &&
        now.out.includes(`Authorization: Bearer ${key}`)
      ) {
        return { ok: true };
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
          '--header',
          `Authorization: Bearer ${key}`,
        ]);
      let added = await add();
      if (added.code !== 0 && isLocked(added)) {
        added = await add();
      }
      if (added.code === 0) {
        return { ok: true };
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

export default createClaudeCodeProvider;
