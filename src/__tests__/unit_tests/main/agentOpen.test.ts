/*
Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later

@jest-environment node
*/

/**
 * The card's Open on an AI assistant's line: each started the way its maker
 * documents, the app before the terminal, and no Open at all where there is
 * no documented way, or no terminal to start one in.
 */
import { EventEmitter } from 'events';
import type { ChildProcess } from 'child_process';
import path from 'path';
import {
  agentOpener,
  launchAgent,
  type IOpenPlaces,
} from 'main/soundChat/agentProviders/agentOpen';

const BIN = 'C:\\Users\\m\\AppData\\Roaming\\npm';
const HOME = 'C:\\Users\\m';

const places = (
  files: readonly string[],
  schemes: readonly string[] = [],
  platform: NodeJS.Platform = 'win32',
  bin = BIN,
): IOpenPlaces => ({
  platform,
  env: {
    PATH: bin,
    LOCALAPPDATA: path.join(HOME, 'AppData', 'Local'),
    APPDATA: path.join(HOME, 'AppData', 'Roaming'),
  },
  home: HOME,
  isFile: (target) => files.includes(target),
  hasScheme: (scheme) => schemes.includes(scheme),
});

describe('how each assistant is started', () => {
  it('opens the Codex app by its link, and its command line without it', () => {
    expect(agentOpener('codex', places([], ['codex']))).toEqual({
      kind: 'link',
      url: 'codex://threads/new',
    });
    const cli = path.join(BIN, 'codex.cmd');
    expect(agentOpener('codex', places([cli]))).toEqual({
      kind: 'terminal',
      program: cli,
    });
    // Neither: nothing to press.
    expect(agentOpener('codex', places([]))).toBeUndefined();
  });

  it('opens Claude Code by its own link once it has one, else in a terminal', () => {
    expect(agentOpener('claude-code', places([], ['claude-cli']))).toEqual({
      kind: 'link',
      url: 'claude-cli://open',
    });
    const claude = path.join(HOME, '.local', 'bin', 'claude.exe');
    expect(agentOpener('claude-code', places([claude]))).toEqual({
      kind: 'terminal',
      program: claude,
    });
  });

  it("opens VS Code's chat in agent mode, from where its installer put it", () => {
    const code = path.join(
      HOME,
      'AppData',
      'Local',
      'Programs',
      'Microsoft VS Code',
      'bin',
      'code.cmd',
    );
    expect(agentOpener('copilot', places([code]))).toEqual({
      kind: 'program',
      program: code,
      args: ['chat', '--mode', 'agent'],
    });
  });

  it('has no Open for an assistant with no documented way to start it', () => {
    const everything = places(
      [path.join(BIN, 'cursor.cmd')],
      ['cursor', 'windsurf', 'antigravity'],
    );
    expect(agentOpener('cursor', everything)).toBeUndefined();
    expect(agentOpener('windsurf', everything)).toBeUndefined();
    // Antigravity opens by its command line, agy, and there is none here.
    expect(agentOpener('antigravity', everything)).toBeUndefined();
  });

  it('starts a terminal program on Windows only, and never from an odd path', () => {
    expect(
      agentOpener(
        'antigravity',
        places(['/usr/local/bin/agy'], [], 'linux', '/usr/local/bin'),
      ),
    ).toBeUndefined();
    // The control: the same program on Windows has its Open.
    const agy = path.join(BIN, 'agy.cmd');
    expect(agentOpener('antigravity', places([agy]))).toEqual({
      kind: 'terminal',
      program: agy,
    });
    // A % would be read by the command processor as a variable.
    const odd = 'C:\\100%\\bin';
    expect(
      agentOpener(
        'antigravity',
        places([path.join(odd, 'agy.cmd')], [], 'win32', odd),
      ),
    ).toBeUndefined();
  });
});

describe('starting it', () => {
  const started = () => {
    const calls: { program: string; args: string[] }[] = [];
    const start = (program: string, args: string[]) => {
      calls.push({ program, args });
      const child = new EventEmitter() as ChildProcess;
      child.unref = () => undefined;
      queueMicrotask(() => child.emit('spawn'));
      return child;
    };
    return { calls, start };
  };
  const deps = (start: ReturnType<typeof started>['start']) => ({
    platform: 'win32' as const,
    home: HOME,
    comSpec: 'cmd.exe',
    openExternal: async () => undefined,
    start,
  });

  it("gives a terminal program a console of its own with the processor's start", async () => {
    const { calls, start } = started();
    const program = path.join(BIN, 'codex.cmd');
    expect(await launchAgent({ kind: 'terminal', program }, deps(start))).toBe(
      true,
    );
    expect(calls).toEqual([
      {
        program: 'cmd.exe',
        args: ['/d', '/s', '/c', `"start "" /d "${HOME}" "${program}""`],
      },
    ]);
  });

  it('runs a .cmd program through the command processor, quoted', async () => {
    const { calls, start } = started();
    const code = 'C:\\VS Code\\bin\\code.cmd';
    await launchAgent(
      { kind: 'program', program: code, args: ['chat', '--mode', 'agent'] },
      deps(start),
    );
    expect(calls[0].args[3]).toBe(`""${code}" "chat" "--mode" "agent""`);
  });

  it('says it did not start when the program fails to', async () => {
    const start = () => {
      const child = new EventEmitter() as ChildProcess;
      queueMicrotask(() => child.emit('error', new Error('ENOENT')));
      return child;
    };
    expect(
      await launchAgent({ kind: 'terminal', program: 'x.exe' }, deps(start)),
    ).toBe(false);
    // And a link the system refuses.
    expect(
      await launchAgent(
        { kind: 'link', url: 'codex://threads/new' },
        {
          ...deps(start),
          openExternal: async () => {
            throw new Error('no handler');
          },
        },
      ),
    ).toBe(false);
  });
});
