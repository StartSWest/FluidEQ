---
name: engine-build
description: "Building and testing native/ without touching anybody's audio."
---

# Building and testing native code

The machine you build on is somebody's listening room. Two ways a native
session has made its audio stutter: every full build changes
`native/.build/bin/FluidEQ-Engine.dll`, the app offers it as an engine update,
and accepting it restarts Windows audio (three times in two minutes once, one of
them a deliberate mutation build that ran as the engine for 90 s); and compiles
load the CPU. `docs/rules/engine-native.md` holds the project's native rules.

## Iterate on test targets, in a folder of their own

```bat
<this skill's folder>\scripts\native-target.cmd --check
<this skill's folder>\scripts\native-target.cmd <checkout> <scratch>\<task>-native <target> [<target>...]
```

`<scratch>` is a `_claude-scratch` folder beside the main checkout, outside the
repository. It finds Visual Studio with vswhere, configures once (Ninja, Release, the same
flags as the DSP receipts) and builds only the named targets. It refuses a
checkout's own `native\.build`. Start it below normal priority and check
`heavy-jobs` first (one heavy job on the machine). Target names are in
`native/**/CMakeLists.txt` (`add_executable(fluideq-...-test`), and ctest's
names in `ctest --show-only=json-v1` inside the build folder.

ONE full `build-native-dsp.ts` (`pnpm build:native-dsp`) at the very end, and
tell the user one engine update is coming. Never in a checkout whose app is open.

## Run every native test under saferun

A crashing test binary reaches the just-in-time debugger and puts "Choose
Just-In-Time Debugger" on the user's screen. Never run a test bare and never
`ctest` itself:

```bat
<scratch>\tools\saferun.exe <test.exe> [args]
<scratch>\tools\saferun.exe --tree <script or tool that starts other processes>
```

If `saferun.exe` is missing, build it once: `scripts\build-saferun.cmd` (also
builds `crash-control.exe`, which crashes only under a debugger: run it under
saferun to prove the launcher before trusting it). For a whole build, list the
tests with `ctest --show-only=json-v1` and run each through saferun with its
WORKING_DIRECTORY and ENVIRONMENT. A ctest left running after a session ends
records every later test as never run (`Command: ""` in
`Testing/Temporary/LastTest.log`); read that file, not the console.

## Rules a change has to keep

- **Formats pinned on both sides change together, in the same commit, with the
  test on each side**: the status file (`status_test.cpp` + `engineHealth.test.ts`),
  the config text the app writes (`config_test.cpp`), the DSP chain wire
  (`dsp_chain_test.cpp` freezes a line the real encoder wrote; bumping
  `FEQ_CHAIN_PARAM_LEAD` moves every index after it, so regenerate that line),
  the programme text (`leveling_board_test.cpp` + `songProgramme.test.ts`), the
  Room's featured-room fixture (`room`). A layout the two sides disagree on does
  not fail loudly: it decodes a Q as a threshold and still sounds like music.
- **Raise the engine's minor version** (`native/system-apo/src/engine.rc`)
  whenever the app starts depending on something new from the engine, and move
  the matching `ENGINE_*_SINCE` constant with it (`engineVersion.test.ts` holds
  them together); strip for older engines what they would refuse.
- **Reproducible**: nothing per-build reaches the engine or the DSP core
  (`__DATE__`, `__TIME__`, a git revision, an absolute path); `/Brepro` is on; a
  lambda deleter in an anonymous namespace leaks the source path as `?A0x<hash>`
  (`repro_test.cpp`). Otherwise every release offers an engine update nobody
  needed.
- **The setup helper carries the SHA-256 of every DLL it installs**; a DLL
  rebuilt without its helper is refused. The full build script builds both.
- **No polling, no sleeps**: the DLL waits on `FindFirstChangeNotification`,
  the host's threads on doorbells, the helper on the service control manager
  (`wait-on-events`).
- **Measured at all eight shared-mode rates** (44.1 to 384 kHz,
  `rate_sweep_test.cpp`): a coefficient that assumed one rate passes every
  48 kHz test and is heard only on somebody's 96 kHz DAC.
- Every DLL test serves the owner pipe (`OwnerPipe` in `dll_test_support.h`);
  without it the engine only ever passes sound through.
- Never run a script that installs the engine or restarts audio to test it
  (`heavy-jobs`); test its decision as a pure function.

## Verify a native commit from a clean export

A commit touching `native/` gets a native build of a fresh export, not just the
TypeScript checks: `git archive <rev> | tar -x -C <new empty folder>`, generate
`parameters.h` from the export's own table, supply `assets/room`, then build
there. Never unpack over an existing folder (a stale file hid three missing
engine files once). Guard the folder with `if [ -e X ]; then exit 1; fi`.

## Bench the installed engine without building it

Load `C:\Program Files\FluidEQ Engine\FluidEQ-Engine.dll` from a scratch copy,
`FLUIDEQ_ENGINE_ROOT` pointing at a scratch root whose `config\` is a copy of
the real one (`config.txt` = `Include: fluideq-device-<slug>.txt`), a private owner pipe
(`FLUIDEQ_ENGINE_OWNER_PIPE`), `dll_test_support.h` compiled with
`cl /O2 /std:c++20` + `ole32 audiomediatypecrt` + `NOMINMAX`. Count work with
`QueryThreadCycleTime` per `APOProcess`, pinned to a performance and an
efficiency core: a normal-priority bench's wall clock reads preemption as work,
and a hybrid CPU moves threads between core types.

## When a DSP source changed

Any change under `src/common/dsp` or the native build files invalidates the two
audit receipts (`dsp-rack`, "After a change").
