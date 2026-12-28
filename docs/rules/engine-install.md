# The engine inside Windows: where it lives, its folders, its setup helper, quitting

Part of the project rules (`CLAUDE.md`, at the root). Read it before touching this area; a new rule about it goes here, in the same commit as the code.

- **The engine DLL has to live outside the user profile.** `audiodg.exe` runs
  as LOCAL SERVICE, which has no read access anywhere under a user's own
  profile. A DLL installed to `%ProgramFiles%\FluidEQ Engine` is where LOCAL
  SERVICE can actually open it; anywhere under `C:\Users\...` and the effect
  attaches cleanly, reports success, and never makes a sound — silently,
  because loading a DLL the process cannot read fails the same way as no
  effect being registered at all.

- **An `FxProperties` edit needs both `Audiosrv` and `AudioEndpointBuilder`
  restarted before it takes effect.** Windows reads an endpoint's effect list
  once and holds it, so a registry write with nothing after it changes what is
  on disk and not what is playing. The helper's `--restart-audio` restarts
  both services and waits on `NotifyServiceStatusChange`'s own signal that
  each one actually stopped — never a `Sleep` guessing how long that takes,
  which is the timer this project forbids everywhere else too.

- **An administrator may change the values in a device's key, and neither
  add a key to it nor delete one.** Under `MMDevices\Audio` Administrators
  have "set value" and no "create subkey" or "delete". A device whose driver
  registers no effects has no `FxProperties` at all, so from 2.6 every attach
  to such a microphone failed with "Access denied (5)" (a HyperX QuadCast S,
  issue 114) — and never on a PC where every device already has the key, which
  is why nobody here saw it. `effects_key.cpp` makes the missing key, and only
  a missing one, with `SeRestorePrivilege` and `REG_OPTION_BACKUP_RESTORE`:
  no owner and no permission of the device changes, where Equalizer APO takes
  the device over for good. The attach notes it (`backup\<guid>.made-key`) and
  the detach deletes the key if nothing is left in it, by the same privilege
  and `NtDeleteKey`, since `RegDeleteKeyEx` is refused even then. Its test
  proves all of it only when elevated, and says so when it is not; the Windows
  Sandbox has the same permissions on the same tree, so a made-up device there
  shows the whole of it with a signed helper. Every key is opened relative to
  its device's: `RegCreateKeyEx` given a whole path makes every missing key on
  it, and with this privilege would make up a device Windows no longer has.

- **Never write pids 5, 6 or 7 — only the composite lists, pids 13, 14, 15.**
  5/6/7 are the single-effect `FxProperties` values, and Windows only reads
  them when the composite lists are absent. Writing one directly replaces
  whatever a vendor already registered there instead of adding to it, and the
  vendor's own control panel then reads its registration as gone — silently,
  on somebody else's driver.

- **Quitting FluidEQ turns the engine off; launching turns it back on.** Both
  engines live inside Windows' audio service and keep applying what they last
  read, so an EQ used to outlive the app. `engineQuitReset.ts` now writes the
  "nothing to do" root and deletes the DSP rack on `before-quit`, and on the
  window's `session-end` (Windows sends no `before-quit` at shutdown), after
  sealing the directory in `asyncWriter` so a late write cannot bring the EQ
  back. Two things depend on it: every engine-config write must go through
  `asyncWriter`, or the seal cannot refuse it; and the launch must write the
  state back — the health check's flush does the EQ, and `App.tsx` republishes
  the rack, which the DSP page alone would only send once it was opened. The
  uninstaller does the same to both engines' roots (`NeutraliseEngineConfigs`).
  End task and a crash run none of main's code, so the sound core does the
  same reset when it hears main end (`sound-core.md`). A power cut runs
  nothing at all, so the FluidEQ Engine also refuses to apply anything
  unless FluidEQ is alive: the sound core serves
  `\\.\pipe\FluidEQ-Engine-Owner` from startup (`soundCore/engineLine.ts`,
  awaited before the window exists; main serves it itself only where the
  core cannot run, `engineOwnerPipe.ts`) and the DLL holds one connection to
  it per process (`owner_link.h`); the pipe breaking is the signal, no
  heartbeat. The engine only looks for the pipe again when its config folder
  changes, which is why the app writes `fluideq-owner.txt` there once the
  line is held.
  Every DLL test serves that pipe (`OwnerPipe` in `dll_test_support.h`) — a
  new one that expects processing without it will only ever see pass-through.

- **An app update never replaces the installed engine — the app does, after
  launch.** An update runs setup silently, often with nobody at the machine,
  and a Windows prompt there has no one to answer it, so `installer.nsh`
  leaves both engines alone (the `keep` path). `src/main/engineUpdate.ts`
  compares every DLL beside the setup helper with the installed copies by
  SHA-256 — the version resource cannot tell two builds apart — and
  `EngineUpdateNotice` offers `install --restart-audio`, without
  `--attach-all`, so every output stays as the user left it. `pnpm dev`'s
  `sync-dev-engine` asks the same question of the engine it just compiled.
  A DLL added beside the helper joins the comparison by itself, because
  `install` copies every DLL there.

- **Users write in the engine's `config\` and nowhere else.** The helper
  takes ownership of `%ProgramData%\FluidEQ` and `engine\` (the app creates
  them unelevated when it first asks for the config folder, and an owner can
  rewrite any permission), then: Users read on the root, modify on
  `config\`, append-only on `setup.log`; `backup\`, `apo-off\`,
  `mic-own-off\`, `output-own-off\` and `slots\` read-only to them, because a deleted record left a detach or an uninstall
  nothing to restore somebody's effects from; LOCAL SERVICE modify on the
  root by name, for the statuses and `engine.log` (`acl.h`). Anything the app
  writes outside `config\` fails for a standard user on an installed engine.
  Every elevated write refuses a path through a junction or link
  (`crosses_link` in `fs.h`), and a config is capped where audiodg pays for
  it (`config.h`): past 256 bands or 32 GraphicEQ curves the rest are
  ignored with a note, and a curve of more than 16384 points is refused
  whole, as a curve with any bad point is.

- **The setup helper is a windowed program, not a console one.** Run it from
  an interactive shell without piping or capturing its output and the shell
  returns before a single line prints. `FluidEQ-Engine-Setup.exe status |
Out-String` (or any other capture) is what actually waits for it and shows
  the answer.

- **An engine command is tried three times before anyone is told it failed,
  and Windows — not a clock — decides when the next try runs.** Switching
  engines failed mostly while Windows audio was still restarting from the
  install, and the same step a moment later works. Every elevated helper
  command retries inside its one run (`setup/retry.h`) — retrying from the app
  would put the permission prompt up again — and `status` retries its endpoint
  read the same way. The switch itself retries in main (`engineRetry.ts`).
  Between tries both wait on `settle`, which returns once `Audiosrv` and
  `AudioEndpointBuilder` are no longer pending, as the service control
  manager reports; a stopped service counts as settled, or a disabled one
  would hang the wait. Only the last failure reaches the window, so the
  switch and status requests carry no deadline. Ivan chose this over a fixed
  pause on 2026-09-13; do not add one.

- **The helper's per-output answer is a snapshot, and an output missing
  from it is unknown, not off.** `status` lists every render endpoint the
  machine had when it ran, so a headset connected since is simply absent —
  and read as "not attached" the side panel said NOT ON THIS OUTPUT, in red,
  over an engine processing it perfectly; pressing the card's button only
  looked like a repair because running the helper re-read the list (Ivan's
  Bluetooth headset, 2026-09-24). `engineOnOutput` answers `undefined` for
  an output with no entry, and `useEngineTrouble` asks the helper again on
  every `fluideq-output-changed` — never on mount, where the status store
  already asks.

- **Under the FluidEQ Engine the app never restarts Windows audio by
  itself, and never enables an output by itself.** The engine on the output
  being listened to but not running, which a restart fixes, gets the trouble
  card ("The FluidEQ Engine isn't running on …") and its Restart button,
  and nothing else. It used to be restarted without a press, once a session
  (`useRestartWhenEngineOff`, gone) — and that restart is an elevated run
  of the setup helper, so every change of output to one Windows had built
  before the engine was on it put an administrator prompt up with nobody
  having asked; Ivan took it out on 2026-09-16 evening ("when changing
  output, if the engine is not activated for that output it needs to ask
  the user"). Do not put it back. The
  output Windows plays through, read as not attached, gets the notice and
  its Enable button and nothing else: it used to be enabled without a press
  (one Windows prompt, audio restarted onto it, once per output a session),
  and every change of output and every output unplugged then put an
  administrator prompt up with nobody having asked — Ivan took it out on
  2026-09-16; do not put it back. A declined prompt or a failure leaves the
  notice and its reason; nothing asks again on its own.

- **Every automatic elevated run goes through one gate** (`automaticSetup.ts`,
  created once in main). Four things run the helper with nobody pressing
  anything — Equalizer APO switched off after a switch and again from the
  output list, the install repaired from a status read, and repaired again
  from the window once sound was heard past an engine that never ran — and
  with a private "once" each, two of them reached the same conclusion from
  the same facts seconds apart: two prompts, two audio restarts, for one
  action, and a declined first prompt no defence against the second. The
  gate's rules: nothing automatic starts while another automatic run is in
  flight, and each kind runs once a session, except that `suspend-apo` and
  `restore-apo` undo each other's "once" (a user may switch engines twice in
  one sitting), and that `move-slot` — the slot ladder — may run four times,
  one per rung below the first. The window's own repair goes through
  `REPAIR_FLUID_ENGINE_OUTPUT`, where main decides and the gate refuses; a
  pressed update on `UPDATE_FLUID_ENGINE` is never refused. `suspend-apo`
  fails like
  `--attach-all` (every output refusing), `restore-apo` fails on ANY output
  it could not put back — that record is all that is left of somebody
  else's equaliser — and `uninstall` carries on past a failed restore but
  reports it and never purges the `apo-off\` records then. The DACL reader
  skips inherit-only entries, which say nothing about the folder itself.
