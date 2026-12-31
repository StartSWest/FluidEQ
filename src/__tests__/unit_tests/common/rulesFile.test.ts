/**
 * @jest-environment node
 */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Every rule of an area is one the table sends somebody to read: a file that
 * docs/rules/README.md does not name fails here, and so does a row whose file
 * is gone. How one person works with an assistant is theirs and stays out of
 * this public repository.
 */

import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const ROOT = path.join(__dirname, '..', '..', '..', '..');
const RULES = path.join(ROOT, 'docs', 'rules');

const table = fs.readFileSync(path.join(RULES, 'README.md'), 'utf8');
const onDisk = fs
  .readdirSync(RULES)
  .filter((name) => name !== 'README.md')
  .sort();
const named = [
  ...new Set(
    [...table.matchAll(/`([a-z0-9-]+\.md)`/g)].map(([, name]) => name),
  ),
].sort();

describe('docs/rules', () => {
  it('has every file in its table, and none that is not there', () => {
    expect(onDisk.length).toBeGreaterThan(0);
    expect(named).toEqual(onDisk);
  });

  it('leaves the assistants’ own files to each computer', () => {
    const { status, stdout } = spawnSync(
      'git',
      ['ls-files', 'CLAUDE.md', 'CLAUDE.local.md', 'AGENTS.md', 'README.md'],
      { cwd: ROOT, encoding: 'utf8' },
    );
    // README.md is the control: git answered, and about this repository.
    expect({ status, tracked: stdout.trim() }).toEqual({
      status: 0,
      tracked: 'README.md',
    });
  });
});
