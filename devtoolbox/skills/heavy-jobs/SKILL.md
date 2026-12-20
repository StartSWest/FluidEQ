---
name: heavy-jobs
description: "Builds, test runs, servers, headless browsers and installs on a shared PC."
---

# Heavy jobs on a machine somebody is using

Several sessions often run on one PC beside the owner's own `pnpm dev`.
Together they once filled 64 GB and froze it; four full test suites at once
blue-screened it. A burst of sixteen node processes in Task Manager reads as
runaway servers.

## Before anything heavy

On Windows:

```powershell
powershell -NoProfile -File "<this skill's folder>\scripts\ram-snapshot.ps1"
```

It prints free memory, the biggest processes, counts that include elevated
processes, and every heavy job already running from any session (Jest, webpack,
electron-builder, native compiles, headless Chrome, tsc). On a Mac or Linux,
`memory_pressure` or `free -h`, and `ps aux`.

- Under a quarter free: stop idle processes of your own first; if that is not
  enough, wait for the other job to end (wait on its process, never a timer), or
  tell the user instead of starting.
- Another session's suite, production build, native build or packaging
  running: wait for it. One heavy job at a time on the whole machine.
- Reuse a server already running for the same project instead of a second copy.

## Starting one

Start it below normal priority; every child inherits it.

```bash
cmd //c "start /belownormal /wait /b node <main checkout>/node_modules/jest/bin/jest.js ..."   # Windows
nice -n 10 node ...                                                                            # Mac, Linux
```

```js
os.setPriority(0, os.constants.priority.PRIORITY_BELOW_NORMAL); // first line of a node script
```

Launch tools by their ABSOLUTE path so a stop filtered on the path catches the
parent too (a relative `node node_modules/jest/...` left a parent that respawned
its workers). Read the job's own log or JSON for the verdict: wrapper exit codes
(`cmd /c start /wait`, `pnpm --dir`) have reported success over a crash.

## Stopping

Keep a list of every server and process you started (harness and preview
servers, background shells, test runs, builds, watchers, headless browsers).
Stop each as soon as its job is done and before ending your turn; when you end a
turn with something still running, say what and why. Only ever stop what is
yours: never the user's apps, their `pnpm dev`, or another session's process.

## Never run

- **A FluidEQ window**, in any form: `pnpm dev`, a second instance, the built
  program. Ask the user to open it, then probe the one they opened
  (`look-at-ui`).
- **A script any branch of which changes the machine** (an install into Program
  Files, an audio service restart, a registry write), even pointed at a scratch
  folder: Windows rewrites `ProgramFiles` in every new process, so an override
  never arrived and the engine got installed and Windows audio restarted on a
  real PC. Split the decision into a module and test it as a pure function.
- **A native test bare.** A crash reaches the just-in-time debugger on the
  user's screen; run it under saferun (`engine-build`).
- **A real-GPU headless capture while the user works.** The scene engine steps
  the picture down when frames run over budget, and the blur read as a broken
  engine. Use software GL (`look-at-ui`'s `shot.mjs`).
- **Screen captures of fixed rectangles.** Capture the app's own pages over
  DevTools; any OS-level grab must re-read FluidEQ's window rectangle right
  before and skip when it is minimised.
- **A background helper, watcher or scheduled task as a solution.** Plain,
  inspectable setups only.
- **Python**, in any form. Port what is needed to TypeScript or Node.
