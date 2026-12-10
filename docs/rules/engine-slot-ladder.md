# An engine Windows never creates: the slot ladder, enhancements, repairs

Part of the project rules (`CLAUDE.md`, at the root). Read it before touching this area; a new rule about it goes here, in the same commit as the code.

- **Installed, attached, and never once created by Windows is its own state,
  and the app repairs it.** Two machine-wide things decide whether
  `audiodg.exe` will load this effect at all: `DisableProtectedAudioDG`, and
  the C++ runtime sitting in the engine's own folder (Windows searches there
  and in its own directory, never ours). A feature update, a driver's
  installer or an audio "repair" tool can undo either long after setup, and
  then everything reports healthy — installed, registered, attached on every
  output — while the EQ does nothing, because an effect that is never created
  writes no status and no log. `status` now answers `unsignedAllowed`,
  `runtimeBeside`, `serviceCanWrite` (the engine root's DACL grants write to
  LOCAL SERVICE / Users / Authenticated Users / Everyone, deny entries
  honoured — without it the engine loads into a folder it can neither read a
  configuration from nor write a status to, and passes everything through)
  and `everRan` (engine.log OR any `status-*.json`: a swept `%ProgramData%`
  has no log and has certainly run). The report carries all four.
  `engineLoadRepair.ts` re-runs `install --restart-audio` once a session
  when any of the first three is explicitly false — never on an unknown from
  an older helper, and never on "attached and never ran", because from that
  read a machine Windows has never created the engine on is identical to one
  where setup finished a minute ago and nothing has played; a prompt seconds
  after an install is its own bug. That case is the window's
  (`useRepairWhenEngineNeverRan`): once the live capture has heard sound go
  past an attached engine that wrote nothing — on this output, which is an
  output the engine has never written a status for, whatever it did
  elsewhere — it asks main (`REPAIR_FLUID_ENGINE_OUTPUT`,
  `engineOutputRepair.ts`), silently, under `useEngineMaintenance`'s lock
  (`repairEngine`) so a manual restart cannot overlap it. `createApoGuard`
  likewise requires the FluidEQ Engine to be attached somewhere, not merely
  chosen: a machine that picked it in setup and declined the prompt has the
  preference and no engine, and taking Equalizer APO off it leaves nothing
  processing. The trouble card for that state (`neverRan`, its own
  key) drops the restart button, says what FluidEQ already repaired and what
  is left — security software or the sound card's driver — and leads with
  Equalizer APO, the only thing on it that processes sound there. It no longer opens the restart card either: a dialog nobody asked
  for, in the middle of listening, is noise when the restart works; the card
  appears by itself when it fails. The trouble notice is now dismissed for
  the rest of the session per trouble, because the live capture stops with
  the DSP page and starts with it, so the same trouble ended and began on
  every visit and the card came back every time.

- **A DSP rack the engine could not start is mended by a fresh engine, never
  by a restart.** The rack is the one part of the engine the app talks to
  over a wire both sides have to agree on (`fluideq-dsp.txt`), so an engine
  older than the app cannot start it — and on a machine where setup left an
  older or half-installed engine, the EQ played while every DSP effect was
  silently off. Restarting Windows audio starts the same engine again and
  fails the same way; a user hit exactly that, and what mended it was the
  help page's own "put the engine in place" step, found by hand.
  `dsp-rack` is therefore `ONLY_A_NEW_ENGINE` in `engineTrouble.ts`, and
  the card leads with "Update engine" (`handleTroubleshootEnableEngine`,
  the same step) with the restart demoted to the quiet style beside it. It
  adds `engineHealth.engineIsOld` only where main's comparison of the two
  engines by content says so (`IAudioEngineStatus.fluidUpdateReady`, which
  the trouble hook now takes as its third argument) — an engine it could
  not compare is not called old. Equalizer APO comes off that card
  entirely: it has no rack at all, so beside the offer that can bring the
  rack back it is strictly less, and a fourth button spilled the row onto a
  second line in French and Russian (measured in the window at the card's
  620px).

- **Which slot a driver builds is not written down anywhere, so the app
  tries them, newest to oldest, on the machine itself — the slot ladder.**
  An effect can be registered in eight places: the EFX, MFX and SFX lists
  (pids 15, 14, 13) Windows 8.1 and later read, the same three as one class
  id each (pids 7, 6, 5), and the GFX and LFX values (pids 2, 1) everything
  before Windows 8.1 read. The middle three joined the ladder on
  2026-09-19: a Bluetooth headset carried Windows' own two effects in pids
  5 and 6 with no list anywhere on the endpoint, the ladder stepped from the
  lists straight to pids 1 and 2, and the engine came to rest in a value
  that endpoint is never read from — attached on every reading, created by
  Windows not once. They are written under the same rule as pids 1 and 2
  (`is_single_slot`, `plan_attach`): only where the value holds nothing or
  Windows' own default effect, never over a vendor's, and creating no list
  on the way, because a list is the newer generation and its existence is
  what stops an endpoint being read from its singles. `write_fx_values`
  admits them for our own class id on the same terms. Each also gets a
  processing modes value beside it where its slot has none, as a list always
  did (`fx_modes.cpp`): the single and the list of a slot share that one
  value (`{d3993a3f-…},5/6/7`), and an effect without it is registered for
  discovery only — Windows lists it and never streams through it, per
  Microsoft's own INF guidance. A vendor's value is never rewritten. The
  endpoint effect gets DEFAULT alone, the one mode Windows takes after the
  mix; a stream or mode effect gets DEFAULT plus every mode the driver
  already lists in its other per-stream slot, RAW aside, because a driver
  with modes of its own sends media and film streams through those modes and
  never through DEFAULT. Every helper before 2.0.1 wrote pids 5 to 7 without
  it, and a Sound BlasterX G6 — Creative's effects in pids 5 and 6 and the
  legacy pair, nothing in 7, no list — had the engine in pid 7, attached and
  never once created (2026-10-01); Equalizer APO's installer writes DEFAULT
  beside every single it takes. Three paths put such an output right: every
  `install` gives every output the engine is already on the value it lacks
  and changes nothing else (`complete_modes`), so the engine update reaches
  them all at once; an attach into the slot the engine is in does it (an
  Enable, `--attach-all`); and the repair asks for exactly that before any
  rung below (`whatToTry`, on the status's `modeMissing`), the window keying
  that slot apart while it lacks the mode (`repairSlotKey`) so a mode that
  was not enough still lets the ladder go on. And because the ladder only
  ever walked downwards, an output that
  had already reached the bottom would never have been offered a rung added
  to the middle: the helper's
  per-output memory now holds every slot it was asked for by name, one per
  line, oldest last (`remembered_slots`), the status reports it as
  `slotsTried`, and `nextSlot` picks the first rung nobody has tried — with
  the old ladder's walk implied for a memory written before that. The names
  are `efx-single`, `mfx-single` and `sfx-single` on the command line and in
  that file, and every rung is offered whatever engine is installed: the
  helper that takes the move is always the one shipped beside the app
  (`getEngineSetupPath`), never the installed copy, and the DLL is the same
  file in any slot. They used to wait for an installed engine of 1.12, which
  on a machine updated from 1.7.4 — engine still 1.9 when the first sound
  was heard — skipped exactly the three a Bluetooth headset needed and spent
  LFX instead (issue 29). Never gate a helper command on the installed
  engine's version. The RME DAC a user tested
  on never created the engine in the EFX list, enhancements on, every
  machine-wide fact in order; Equalizer APO's own installer carries rules
  for the same thing (a mode effect where Windows 11 combined a Bluetooth
  output, the old values where a driver registered only those) and still
  has users for whom only the old values work. There is no rule that covers
  every driver, so `engineOutputRepair.ts` moves the engine one rung down
  each time the window hears sound go past a silent engine on that output
  (`attach <guid> --slot <next> --restart-audio`), after first re-installing
  where a machine-wide fact is false. The helper's `status` reports each
  output's `slot`; `plan_move` takes ours out of wherever it is and puts it
  in the slot asked for (a move into a legacy value also takes away the
  lists the first attach created, because a driver that reads the old
  values may only do so while no list exists; the vendor's own lists stay);
  the one-value slots are taken only where nothing is registered or where
  Windows' own default effect is ("WM LFX APO" / "WM GFX APO" —
  `kWindowsDefaultApoClsids`, and there are **four** of those, not two:
  `wdmaudio.inf`'s `FX_PREMIX_CLSID`/`FX_POSTMIX_CLSID` and a second pair
  Windows registers beside them, all four resolving to the same
  `WMALFXGFXDSP.dll` under the same two names, with which pair an endpoint
  carries varying by machine. Knowing only the first pair refused every
  one-value rung on a machine carrying the second — "already holds another
  effect", naming a class id that was Windows' own; verify a new one at
  `HKLM\SOFTWARE\Classes\CLSID\<id>\InprocServer32` before adding it), and
  `write_fx_values` admits our own class id and those there and nothing
  else — a vendor's registration is
  never replaced, and the backup puts Windows' effect back on detach. That
  is the RME case exactly: the driver registered only pids 1 and 2, holding
  Windows' two defaults, Windows read only those whatever lists were added,
  and Equalizer APO installed "as LFX/GFX" worked there while nothing in a
  list ever ran. A slot named on the command line is remembered per output
  under `<engine root>\slots`, so the next attach with no slot named (the
  app enabling the output again, an install with `--attach-all`) does not
  put the engine back where it was never loaded; an attach with no memory
  goes straight to GFX on an endpoint first found legacy-only with a
  takeable GFX (`default_slot_for`, read from the backup — the first attach
  adds lists), to the newest takeable single on one first found with pids 5
  to 7 and no list (`is_single_only`), to MFX on an output Windows has
  combined (Equalizer APO's rule, the same property) and to EFX otherwise.
  The device list's probe reads all eight values for the engine's id
  (`windows-audio-devices.ps1`, `EngineSlotValues`); reading only ,15 and
  ,14 called a moved engine "not attached" and enabled it again on every
  launch, and ,7 ,6 ,5 joined it with the rungs. Bounded:
  each step is to a rung this output has not been put in before, the gate
  allows `move-slot` four runs a session, and the window asks once per
  (output, slot), in `sessionStorage`. Silent: the trouble notice for that
  state stays away (`isTryingSlots`) until an ask has come back with nothing
  done, or a change was followed by the same slot heard failing again; only
  then does the card say what is left. The first rung that is heard stays.
  A rung another program's effect holds is skipped, not asked for: the
  helper's `status` names them per output (`slotsHeld`, from `plan_move`
  itself, `held_slots` in `slot_report.cpp`) and `nextSlot` steps past them.
  A 2.0.0 report's ladder had stopped at a vendor's SFX value — a Windows
  prompt spent on a refusal — with GFX, which played on the same user's RME,
  never offered.

- **Windows' "Audio enhancements" switch beats everything either engine does.**
  Off (per output, `PKEY_AudioEndpoint_Disable_SysFx`), Windows loads no
  system effect there at all: the registry still says attached, the engine is
  never loaded so writes no status, and the app used to call that output
  processed. The device list now reads that property (`effectsEnabled`), the
  output panel says so and offers Windows' own Sound page, and the engine
  trouble card stays away — restarting Windows audio cannot help.
