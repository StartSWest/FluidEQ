/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * @jest-environment node
 *
 * How Claude Code is started where npm left a \`.cmd\` for it, and how much of
 * what it asks the member is shown.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { readStreamLine } from '../../../main/studioChat/chatStream';
import { startClaudeCode } from '../../../main/studioChat/claudeCode';

const describeOnWindows =
  process.platform === 'win32' ? describe : describe.skip;

let root: string;
beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'claude-start-'));
});
afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

/** What a command prints, started in `cwd` with FluidEQ's own starter. */
const printed = (executable: string, cwd: string) =>
  new Promise<string>((resolve, reject) => {
    // As FluidEQ itself runs: a session of Claude Code has it set already.
    const env = Object.fromEntries(
      Object.entries(process.env).filter(
        ([name]) => name.toLowerCase() !== 'nodefaultcurrentdirectoryinexepath',
      ),
    );
    const child = startClaudeCode(executable, [], {
      cwd,
      env: {
        ...env,
        PATH: `${path.join(root, 'programs')};${env.PATH ?? env.Path ?? ''}`,
      },
      stdio: ['ignore', 'pipe', 'ignore'],
      windowsHide: true,
    });
    let out = '';
    child.stdout?.on('data', (chunk: Buffer) => {
      out += chunk.toString('utf8');
    });
    child.once('error', reject);
    child.once('close', () => resolve(out.trim()));
  });

describeOnWindows('a .cmd', () => {
  it('finds its programs on PATH, whatever the folder it works in holds', async () => {
    const programs = path.join(root, 'programs');
    const folder = path.join(root, 'folder');
    fs.mkdirSync(programs);
    fs.mkdirSync(folder);
    fs.writeFileSync(path.join(programs, 'claude.cmd'), '@fluideq-named\r\n');
    fs.writeFileSync(
      path.join(programs, 'fluideq-named.cmd'),
      '@echo on PATH\r\n',
    );
    fs.writeFileSync(
      path.join(folder, 'fluideq-named.cmd'),
      '@echo in the folder\r\n',
    );
    await expect(
      printed(path.join(programs, 'claude.cmd'), folder),
    ).resolves.toBe('on PATH');
  });
});

it('a long command is on its card whole', () => {
  const command = `echo ${'a'.repeat(2_000)} && echo the end`;
  const events = readStreamLine(
    JSON.stringify({
      type: 'control_request',
      request_id: 'r1',
      request: {
        subtype: 'can_use_tool',
        tool_name: 'Bash',
        input: { command },
      },
    }),
  );
  expect(events).toEqual([
    expect.objectContaining({ type: 'permission', detail: command }),
  ]);
});
