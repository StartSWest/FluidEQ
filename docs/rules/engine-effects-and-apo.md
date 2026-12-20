# Equalizer APO beside the engine, and a device's own effects

Part of the project rules (`CLAUDE.md`, at the root). Read it before touching this area; a new rule about it goes here, in the same commit as the code.

- **One engine in Windows' effect lists at a time.** Both engines are ordinary
  system effects and a machine can carry both registrations on the same
  output; which one a stream then goes through depends on the slot each landed
  in and the mode the stream uses, and on a user's machine Equalizer APO's
  entry ran while the FluidEQ Engine's never did — both reported attached,
  neither reporting a fault. So the app runs `suspend-apo` itself: at the
  switch, and again whenever the output list (re-read every few seconds)
  shows Equalizer APO on an output while the engine is chosen — once a
  session, one Windows prompt, because Equalizer APO's own Device Selector
  can be run at any time afterwards and a rule that only holds at the moment
  of the switch is not a rule (`createApoGuard`). It takes Equalizer APO's
  class ids out of the composite lists after mirroring the vendor's own
  entries forward, **and out of the old single values (pids 5/6/7) and the
  legacy pair**, which is where its "Install as SFX/MFX" troubleshooting
  option writes it — Windows ignores those wherever a list exists, so they
  change no sound, but they are what every "is Equalizer APO here" answer is
  read from. `write_fx_values` still refuses every other change to those
  slots: Equalizer APO's own id may be removed and put back, never replaced,
  so a machine's own audio vendor (THX, Nahimic, Realtek) keeps its
  registration byte for byte. Each output is recorded exactly as it was under
  `<engine root>\apo-off`; switching back runs `restore-apo`,
  which writes that state again and re-applies our own attach if it is still
  there. `uninstall` restores it too — leaving somebody else's equalizer
  disabled by a program that is gone is not a thing an uninstaller may do.
  Neither command runs unless there is something to do
  (`apoSwitchOff.ts`), because each costs a Windows prompt, and a refusal
  leaves the switch made and the other engine registered, which is where every
  version before this left it. The APO class ids are written down twice — in
  `fx_list.cpp` and in `windows-audio-devices.ps1` — and must agree.

- **A microphone's own effects come off only on the Mic tab's switch, and
  go back byte for byte.** A headset's or a laptop's driver registers its
  own voice processing on the capture endpoint (Razer's, Realtek's), and in
  front of FluidEQ's rack it cleans and levels a voice twice. The rail's
  first stage lists them and its switch runs `suspend-mic-effects <guid>`
  or `restore-mic-effects <guid>` with `--restart-audio`: one Windows prompt
  each way, never on its own. `plan_suspend_others` (`own_effects.cpp`)
  mirrors the singles and the legacy pair forward into the lists, as an
  attach does, and then leaves FluidEQ's class id and nothing else in them;
  the single values and the legacy pair are never written, which
  `write_fx_values` refuses anyway, and Windows does not read them while a
  list exists. What the endpoint held is recorded first under
  `<engine root>\mic-own-off\<guid>.json`, so a run that dies between the
  record and the write still has it to put back. `plan_restore_own` writes
  that record back exactly while the engine is in the slot it was in, and
  goes through `plan_restore_apo` (the record, with our attach re-applied)
  when it has moved. A detach puts a mic's effects back before taking the
  engine off, and `uninstall` restores every record, folded into its
  "somebody else's effects" verdict. What the card shows is the helper's
  own reading — `runs` (Windows' reading rules: per slot, the list, else
  the single; the legacy pair only with no modern values), `ownEffectsOff`
  and `ownEffectsTaken` — never a guess from the app's side. Each effect is
  named by `setup/apo_lookup.cpp` + `apo_names.cpp` (read-only): the
  AudioProcessingObjects FriendlyName, the CLSID class name, the DLL's
  version description, then the effects component's own driver key —
  Windows 11 "audio effects components" register their name only there, not
  under `HKLM\SOFTWARE\Classes`, which is why every name once read
  "unnamed". A worded name beats a code-like one, and the driver kit's
  placeholder company ("Windows (R) Win 7 DDK provider") is never the maker.
  Only an endpoint `list_capture_endpoints` finds is accepted: an output has
  a switch of its own, below, with rules a microphone's does not need.

- **What Windows does with a microphone outside its effect lists is read,
  shown and never switched** (Ivan, 2026-12-04: "not sure if we need those
  switches"). `windows-mic-facts.ps1` reads, per mic: the default and the
  default-for-calls microphone (Windows keeps two), a Bluetooth hands-free
  mic by its bus name (`BTHHF...`), level and mute, "Listen to this device",
  whether an app may take it in exclusive mode, the apps recording it now
  (this app left out by its own program path), the call ducking setting,
  and a boost or automatic gain in the driver. The driver's parts are
  walked with `EnumPartsOutgoing` from the jack: a capture endpoint plugs
  in at the jack and `EnumPartsIncoming` finds nothing. A boost is a level
  part that cannot go under 0 dB, never a part's name, which is the
  driver's and translated. `micNotes` (`common/micFacts.ts`) makes a row
  only from a fact that was read; the rows stand last in the Mic's
  own-effects card (`MicAroundBand`), and the ones that stop or spoil the
  voice also light the rail's own-effects row. `GET_MIC_FACTS` answers
  `false` for unread, because the bridge's reply types carry no null. It
  is asked on a mic change, on the window taking focus and on "Look
  again", never on the engine's status changing: each ask is a PowerShell
  of about a second.

- **An output's own effects come off on the Output card's switch, and the
  edit follows the generation the engine sits in** (Ivan, 2026-12-02: "same
  way we were able to disable mic brand FX ... THX or what ever thing comes
  with that headset software"). `suspend-output-effects <guid>` and
  `restore-output-effects <guid>`, with `--restart-audio`: one Windows prompt
  each way, never on its own, and refused on an output the engine is not on.
  The slot ladder may have put the engine anywhere, so
  `plan_suspend_output_others` (`output_effects.cpp`) does the microphone's
  list-only edit only while the engine is in a list; with the engine in a
  one-value slot it makes no list (a list is the newer generation, and its
  existence stops that endpoint being read from its singles — the engine
  would stop with the vendor), drops the others from lists that already
  exist, and REMOVES the vendor's single values no list shadows, plus the
  other legacy value only when the engine is in the legacy pair. Removing a
  vendor's value is the one write `write_fx_values` otherwise refuses: the
  guard (`refused_value_change` in `value_guard.cpp`) admits it only when
  handed the record and the value removed is the record's, and a write into
  an absent value only when it is the record's own (`recorded_only`). The
  record goes to `<engine root>\output-own-off\<guid>.json`, is read back and
  compared before any registry write, and is read-only to Users.
  `plan_restore_output_own` writes it back word for word while the endpoint
  is exactly as the switch left it; otherwise slot by slot — the recorded
  entries back in their order beside whatever is there now (Equalizer APO
  added since stays), a removed value put back only if still absent (a
  vendor's reinstall is not overwritten, and nothing is brought back that an
  uninstall took), and the engine never registered twice when the ladder
  has moved it. Every command that reads or moves an output's registration
  does it on the output as its maker left it: an attach (a slot move
  included) and `suspend-apo` restore that output's own effects first, do
  their work, and switch them off again; `restore-apo` and a detach restore
  them and leave them on; `uninstall` restores every record
  (`restore_output_own_all`). The status's `slotsHeld` is judged the same
  way, or a rung the vendor holds would read as free while the switch is
  off. The card (`OutputOwnEffects`, in the Output section) is there only
  when the helper's status says `outputOwnEffects: true`, its own word that
  it has the two commands. An output's `runs` cannot say it: every helper
  since the microphone's switch wrote `runs` for outputs too, and the first
  landing, going by that, stood the switch in Ivan's window over the helper
  from before — four presses, four usage texts, four failures (2026-12-02).
  A new helper command the app offers gets a word of its own in the status,
  never an inference from a field older helpers also write. Past that it
  goes by the helper's `runs`, `ownEffectsOff` and `ownEffectsTaken`: shown while
  something runs beside the engine on an output where the FluidEQ Engine is
  chosen, attached and Windows' enhancements are on, and for as long as a
  record says they are off whichever engine is chosen, so they can always be
  put back; main refuses a suspend under Equalizer APO and never a restore.
  Windows' own effects come off with the vendor's and are listed as "Part
  of Windows". Held by `output_effects_test.cpp` (ctest
  `engine-output-effects`), each case beside the microphone's edit or an
  unguarded write as its control. What a device does inside itself is past
  the switch, and the card says so in both states (`output.own.inside`):
  Ivan's Kraken V4 Pro kept Razer's EQ with both THX effects out of its
  lists ("the EQ from razer still working", 2026-12-02), because Razer's app
  sends the EQ into the headset over USB as well as to the THX effect — its
  own log for the headset says `Set Customer EQ Band` on every change — and
  nothing registered in Windows plays that copy. When a vendor's effect
  "still works" after the switch, read the output's `FxProperties` and the
  vendor app's log before touching the helper: here both lists were empty,
  as written. The card reads the status the window already holds
  (`useKnownAudioEngineStatus`) and asks only after a press: it first used
  the hook that asks on every mount, and the card mounts each time the Sound
  pane opens, so every opening ran the setup helper once more
  (`outputCardOwnEffects.test.tsx`). Nothing in the switch knows a maker:
  it moves whatever Windows has registered on the output, in any of the
  three generations, and names each effect from Windows' own records. One
  family is not in those lists at all — Windows' spatial sound (Windows
  Sonic, Dolby Atmos for Headphones, DTS Headphone:X), which is what many
  headsets ship as their effect. The output list reads it per output
  (`windows-audio-devices.ps1`, `spatialSound`: the format's id, an empty
  string while off, nothing where Windows did not answer) with Windows' own
  identifier for the format, read from the running Windows
  (`SpatialAudioFormatSubtype`) and never from a list of ours, so any
  format is reported and a later Windows' formats are named
  (`common/spatialSound.ts`). It is shown under the switch
  (`OutputSpatialSound`) with a light and Windows' Sound page, never a
  switch: Windows lets a format be set by "the app that owns" it and by
  nobody else, and a switch that cannot switch is the bug above. The output
  id Windows answers for is `\\?\SWD#MMDEVAPI#<endpoint id>#{e6327cad-...}`;
  the bare endpoint id is answered "not supported" for every output. A
  format switched in Windows is heard by the output watcher through Windows'
  own event for it, per output (`spatial_watch.h`,
  `SpatialAudioDeviceConfiguration.ConfigurationChanged`): no endpoint
  callback announces it, and the card said Windows Sonic beside a Sound page
  that said Dolby Atmos until FluidEQ's window was clicked (2026-12-02).
  Windows' own "Audio enhancements" dropdown is not this switch and cannot
  replace it: its Off loads no effect on the output at all, the FluidEQ
  Engine included, and its list is the driver's label
  (`{b725f130-...},10` in `FxProperties`), which goes on naming THX with
  both of THX's lists empty. Only some drivers write that name (his Realtek
  output, with three makers' effects, has none), which is why the card names
  each effect and not the output's one label.
