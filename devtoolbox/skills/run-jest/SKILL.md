---
name: run-jest
description: "Running any FluidEQ test."
---

# Running Jest

Tests come after the user has seen and approved the change, never in the middle
of a request they are waiting on. Type-check and lint as you go; on their yes,
run the tests the change touches. Nothing is committed with the suite
unexamined: the rule is the order, not skipping it.

`$MAIN` is the main checkout and `$SCRATCH` a folder outside the repository:

```bash
MAIN=$(git worktree list --porcelain | sed -n '1s/^worktree //p'); SCRATCH=$MAIN/../_claude-scratch
```

## While working: named files, one worker

```bash
cd <a checkout with an install>
node "$MAIN/node_modules/jest/bin/jest.js" --maxWorkers=1 --forceExit --runTestsByPath \
  src/__tests__/unit_tests/common/fooBar.test.ts src/__tests__/unit_tests/renderer/Baz.test.tsx
```

- `node .../jest/bin/jest.js`, never `pnpm test` / `pnpm exec jest` on Windows:
  those have exited 255 with no output.
- Name the files. Never the whole suite, never half the cores (16 processes on
  a 32-thread machine; a pattern like `(graph|Chart)` matched almost every path
  and ran 1,229 suites). `--runTestsByPath` because a Windows path given as a
  pattern matches nothing (its backslashes are escapes).
- Array flags take `=`: `--testPathIgnorePatterns=zzmutants`, and end options
  with `--` before patterns, or every following word becomes an ignore pattern
  and you run the whole suite minus your tests.
- `--forceExit` on a single file: a suite leaving a handle open never exits
  (one sat 16 minutes after passing).
- Jest needs a build in `release/app/dist` (`docs/rules/build-and-package.md`).

## From a worktree without its own install

```bash
node <this skill's folder>/scripts/jest-config-for.cjs <worktree> "$SCRATCH/<task>/jest.config.cjs"
node "$MAIN/node_modules/jest/bin/jest.js" --config "$SCRATCH/<task>/jest.config.cjs" \
  --maxWorkers=1 --forceExit --runTestsByPath <test files>
```

The config spreads the worktree's own `jest.config.js`, points
`<rootDir>/node_modules/...` mappings at main's install and drops the build
check when the worktree has no `release/app/dist`. Packages resolve by walking
up to main's `node_modules`. Stale suites under a worktree's copied `.claude/`
are not real failures; count them out.

## Reading the result

- The summary line (`Tests: … passed, … failed`) and `● ` failure blocks, never
  a wrapper's exit code (`cmd /c start /wait` reported 0 over a crash).
- A test that timed out under load: re-run it alone before believing it.
- A case that prints an error or warning it did not expect fails (the console
  guard): read the printed message, it is usually the bug.

## The full suite, once, after the change is approved

One at a time on the machine (`heavy-jobs` first; never beside another session's
suite, build or harness server), about two hours:

```bash
cd <checkout with an install>
node node_modules/jest/bin/jest.js --listTests > "$SCRATCH/suite/list.txt"
cmd //c "start /belownormal /wait /b node <this skill's folder>/scripts/run-tests-one-worker.cjs <list.txt> <result.json>"
# cut off? continue with only what never passed:
node <this skill's folder>/scripts/run-tests-one-worker.cjs <list> <new json> --resume <previous json>
```

One recycled worker (1.5 GB limit): plain `--runInBand` crashed twice after 6
and 415 files, and sixteen workers froze the machine. Where several sessions
work on one machine, only the coordinator runs it, once per batch of landed
work and only when that batch makes it worth it; a working session never runs
it. A working session makes its change and runs the test files that change
touches, each new test with one control that shows it can fail: suites run
again and again and twenty-mutation sweeps filled the machine and spent the
subscription in two days (2026-12-17).

The session that lands others' work never re-runs a hand-off's tests before
landing it: the working session already ran them, and re-running each one on a
loaded machine turned every landing into 5-15 minutes and queued the rest
behind it. It checks that the change applies and type-checks, lands it, and
leaves the tests to that one run.

## Writing tests

See `prove-tests`: a test that has never failed proves nothing, and a harness
mock is not a test of main.
