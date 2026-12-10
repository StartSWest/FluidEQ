# The main EQ's layers: bands, presets, treble design, Tone, cuts, corrections, preamp

Part of the project rules (`CLAUDE.md`, at the root). Read it before touching this area; a new rule about it goes here, in the same commit as the code.

- **Your bands have their own Band Q, apart from the layers' group**
  (`mainBandQ`, `getMainBandQ` in `eqMode.ts`): changing how your bands widen
  with gain reshapes neither a preset nor a correction. Absent, it falls back
  to the group's `eqBandQ`, which is what every state saved before it holds.
  A new layout's bands all start at one Q from its span and count
  (`qualityForMainRack`), and an added band takes the median of the bands
  already there (`qualityForAddedBand`).

- **The Preset layer writes each band at its curve's model Q** (`eqModel.ts`,
  `presetVoicing.ts`): the main EQ has no Wide or Proportional model, and the
  genre curves were fitted through theirs. From 09-21 to 09-23 every Wide
  curve played bands at the dial's Q — narrow bumps where a tilt was drawn.

- **The treble plays as drawn unless the layer's Treble row says Classic.**
  The cookbook (what Equalizer APO builds every band from)
  squeezes a band toward Nyquist: Ivan's five treble bands played 1.5 dB
  short at 8 kHz and 3.8 dB at 20 kHz on a 48 kHz output, invisible on a
  graph drawn at 96 kHz. Every layer file carries
  `# FluidEQFilterDesign: MATCHED` (`filterDesign.ts`), scoped like the phase
  directives — its file and what that file includes — and the engine builds
  those bands analog-matched (`biquad_matched.cpp`: bells and pass filters,
  Butterworth shelves; everything else, and anything unstable, stays
  cookbook; a cut is the exact reciprocal of its boost). The custom file
  carries none: it names no layer and no row speaks for it. A headphone
  correction first stayed on the cookbook whatever the choice, because
  AutoEQ fits with it (0.14 dB from its fit that way, 0.89 dB matched); Ivan
  wanted the Curves row to move his correction, in the sound and on the
  graph, so it follows that row, and the row's note says Classic is how
  AutoEQ tunes one. `playsAnalogMatched` in the graph's `utils.ts` mirrors the
  engine's rule — change both together. The graph draws matched only over
  an engine that plays it (`useMatchedDesign`, `ENGINE_MATCHED_DESIGN_SINCE`
  1.13, read from the status the window already holds, never a new ask on
  mount), and draws cookbook bands at the output's real rate
  (`useOutputRate`), holding the Nyquist value above Nyquist. Ivan heard the
  result as "APO has better bass"; measured on his files the bass was APO's
  to 0.002 dB and only the treble differed. He chose to keep it ("we need to
  be unique"), and asked for both ("I want both mode some how"): the EQ mode
  menu's Treble row, Precise or Classic for Your EQ and for the curves, kept
  in `fluideq-eq-treble.txt` and `fluideq-curve-treble.txt` beside the phase
  files and read by the engine from 1.14 (`ENGINE_TREBLE_CHOICE_SINCE`);
  Classic keeps that group on the cookbook. Only the exact word `classic`
  counts, on both sides (`config.cpp`, `main/ipc/trebleDesign.ts`), or the
  menu shows one design while the other plays. The graph
  follows each group (`groupPlaysMatched`), and the window holds one copy of
  the choice (`useTrebleDesigns`) so the menu and every graph agree. Main
  reads the files only while the FluidEQ Engine is chosen: asking for that
  engine's folder creates it.

- **The Tone panel's two cuts are a file of their own, and 24 dB/oct is the
  steepest.** Low cut at 20 Hz, high cut at 20 kHz, each a Butterworth of 0,
  12 or 24 dB/oct (`eqCuts.ts`); 36 and 48 were offered and Ivan found them
  "too aggressive" (a Q 2.56 section ringing at the corner). Each output has
  its own, `fluideq-<slug>-cuts.txt`, included by that output's device file
  alone after the preamp and its directives (the old shared `fluideq-cuts.txt`
  is swept as generated): no layer, no MATCHED directive, so both engines build them on the
  cookbook, and they are in neither the preamp nor Auto normalize's input.
  `toEqCuts` reads a stored slope the dials no longer offer as the steepest
  left, and the saved-state schema takes any `eqCuts` object — a state file
  that fails validation is rebuilt by a recovery that drops the headphone
  layer, and a cut setting must never be what triggers it. The graph draws
  them on the final output alone, floored at the plot's bottom
  (`eqCutLine.ts`): the cyan EQ line is the bands and nothing else, as the
  Tone beside it is a line of its own (Ivan, 2026-09-23).

- **The Tone is a layer of its own, in Your EQ's group.** Bass, Mid and
  Treble are three filters written as `fluideq-<slug>-tone.txt` (`tone.ts`),
  never fitted into the bands: turning Treble used to rewrite a tuning made
  by hand. Saved with the profile (`getCurrentPreset`, and restored by
  `getStateForAudioDevice`), drawn as its own chartreuse line at full
  strength, with a chip in Also applied whose × clears it alone; Clear EQ
  clears the bands only and never the Tone tab (its dials and the cuts),
  which Reset Tone clears (Ivan, 2026-11-26: "Clear EQ cannot reset the
  tone, for that we have Reset Tone"). The shapes are
  Butterworth shelves at 100 Hz and 10 kHz and a 1 kHz bell at Q 0.7 —
  Butterworth because that is the only shelf the engine builds
  analog-matched, so Your EQ's Precise/Classic moves all three dials (a Q of
  0.5 left the shelves on the cookbook whatever the choice). The EQ mode
  menu's groups are `layerGroupOf`: the headphone correction alone follows
  the Corrections row (the custom file and an impulse too, having no layer);
  the bands, the Tone, a preset, the driver and Smart EQ follow Your EQ's —
  strength, Band Q, phase and Treble, in the file's tag and on the graph.

- **A headphone correction plays as published, past a slider's ±20 dB.**
  The editor's range is a taste limit; a correction is somebody's fit
  (Ivan: "we just need to be able to do more than that if those eq curves do
  it"). `correctionRange.ts` bounds only the headphone layer, at the preamp's
  own reach (`-PREAMP_MIN_GAIN`, 60 dB): OPRA picks, a Squiglink paste to the
  correction layer, the correction's shield, its file, Studio's 1.5x, the
  graph and adoption of an edited file all use `layerGainLimit`. The library
  used to hold bands to ±12 dB (±8 below 25 Hz and above 14 kHz), which
  changed 822 of its 12,594 curves; its largest band is -21 dB and its widest
  chain 30.7 dB.

- **The hand-set preamp reaches -60 dB too, like Auto normalize** (Ivan,
  2026-09-23: "manual yes -60"). It is the sum of every layer that has to be
  cancelled, so the preamp's floor is `clampPreAmp`'s and never a band's
  `clampGain`: the send (`setMainPreAmp`), main's gate (`SET_PREAMP`) and
  every path that stores or reads one (`flush.ts`'s live state, the saved
  state file and both preset formats) used the band clamp, so a level deep
  enough to hold a published correction was cut to -20 on its way to disk and
  again on its way back. The side panel's dial and its field take the full
  range, and so does the player's Pre fader — held to ±20 it could not even
  show a level set deeper elsewhere, and the first touch wrote -20 over it.
  Unity stays at the top of the dial and the middle of the fader all the same
  (Ivan, 2026-09-24: "center 0 on top not to the side, make 60 some how
  compress"): `centredSweep` gives each side of 0 half the travel, the +20
  side evenly and the -60 side compressed, as fine as the +20 side where it
  leaves 0 (-10 dB 18% below the centre, -20 at 28%, -40 at 41%) — an even
  travel put 0 three quarters of the way round, where a level doing nothing
  reads as one turned up. A ±20 band's travel is the even one it always was.
  The player's printed scale stands beside the bands it describes rather than
  at the head of the row, where it read as the preamp's as well.
