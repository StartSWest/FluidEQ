/**
 * @jest-environment node
 */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * An assistant's own files stay on each computer. A merge from a branch that
 * still has them brings them back in silence: `.gitignore` does not stop it.
 */

import { spawnSync } from 'child_process';
import path from 'path';

const ROOT = path.join(__dirname, '..', '..', '..', '..');
const LOCAL = [
  'CLAUDE.md',
  'CLAUDE.local.md',
  'AGENTS.md',
  '.claude',
  '.claude-plugin',
  'devtoolbox',
  'docs/rules',
];

describe('the repository', () => {
  it('tracks none of the files that belong to one computer', () => {
    const { status, stdout } = spawnSync(
      'git',
      ['ls-files', '--', ...LOCAL, 'README.md'],
      { cwd: ROOT, encoding: 'utf8' },
    );
    // README.md is the control: git answered, and about this repository.
    expect({ status, tracked: stdout.trim() }).toEqual({
      status: 0,
      tracked: 'README.md',
    });
  });
});
