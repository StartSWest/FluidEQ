/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { spawn, type ChildProcess, type SpawnOptions } from 'child_process';
import path from 'path';
import type { TAgentProviderId } from '../../../common/soundChat/agentProviders';
import {
  findClaudeCode,
  type IClaudeCodeEnv,
} from '../../studioChat/claudeCode';

/**
 * The "Open" on an AI assistant's line of the "Use your own AI" card: the
 * assistant started on a new conversation, the way its maker documents it
 * (checked 2026-12-15), so the member does by one press what they would do
 * by hand (Ivan, 2026-12-15: "how I use codex for example?").
 *
 * - Codex: the Codex app's link `codex://threads/new`, "a new local chat"
 *   (learn.chatgpt.com/docs/reference/commands). Without the app, its
 *   command line, `codex`, in a terminal.
 * - Claude Code: its own link `claude-cli://open`, which opens a terminal on
 *   a new session (code.claude.com/docs/en/deep-links). Claude Code
 *   registers that link the first time it is used; before that, `claude`
 *   in a terminal.
 * - Copilot: `code chat --mode agent`, VS Code's own command for its chat
 *   in agent mode (code.visualstudio.com/docs/configure/command-line), VS
 *   Code's own install first. Without VS Code, the Copilot CLI's
 *   `copilot` in a terminal.
 * - Antigravity: its command line, `agy`, in a terminal; without it, the
 *   app by the `antigravity` command its installer puts on the PATH.
 * - Cursor: the app, by its `cursor` command; Windsurf: the app, by its
 *   `windsurf` command. Neither's chat opens from outside, so the app does
 *   (as FluidWallpapers', 2026-12-16).
 *
 * Nothing is offered that was not found first: a button that does nothing
 * is worse than none. Nor is a program that lives in a terminal off
 * Windows, where no terminal is the system's own to start.
 */

export type TAgentOpener =
  | { kind: 'link'; url: string }
  /** A program with a window of its own. */
  | { kind: 'program'; program: string; args: readonly string[] }
  /** A program that lives in a terminal, started in a new one. */
  | { kind: 'terminal'; program: string };

export interface IOpenPlaces extends IClaudeCodeEnv {
  /** Whether a program on the computer answers links of this scheme. */
  hasScheme(scheme: string): boolean;
}

/**
 * A path the command processor reads as written once quoted: `%` would
 * expand a variable and `"` end the quotes. No installer puts either in a
 * folder name; a path that has one is not started.
 */
const isPlainPath = (target: string) => !/["%]/.test(target);

/**
 * A program at the places its installers use, then on the member's PATH:
 * a `code` on the PATH may be Cursor's, which its installer can put there,
 * so VS Code's own install comes first (FluidWallpapers found it,
 * 2026-12-16).
 */
const findProgram = (
  { platform, env, isFile }: IOpenPlaces,
  name: string,
  installed: readonly string[] = [],
): string | undefined => {
  const windows = platform === 'win32';
  // npm and pnpm leave a `.cmd`; standalone installers an `.exe`.
  const names = windows ? [`${name}.cmd`, `${name}.exe`] : [name];
  const onPath = (env.PATH ?? env.Path ?? '')
    .split(windows ? ';' : ':')
    .filter(Boolean)
    .flatMap((dir) => names.map((file) => path.join(dir, file)));
  return [...installed, ...onPath].find(
    (target) => isFile(target) && isPlainPath(target),
  );
};

/** Where VS Code's own installers put its `code` command. */
const vsCodeCommands = ({ platform, env }: IOpenPlaces): string[] => {
  if (platform === 'win32') {
    return [
      ...(env.LOCALAPPDATA
        ? [
            path.join(
              env.LOCALAPPDATA,
              'Programs',
              'Microsoft VS Code',
              'bin',
              'code.cmd',
            ),
          ]
        : []),
      ...(env.ProgramFiles
        ? [path.join(env.ProgramFiles, 'Microsoft VS Code', 'bin', 'code.cmd')]
        : []),
    ];
  }
  return platform === 'darwin'
    ? ['/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code']
    : ['/usr/bin/code', '/snap/bin/code'];
};

/** Where Cursor's installer puts its `cursor` command on Windows. */
const cursorCommands = ({ platform, env }: IOpenPlaces): string[] =>
  platform === 'win32' && env.LOCALAPPDATA
    ? [
        path.join(
          env.LOCALAPPDATA,
          'Programs',
          'cursor',
          'resources',
          'app',
          'bin',
          'cursor.cmd',
        ),
      ]
    : [];

/** An app, by the command its installer gives it: no arguments. */
const asApp = (program: string | undefined): TAgentOpener | undefined =>
  program ? { kind: 'program', program, args: [] } : undefined;

/** A terminal program, where a terminal can be started for it. */
const inTerminal = (
  places: IOpenPlaces,
  program: string | undefined,
): TAgentOpener | undefined =>
  program && places.platform === 'win32'
    ? { kind: 'terminal', program }
    : undefined;

export const agentOpener = (
  id: TAgentProviderId,
  places: IOpenPlaces,
): TAgentOpener | undefined => {
  switch (id) {
    case 'codex':
      return places.hasScheme('codex')
        ? { kind: 'link', url: 'codex://threads/new' }
        : inTerminal(places, findProgram(places, 'codex'));
    case 'claude-code': {
      if (places.hasScheme('claude-cli')) {
        return { kind: 'link', url: 'claude-cli://open' };
      }
      const claude = findClaudeCode(places);
      return inTerminal(
        places,
        claude && isPlainPath(claude) ? claude : undefined,
      );
    }
    case 'copilot': {
      const code = findProgram(places, 'code', vsCodeCommands(places));
      return code
        ? { kind: 'program', program: code, args: ['chat', '--mode', 'agent'] }
        : inTerminal(places, findProgram(places, 'copilot'));
    }
    case 'antigravity':
      return (
        inTerminal(places, findProgram(places, 'agy')) ??
        asApp(findProgram(places, 'antigravity'))
      );
    // Neither Cursor's nor Windsurf's chat opens from outside: their app
    // does, and the member's next press is its chat.
    case 'cursor':
      return asApp(findProgram(places, 'cursor', cursorCommands(places)));
    case 'windsurf':
      return asApp(findProgram(places, 'windsurf'));
    default:
      return undefined;
  }
};

export interface ILaunchDeps {
  platform: NodeJS.Platform;
  /** The folder a terminal opens in: the member's own. */
  home: string;
  comSpec: string;
  openExternal(url: string): Promise<void>;
  start(program: string, args: string[], options: SpawnOptions): ChildProcess;
}

/** Started on its own: FluidEQ neither waits for it nor keeps it. */
const LOOSE: SpawnOptions = {
  detached: true,
  stdio: 'ignore',
  windowsHide: true,
  windowsVerbatimArguments: true,
};

/**
 * Whether it started. A link is the system's to open; a program is only
 * known to have started once it has (its `spawn` event), never by a clock.
 */
export const launchAgent = async (
  opener: TAgentOpener,
  { platform, home, comSpec, openExternal, start }: ILaunchDeps,
): Promise<boolean> => {
  if (opener.kind === 'link') {
    try {
      await openExternal(opener.url);
      return true;
    } catch {
      return false;
    }
  }
  const started = (child: ChildProcess) =>
    new Promise<boolean>((resolve) => {
      child.once('spawn', () => {
        child.unref();
        resolve(true);
      });
      child.once('error', () => resolve(false));
    });
  const quoted = (parts: readonly string[]) =>
    parts.map((part) => `"${part}"`).join(' ');
  if (opener.kind === 'terminal') {
    // The command processor's own `start` gives the program a console
    // window of its own, which Windows hosts in the member's default
    // terminal; started from FluidEQ directly it would have none to read
    // the member's typing from. The empty first quotes are the window's
    // title, which `start` would otherwise take the path for.
    return started(
      start(
        comSpec,
        [
          '/d',
          '/s',
          '/c',
          `"start "" /d ${quoted([home])} ${quoted([opener.program])}"`,
        ],
        { ...LOOSE, cwd: home },
      ),
    );
  }
  // A `.cmd` only the command processor runs: every argument is FluidEQ's
  // own, quoted for it.
  if (platform === 'win32' && /\.cmd$/i.test(opener.program)) {
    return started(
      start(
        comSpec,
        ['/d', '/s', '/c', `"${quoted([opener.program, ...opener.args])}"`],
        { ...LOOSE, cwd: home },
      ),
    );
  }
  return started(
    start(opener.program, [...opener.args], {
      ...LOOSE,
      windowsVerbatimArguments: false,
      cwd: home,
    }),
  );
};

export const systemLaunch = (
  openExternal: (url: string) => Promise<void>,
  home: string,
): ILaunchDeps => ({
  platform: process.platform,
  home,
  comSpec: process.env.ComSpec ?? 'cmd.exe',
  openExternal,
  start: spawn,
});
