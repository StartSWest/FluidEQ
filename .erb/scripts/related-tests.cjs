/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The tests a commit's own files reach, run before the commit goes in
 * (lint-staged hands this the staged files). Ivan, 2026-11-30: commits were
 * pushed with no test run at all, and every one of them came back as a
 * failed run on GitHub; but nobody should have to run the suite by hand to
 * commit. So each commit runs only what its files touch, one worker at
 * below-normal priority, and a failing test keeps the commit out. The whole
 * suite stays the coordinator's, once, after the work.
 *
 *   node .erb/scripts/related-tests.cjs <file>...
 */

const { spawnSync } = require('child_process');
const os = require('os');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const SOURCE = path.join(ROOT, 'src') + path.sep;
const JEST = path.join(ROOT, 'node_modules', 'jest', 'bin', 'jest.js');

/**
 * Imported by nearly every module, so the tests they reach are the whole
 * suite: a translation commit would run all of it, which is the full run's
 * job and not a commit's.
 */
const EVERYWHERE = [path.join(SOURCE, 'common', 'i18n') + path.sep];

/**
 * Past this many test files the commit touched something everything leans
 * on, and the run would be the suite in all but name: it is left to the
 * full run, and the commit says so instead of holding the hand for minutes.
 */
const MOST_FILES = 80;

const say = (line) => process.stdout.write(`related tests: ${line}\n`);

const files = process.argv
  .slice(2)
  .map((file) => path.resolve(ROOT, file))
  .filter((file) => /\.tsx?$/.test(file))
  .filter((file) => file.startsWith(SOURCE))
  .filter((file) => !EVERYWHERE.some((root) => file.startsWith(root)));

if (files.length === 0) {
  process.exit(0);
}

// Inherited by Jest and every worker it starts: the machine stays usable
// while a commit is checked.
try {
  os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
} catch (error) {
  say(`could not lower the priority (${String(error)}); running as is`);
}

const listed = spawnSync(
  process.execPath,
  [JEST, '--listTests', '--findRelatedTests', ...files],
  { cwd: ROOT, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 },
);
if (listed.status !== 0) {
  process.stderr.write(listed.stderr);
  say('Jest could not list the tests these files reach.');
  process.exit(1);
}
const tests = listed.stdout.split(/\r?\n/).filter((line) => line.trim());

if (tests.length === 0) {
  say('no test reaches these files.');
  process.exit(0);
}
if (tests.length > MOST_FILES) {
  say(
    `${tests.length} test files reach these files; that is the full run's job, not this commit's.`,
  );
  process.exit(0);
}

say(`${tests.length} test file(s), one worker.`);
const ran = spawnSync(
  process.execPath,
  [
    JEST,
    '--findRelatedTests',
    '--passWithNoTests',
    '--maxWorkers=1',
    ...files,
  ],
  { cwd: ROOT, stdio: 'inherit' },
);
process.exit(ran.status === null ? 1 : ran.status);
