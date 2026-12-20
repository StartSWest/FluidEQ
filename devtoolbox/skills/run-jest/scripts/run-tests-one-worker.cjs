#!/usr/bin/env node
// The full suite: the listed test files in ONE recycled worker, below
// normal priority. The list is too long for a Windows command line, so it goes
// to runCLI directly. One worker because a burst of sixteen node processes is
// what froze a 64 GB machine (2026-11-08); recycled at 1.5 GB because one
// process holding every test environment for the whole run crashed twice.
//
//   cd <checkout>
//   node node_modules/jest/bin/jest.js --listTests > <list file>
//   node run-tests-one-worker.cjs <list file> <json out> [--resume <previous json>]
//
// --resume skips every file the previous run's JSON shows as passed, so a run
// that was cut off goes on with only what never passed. Read the JSON's
// numFailedTestSuites and each testResults[].message, never only this exit code.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');

os.setPriority(0, os.constants.priority.PRIORITY_BELOW_NORMAL);
const args = process.argv.slice(2);
const resumeAt = args.indexOf('--resume');
const previous = resumeAt >= 0 ? args[resumeAt + 1] : null;
const [listFile, outFile] = args.filter(
  // Not the value after --resume. Without --resume, resumeAt is -1 and
  // `i !== resumeAt + 1` threw away the list file itself (index 0).
  (a, i) => !a.startsWith('--') && !(resumeAt >= 0 && i === resumeAt + 1),
);
if (!listFile || !outFile) {
  console.error(
    'usage: node run-tests-one-worker.cjs <list file> <json out> [--resume <previous json>]',
  );
  process.exit(2);
}
let files = fs
  .readFileSync(listFile, 'utf8')
  .split(/\r?\n/)
  .filter(Boolean)
  .map((file) => path.resolve(file));
if (previous) {
  const passed = new Set(
    JSON.parse(fs.readFileSync(previous, 'utf8'))
      .testResults.filter((r) => r.status === 'passed')
      .map((r) => path.resolve(r.name).toLowerCase()),
  );
  const before = files.length;
  files = files.filter((f) => !passed.has(f.toLowerCase()));
  console.log(
    `resuming: ${before - files.length} files already passed, ${files.length} to run`,
  );
}
const { runCLI } = require(path.resolve('node_modules/jest'));

runCLI(
  {
    _: files,
    $0: 'jest',
    maxWorkers: 1,
    workerIdleMemoryLimit: '1536MB',
    runTestsByPath: true,
    json: true,
    outputFile: outFile,
  },
  [process.cwd()],
).then(({ results }) => {
  console.log(
    `suites: ${results.numPassedTestSuites} passed, ${results.numFailedTestSuites} failed, ${results.numRuntimeErrorTestSuites} could not run; tests: ${results.numPassedTests} passed, ${results.numFailedTests} failed`,
  );
  process.exitCode = results.success ? 0 : 1;
});
