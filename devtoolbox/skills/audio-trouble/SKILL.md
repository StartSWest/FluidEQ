---
name: audio-trouble
description: "No sound, crackles, stutter, or an EQ that does nothing. Load at the first report."
---

# When the sound is wrong

## 1. Was it you?

Two things a coding session does that its user hears:

- **A save under `src/main` or `src/common` restarts the app's main**; the engine's
  owner pipe closes and the engine passes sound through untouched (no EQ, DSP or
  Room) for 3-8 s. `engine.log` says "FluidEQ is not running: its pipe is
  closed" then "holding its pipe".
- **A full native build changes the dev engine**, the app offers it, and an
  accepted update restarts Windows audio (`setup.log` has one line per elevated
  run, a declined prompt included).

```powershell
Get-Content "$env:ProgramData\FluidEQ\engine\engine.log" -Tail 80
Get-Content "$env:ProgramData\FluidEQ\engine\setup.log" -Tail 20
Select-String -Path "$env:ProgramData\FluidEQ\engine\engine.log" -Pattern 'pipe is closed|holding its pipe|silenced' | Select-Object -Last 20
```

If the times match your saves or builds, say so and stop doing it (batch
restart-causing edits; build test targets only: `engine-build`).

## 2. What the engine says

Each output's engine writes `status-{GUID}.json` into its root when Windows
locks it, before any audio passes, and on every change: locked, processing,
`reason` for passing through, `channels`, `room`, `latencyParts`, `lastSong`.
No status at all for an output means Windows never created the effect there.
The setup helper's own reading (`& <helper> status | Out-String`; it is a
windowed program, so capture its output; the helper is
`resources\native\FluidEQ-Engine-Setup.exe` in an installed app and
`native\.build\bin\FluidEQ-Engine-Setup.exe` in a checkout; `status` only
reads) lists every render endpoint
with `slot`, `runs`, `slotsTried`, `slotsHeld`, `unsignedAllowed`,
`runtimeBeside`, `serviceCanWrite`, `everRan`. An output missing from it is
unknown, not off.

## 3. The six reasons an installed engine is silent

All report "healthy" from some angle (`docs/rules/engine-slot-ladder.md`):

1. `DisableProtectedAudioDG` cleared by a feature update or a driver tool.
2. The C++ runtime missing from the engine's own folder.
3. The engine's folder not writable by LOCAL SERVICE.
4. Windows never creating the effect on that output: the slot ladder moves it a
   rung each time sound is heard past a silent engine.
5. Windows creating it in a slot the music never passes ("Try another place").
6. An engine older than the app, whose rack will not start: only a fresh engine
   mends it ("Update engine"), never a restart.

And above all of them: **Windows' "Audio enhancements" switch off** on that
output loads no effect at all; the registry still says attached. The output
panel says so and offers Windows' Sound page. A vendor's own app may also apply
its EQ inside the device (Razer sends it over USB), past any switch of ours.

## 4. Crackles and stutter

Measure before blaming the DSP. On one desktop i9 the engine took 0.6 ms of a
10 ms block on a performance core and 1 ms on an efficiency core; a crackle
report at 35 ms of latency was look-ahead, not a buffer. Count work with
`QueryThreadCycleTime` per block, pinned to a core type; a normal-priority
bench's wall-clock spikes are preemption, and Win32_Thread times are not
milliseconds. Bench the installed DLL without building (`engine-build`). Look
for `silenced` lines and Windows driver, USB or thermal events in that hour.

## 5. Bug reports and issues

A report carries everything since the previous delivered report (app log both
halves, `engine.log`, `setup.log`, capped at 2000 newest lines) and an Outputs
section built from Windows' device list, the helper and the engine's statuses,
all through `redact`: it is somebody's machine in a public issue
(`docs/rules/bug-reports.md`).

For a GitHub issue: diagnose from the report, fix the cause in the app, and
draft the reply for the maintainer. Never post it yourself.
