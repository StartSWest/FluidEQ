---
name: engine-windows
description: "The engine inside Windows: its setup helper, effect slots, Equalizer APO, device effects."
---

# The engine inside Windows

The FluidEQ Engine is a system effect (an APO) that `audiodg.exe` loads per
output; Equalizer APO is the other engine and ships inside the installer. Every
failure here is silent by construction: an effect Windows never creates writes
no status and no log while everything reports "attached". Read the rules
for the area before changing it; each paragraph was a user's machine:

| Area | Reference (from the project rules) |
|---|---|
| DLL location, FxProperties writes, folder permissions, the setup helper (windowed, retries, snapshot answers), never restarting audio or enabling an output by itself, the automatic gate, engine updates after launch | `docs/rules/engine-install.md` |
| Quitting turns the engine off, launching turns it on; the owner pipe | `docs/rules/engine-install.md` |
| An engine Windows never creates: the slot ladder, the never-ran repair, a rack only a fresh engine mends, Windows' "Audio enhancements" switch | `docs/rules/engine-slot-ladder.md` |
| One engine in the effect lists at a time (Equalizer APO switched off and restored), a mic's own effects, what Windows does around a mic, an output's own effects, spatial sound | `docs/rules/engine-effects-and-apo.md` |
| The NSIS installer, the engine choice page, the installed data folder, uninstall | `docs/rules/build-and-package.md` |

## The rules that are never bent

- The DLL lives in `%ProgramFiles%\FluidEQ Engine\`: LOCAL SERVICE cannot read
  anything under a user's profile, and a DLL it cannot read attaches cleanly and
  never makes a sound.
- Only the composite lists (pids 13, 14, 15) are written as lists; the singles
  (5, 6, 7) and the legacy pair (1, 2) only on the slot ladder's terms (over
  nothing or Windows' own default effect, never a vendor's, creating no list).
  A vendor's registration is never replaced.
- An `FxProperties` edit takes effect only after BOTH `Audiosrv` and
  `AudioEndpointBuilder` restart (`--restart-audio` waits on the service control
  manager, never a sleep).
- The app never restarts Windows audio and never enables an output by itself:
  each is an administrator prompt nobody asked for. Cards offer the button; a
  declined prompt leaves the notice and asks nothing again on its own.
- Every automatic elevated run goes through one gate (`src/main/automaticSetup.ts`):
  nothing automatic while another runs, each kind once a session (the slot
  ladder four times).
- Never gate a helper command on the INSTALLED engine's version: the app always
  runs the helper shipped beside itself.
- An app update never replaces the installed engine; the app offers the update
  after launch, compared by content (SHA-256, signature left out).
- Users write in the engine's `config\` and nowhere else; every elevated write
  refuses a path through a link.
- The helper is a windowed program: capture its output (`| Out-String`) or the
  shell returns before it prints. Exit codes: 0 done, 1 bad command line,
  2 consent declined, 3 ran and failed.
- A per-output answer is a snapshot: an output missing from it is unknown, not
  off.
- The two engines' Equalizer APO class ids are written down twice
  (`fx_list.cpp`, `windows-audio-devices.ps1`) and must agree.

## Testing here

Never run the helper, the installer or `sync-dev-engine` to test them: their
branches install into Program Files, write the registry and restart Windows
audio on the machine you are on. Split the decision into a pure module and test that
(`.erb/scripts/engineSync.ts` is the pattern); the native planners
(`plan_attach`, `plan_move`, `plan_suspend_*`) have ctest suites with an
unguarded write as their control (`engine-build` for running them).

## When it goes wrong on someone's machine

`audio-trouble` is the triage; the bug report carries the Outputs section built
from Windows' device list, the helper's status and the engine's statuses.
