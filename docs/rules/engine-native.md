# The native engine: notifications, statuses, reproducible builds, rates

Part of the project rules (`CLAUDE.md`, at the root). Read it before touching this area; a new rule about it goes here, in the same commit as the code.

- **The DLL waits on `FindFirstChangeNotification`, not a poll.** It is told a
  config changed, never guesses when to check again. That also means a change
  to how `deviceProfiles.ts` lays the config text out is a change to what the
  DLL parses on the other end of that notification: extend
  `native/system-apo/tests/config_test.cpp` in the same commit.

- **`status-{GUID}.json` is the engine telling the app what it is doing.**
  The DLL writes one per output into its root (`status_file.h`) inside
  `LockForProcess` — before any audio passes — and again on every change and
  unlock; `src/main/engineHealth.ts` reads it. The text is pinned on both
  sides (`status_test.cpp`, `engineHealth.test.ts`): a field renamed on one
  side reads as "the engine is not running" on a machine where it is, so
  extend both in the same commit. The notice built on it
  (`EngineTroubleNotice`) calls the engine off only once the live capture
  has heard sound, and only from a read made after that sound — not running
  is the normal state of every output nothing is playing on. And only when
  the installed engine is one that writes statuses at all: the binary
  version in `engine.rc` (1.1 and up; everything before was 1.0.0.0) is what
  the setup helper reports as `dllVersion`, and `engineReportsStatus` checks
  it. A `pnpm dev` started before an engine change keeps the old DLL
  installed while the window takes the new code, and without that check the
  notice called an audibly working engine off. Raise the minor whenever the
  app starts depending on something new from the engine, and move
  `ENGINE_STATUS_SINCE` only with it (`engineVersion.test.ts` holds them
  together).

- **The engine build has to be reproducible, or every release nags.** The
  comparison above is by bytes, and the MSVC linker stamps the time of the
  link into every file unless told not to: two builds of an unchanged tree
  hashed differently, so each release — built afresh — would have offered an
  engine update nobody needed. `/Brepro` in `native/CMakeLists.txt` puts a
  content hash there instead, and three builds from two folders and two
  copies of the tree then came out identical. Nothing that varies per build —
  `__DATE__`, `__TIME__`, a git revision, an absolute path — may reach the
  engine or the DSP core it links; `FEQ_BUILD_REVISION` goes into the host
  alone. `engineUpdate.test.ts` holds both. A path also gets in by name: MSVC
  names an anonymous namespace `?A0x<hash>` from the source file's path, and
  that name lands in the binary wherever a type inside one is kept by its
  type descriptor — a lambda given to `shared_ptr` as its deleter did, and
  the same tree built in two folders differed (2026-10-03). Give such a
  deleter a function pointer or a named type outside the anonymous
  namespace; `repro_test.cpp` (ctest `engine-repro`) fails on any `?A0x`
  name in the built DLL.

- **The setup helper installs only the DLLs it was built beside.** `install`
  copies them from the app's folder, which a per-user install leaves
  writable by anything the user runs, into Program Files for audiodg — so
  `shipped_dlls.cmake` compiles the SHA-256 of the engine and the three
  runtime DLLs into the helper, and `install` reads each through one locked
  handle, refuses any it has no digest for or whose bytes differ, and writes
  the bytes it checked (`digest.h`). A DLL rebuilt without its helper (a lone
  `--target FluidEQ-Engine`) is therefore refused by `install`; the full
  `build-native-dsp.ts` builds both, and copies the runtime DLLs before the
  build so their digests are in it. Sign the DLL someday and the digest has
  to be taken after the signing.

- **The DSP host's threads sleep on doorbells, and the audio callback only
  arms them** (`fluideq/doorbell.h`). The decoder, the voice cleaner's worker
  and telemetry used to sleep 5, 1 and 25 ms and look; now the callback arms
  a doorbell (one atomic store — it still makes no system call) and
  `ring_what_the_block_armed` rings it after the period is handed to the
  device, or after each block of an offline render. A new worker a chain
  stage feeds from the callback gets its ring from `feq_chain_wake_workers`,
  or it sleeps for ever and every block passes dry. Rings are kernel events on
  Windows, not `WaitOnAddress`: MSVC's `notify_one` goes through a table
  ntdll keeps in user mode, which the device thread must not share. A failed
  reopen of the output waits on Windows (`device_watch.h`: endpoints
  arriving or changing state, the default moving, Windows Audio back to
  RUNNING) instead of the 40 Hz retry it was; another program releasing an
  output it held exclusively sends nothing, so that outage ends at the next
  device change. The render loop waits for the device's next period with no
  limit — it called a stream dead after two seconds — and a stream that is
  cut off is reported by its own session (`StreamWatch`, OnSessionDisconnected),
  which raises the reopen; `close` wakes the wait.

- **The EQ and the rack are measured at all eight shared-mode rates** — 44.1,
  48, 88.2, 96, 176.4, 192, 352.8 and 384 kHz (`rate_sweep_test.cpp`). Every
  other measured engine test builds its graph at 48 kHz, so a coefficient or a
  stage that assumed one rate would pass all of them and be heard only on
  somebody's 96 kHz DAC; and 192 kHz is not the ceiling — a 2.0.0 report's
  TOPPING DAC ran the engine at 384 kHz in shared mode. Measured: the same
  −20 dB peak, the same shelf and preamp, and the rack within 0.2 dB across
  all eight. The work grows with the rate: a Bass Punch and Maximizer rack
  took 0.65 ms of each 10 ms block at 48 kHz and 2.9 ms at 384 kHz on a
  performance core of Ivan's i9-14900HX, 5.3 ms at most on an efficiency
  core — the installed DLL on his own config, counted in thread cycles,
  because a normal-priority bench's wall clock reads preemption as work.
