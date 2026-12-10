#!/usr/bin/env node
// Proves a test guards something: breaks one rule at a time in a COPY of the
// module and requires a named test failure for each. The real file is never
// touched, so nothing reloads in a running app (a renderer save hot-reloads it,
// a src/main or src/common save restarts main).
//
//   node mutate.cjs <spec.json>
//
// spec: {
//   "repo": "<checkout>",                          // whose module and test run (default: this one)
//   "module": "src/common/sceneVersionNote.ts",     // the file to break, relative to repo
//   "test": "src/__tests__/unit_tests/common/sceneVersionNote.test.ts",
//   "mapAs": "^(.*[\\\\/])?sceneVersionNote$",      // optional: specifiers to redirect (default: by basename)
//   "breaks": [ { "name": "a later version only", "from": "version > held", "to": "version >= held" } ]
// }
//
// How: the copy lives under <scratch>/mutants/<name>/ (lib/places.cjs) with
// its own relative imports rewritten to the originals' absolute paths; a
// scratch Jest config (the run-jest skill's jest-config-for.cjs) maps every
// import of the module to the copy, ts-jest without type diagnostics, so a
// break that does not change behaviour cannot read as caught. The UNCHANGED
// copy runs first: if that control fails the redirect is wrong and every
// "catch" would be fake, so the run stops. Then each break: CAUGHT needs a
// failing test name; NO-RUN means the suite did not start (fix the break so
// it still compiles: keep every variable used). One Jest at a time, one
// worker, below normal priority, output buffer large enough that a failure
// line is never cut off.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const {
  writeJestConfig,
} = require('../../run-jest/scripts/jest-config-for.cjs');
const { mainCheckout, scratch } = require('../../../lib/places.cjs');

os.setPriority(0, os.constants.priority.PRIORITY_BELOW_NORMAL);
const specFile = process.argv[2];
if (!specFile) {
  console.error('usage: node mutate.cjs <spec.json>');
  process.exit(2);
}
const spec = JSON.parse(fs.readFileSync(specFile, 'utf8'));
const repo = path.resolve(spec.repo || process.cwd());
const modulePath = path.join(repo, spec.module);
const testPath = path.join(repo, spec.test);
const ext = path.extname(modulePath);
const base = path.basename(modulePath, ext);
const name = `${base}-${Date.now()}`;
const work = path.join(scratch(), 'mutants', name);
const mutant = path.join(work, `${base}${ext}`);
const configFile = path.join(work, 'jest.config.cjs');
const modulesFrom = fs.existsSync(path.join(repo, 'node_modules'))
  ? repo
  : mainCheckout();
const jestBin = path.join(modulesFrom, 'node_modules/jest/bin/jest.js');

const original = fs.readFileSync(modulePath, 'utf8');
// Relative imports in the copy point back at the real neighbours.
const dir = path.dirname(modulePath).replace(/\\/g, '/');
const rewire = (source) =>
  source.replace(
    /(from\s+|import\s*\(\s*|require\(\s*)(['"])(\.\.?\/[^'"]+)\2/g,
    (whole, lead, quote, rel) => {
      return `${lead}${quote}${path.posix.join(dir, rel)}${quote}`;
    },
  );

fs.mkdirSync(work, { recursive: true });
const mapAs =
  spec.mapAs || `^(.*[\\\\/])?${base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`;
writeJestConfig({
  repo,
  out: configFile,
  modulesFrom,
  diagnostics: false,
  mapper: { [mapAs]: mutant.replace(/\\/g, '/') },
});

const runOnce = (label, source) => {
  const temp = `${mutant}.tmp`;
  fs.writeFileSync(temp, rewire(source));
  fs.renameSync(temp, mutant);
  const run = spawnSync(
    process.execPath,
    // --runTestsByPath: a Windows path given as a pattern matches nothing (its backslashes are escapes).
    [
      jestBin,
      '--config',
      configFile,
      '--maxWorkers=1',
      '--forceExit',
      '--colors=false',
      '--runTestsByPath',
      testPath,
    ],
    { cwd: repo, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 },
  );
  const out = `${run.stdout}\n${run.stderr}`;
  const summary = (out.match(/^Tests:.*$/m) || ['Tests: (no summary)'])[0];
  const failedNames = out
    .split('\n')
    .filter((l) => /^\s+(✕|×)\s/.test(l))
    .map((l) => l.trim());
  const didNotRun = /Test suite failed to run/.test(out);
  return { status: run.status, summary, failedNames, didNotRun, out };
};

let exit = 0;
try {
  const control = runOnce('control', original);
  if (control.status !== 0) {
    console.error(
      `CONTROL FAILED: the unchanged copy does not pass, so the redirect is wrong (${control.summary})`,
    );
    console.error(control.out.split('\n').slice(0, 40).join('\n'));
    exit = 3;
  } else {
    console.log(`control passes (${control.summary})`);
    for (const brk of spec.breaks) {
      const label = brk.name || brk.from.slice(0, 50);
      const at = original.indexOf(brk.from);
      if (at < 0 || original.indexOf(brk.from, at + 1) >= 0) {
        console.log(
          `SKIPPED ${label}: "from" must occur exactly once in the module`,
        );
        exit = Math.max(exit, 1);
        continue;
      }
      const result = runOnce(label, original.replace(brk.from, brk.to));
      if (result.didNotRun) {
        console.log(
          `NO-RUN  ${label}: the suite did not start; rewrite the break so it still compiles`,
        );
        exit = Math.max(exit, 1);
      } else if (result.status === 0) {
        console.log(
          `SURVIVED ${label} (${result.summary}) - a missing case, or a second guard elsewhere`,
        );
        exit = Math.max(exit, 1);
      } else if (result.failedNames.length) {
        console.log(
          `CAUGHT  ${label}: ${result.failedNames.slice(0, 3).join(' | ')}`,
        );
      } else {
        console.log(
          `UNCLEAR ${label}: failed without a named test (${result.summary})`,
        );
        exit = Math.max(exit, 1);
      }
    }
  }
} finally {
  // The copy and its config are scratch; nothing in the checkout was written.
  for (const f of fs.readdirSync(work)) fs.unlinkSync(path.join(work, f));
  fs.rmdirSync(work);
  try {
    fs.rmdirSync(path.dirname(work)); // only succeeds when no other mutant run is using it
  } catch {
    // Another run's copy is still there; leave the folder to it.
  }
}
process.exit(exit);
