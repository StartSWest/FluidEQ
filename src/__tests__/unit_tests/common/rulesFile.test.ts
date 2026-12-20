/**
 * @jest-environment node
 */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The rules file stays small, and points at every rule it no longer holds.
 *
 * Each Claude session reads CLAUDE.md whole before its first word. It grew one
 * reasonable paragraph at a time to 142 KB, and a session measured on
 * 2026-12-10 spent about 45,000 tokens on it whatever it had been asked; what
 * was specific to one area moved to docs/rules. This is what keeps it there:
 * a rule appended to the wrong file fails here, and so does one filed where
 * nothing sends anybody to read it.
 */

import fs from 'fs';
import path from 'path';

const ROOT = path.join(__dirname, '..', '..', '..', '..');
const RULES = path.join(ROOT, 'docs', 'rules');
const MOST_BYTES = 16 * 1024;

const rulesFile = fs.readFileSync(path.join(ROOT, 'CLAUDE.md'));
const onDisk = fs.readdirSync(RULES).sort();
const named = [
  ...new Set(
    [...rulesFile.toString('utf8').matchAll(/`([a-z0-9-]+\.md)`/g)].map(
      ([, name]) => name,
    ),
  ),
].sort();

describe('CLAUDE.md', () => {
  it('is small enough to be read by every session', () => {
    expect(rulesFile.length).toBeLessThan(MOST_BYTES);
  });

  it('names every file in docs/rules, and none that is not there', () => {
    expect(onDisk.length).toBeGreaterThan(0);
    expect(named).toEqual(onDisk);
  });
});
