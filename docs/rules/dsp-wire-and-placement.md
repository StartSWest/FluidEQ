# The chain wire, where the rack runs, and each output's sound

Part of the project rules (`CLAUDE.md`, at the root). Read it before touching this area; a new rule about it goes here, in the same commit as the code.

- **`fluideq-dsp.txt` is the chain wire between the app and the engine.**
  `native/system-apo/tests/dsp_chain_test.cpp` freezes a reference line
  produced by the real encoder (`encodeChainSettings`) rather than a
  hand-written one, because a layout the two sides disagree about does not
  fail loudly — it decodes a Q as a threshold and still sounds like music.
  Bumping `FEQ_CHAIN_PARAM_LEAD` moves every index after it, so regenerate
  that reference line in the same commit or the test compares one stale
  layout against another and proves nothing.

- **Under the FluidEQ Engine the rack runs in exactly one place.** The
  Library player's host while the Library plays, the engine the rest of the
  time, and nowhere while FluidEQ is switched off or the engine is off
  (`rackPlacement.ts`). Both used to run it, so every Library track went
  through the rack twice, and FluidEQ's switch left the rack playing on
  everything. The DSP store is the only sender of the engine's copy and
  switches it off at the root when it belongs elsewhere; anything else that
  sends a rack to the engine brings the doubling back. With a rack per output
  the rule is per output: while the Library plays, only the output it plays
  on hands its rack to the host, and a second output keeps running its own in
  the engine (`session.systemRackEnabled`, asked by `flushOutputDsp`).

- **A DSP preset's tone is a curve in the main EQ, never a stage of its
  rack.** Each factory preset carries `curve` beside `settings`, and a pick
  sends the curve as the Preset layer (a `dsp:<id>` voicing, written as
  `fluideq-<slug>-preset.txt`) on both engines; the rack's own EQ keeps only
  what supports its other stages — dynamic bands (the de-essers, the
  late-night bass guard), bass mono, harmonic colour, a Room copy's
  compensation (`presetCurve.ts`). The engine applies its layers after the
  rack, so the curve lands where Equalizer APO plays it. Inside the rack it
  sat ahead of the compressor and limiter with every chain's level matched,
  and Pop against Metal was reported as "not noticeable at all" on the
  FluidEQ Engine while obvious on APO (2026-09-21). Do not move a preset's
  tone back into its rack; the DSP EQ is the listener's own. Under APO an
  EQ-page pick holds the rack off (`rackHeldForApo.ts`) and
  `RackFollowsEngine` puts it back at the switch to the FluidEQ Engine.

- **Every output keeps its own sound: EQ, preset curve, Tone, cuts, rack,
  Room and leveling** (Ivan, 2026-10-03: "I want everything on each output
  even the DSP and Preset curves"). From engine 1.19
  (`ENGINE_OUTPUT_CONFIG_SINCE`) each output's engine reads its own files,
  named by its endpoint GUID (`outputConfigFiles.ts`: `fluideq-dsp-<guid>.txt`
  and the programme, room head, phase and Treble files beside it), and main
  rebuilds every output from its own profile at launch, at an engine switch
  and on every flush (`flushOutputDsp`). An output with no rack saved is
  bypassed, never handed the old shared one; an engine older than 1.19 still
  plays the single root `fluideq-dsp.txt` (`writeLegacySystemDspChain`) until
  it is updated. Switching output restores that output's saved preset, an
  explicit "no preset" included. This replaced the 09-24 rule that the
  playing preset followed the machine across a switch;
  `presetFollowsMachine.test.ts` (the name is history) holds the new one.

- **The second output plays from the main output's engine, never through a
  wait** (engine 1.20, `ENGINE_SPLIT_SINCE`). The main output's engine writes
  its input, before any processing, into a shared ring
  (`split_transport.cpp`, `Local\FluidEQ-RawSplit-v1-<hash>` in session zero)
  and the second output's engine reads it on its own clock and runs its own
  rack on it (`split_tap.cpp`, `split_reader.cpp`). The main callback takes
  one try at the ring and never waits for a reader; a stalled, killed or
  absent receiver changes nothing for main. `fluideq-split.txt` is written
  only under the FluidEQ Engine and is removed with the rest when the engine
  is neutralised. The app checks first (`splitRefusal` in `outputSplit.ts`:
  engine, version, enhancements, slot, ever ran) and plays the helper's copy
  for anything it cannot be sure of; a transport the engine refuses at run
  time (`split-transport` in the status) stops that second output. The
  engine refuses any of the ring's named objects that already existed under
  another account (`split_object_owned_by`), and builds a resampling kernel
  only for a rate an output runs at — the rate is read from memory another
  process writes, and a new table per block grew audiodg without end.

- **A preset's curve rides the rack's line, so the rack limits through it.**
  The rack's line (`fluideq-dsp.txt`, and the Library host's) ends with a TONE
  trailer — the Preset layer's bands exactly as the writer builds them
  (`presetTone.ts`: its group's strength, band shape and Double's second pass,
  matched as that group's Treble plays) — and the rack puts that curve on in
  front of the Maximizer and takes it off with its exact inverse behind the
  Master (`chain_tone.cpp`). A preset then lands on the ceiling once its curve
  has played, where it used to go 2-5 dB over and Auto normalize turned
  everything down: measured over the catalogue, 0.85 LU louder than not told,
  no overs, no more pumping. A new curve glides in over 20 ms and the old one
  out (a hard switch clicked at -49 dBFS; now under -104). The trailer stands
  after the game word, the Room trailer and Footsteps'; an engine older than
  1.16 refuses a longer line and bypasses the whole rack, so main strips it for one
  (`ENGINE_PRESET_TONE_SINCE`), and a switched-off rack carries none. Only bells
  and shelves travel; a preset curve's subsonic high pass is in the rack, in
  front of the Maximizer. Change how the Preset layer is written and
  `presetToneOf` changes with it, or the rack limits a curve nobody hears.

- **The rack runs on every channel of a surround output, up to eight, and
  the front pair stays bit-for-bit the stereo chain.** `FEQ_CHAIN_MAX_CHANNELS`
  is 8; `FEQ_CHAIN_CHANNELS` (2) now means "the front pair", not the width.
  Per-channel stages (EQ, exciter, compressor, maximizer, restoration) run
  on each channel; every level stage links its detector across all of them
  so the mix keeps its balance; the stereo-only stages (Dimension, Bass
  Forge and Punch, Mid/Side) touch the front pair alone. Two things that
  are not obvious: the pair's own stages delay it (the restoration's
  modules, Punch's FIR), so the channels beyond it are held back by the
  same amount at each of those two points (`denoise_align`, `punch_align`
  in `chain_internal.h`; the restoration's delay line has to be sized for
  `FEQ_DENOISE_MAX_LATENCY_FRAMES` because its latency changes with the
  settings, and a line resized on the control thread is one the audio
  thread is reading), and the exciter skips the LFE — the engine works out
  which channel that is from the stream's channel mask (`lfe_channel_of`)
  and tells the chain (`feq_chain_set_lfe_channel`). The rack's
  `surround_all_channels` (the DSP header's switch beside the power switch,
  wire slot `FEQ_CHAIN_PARAM_LEAD - 2`) turns this off, which is the
  first-two-channels behaviour every version before had. Held by
  `chain_surround_test.cpp`: the six-channel front pair identical to the
  stereo chain, a surround channel identical to the front it copies, one
  gain decision, impulses aligned across channels, the LFE unexcited —
  measured against a chain with no exciter and every linked stage off,
  because a linked limiter passing the centre's harmonics on to the LFE
  is the design, not the exciter.
