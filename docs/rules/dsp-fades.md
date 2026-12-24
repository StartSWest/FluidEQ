# Click-free changes: fades, preset crossings, kept racks, the curves stage

Part of the project rules (`CLAUDE.md`, at the root). Read it before touching this area; a new rule about it goes here, in the same commit as the code.

- **Every change to the rack's EQ fades too, and every band keeps its
  history** (`chain_eq_fade.cpp`). The histories were kept by a band's place
  among the live bands, so switching one on or off, or adding one, clicked
  at -37 dBFS; a ±6 dB flip at 700 Hz clicked at -73 and the Treble choice
  at -66. It is the main EQ's rule now: a history found again by type,
  frequency and Q (then type and frequency, then type in place), the old
  rack playing beside the new for 20 ms on an equal-gain raised cosine, a
  fade already crossing carrying on, the EQ switched on fading in from the
  sound as it arrives and switched off playing out into it — every case at
  the steady floor, in the engine's handover and the Library host's
  configure alike. A fresh chain takes its first rack as it is. Not faded,
  as before: a change of phase mode, oversampling factor or stereo
  arrangement, and anything in the linear kernel, whose kernels fade
  themselves. The DSP EQ page's spectrum reads the main graph's twelfth-
  octave slices (`createGraphSliceReader`) on its own fixed dBFS scale,
  because its thresholds are dBFS.

- **Every change the engine hears fades, and every band keeps its history.**
  A graph is rebuilt on each config write, and the previous one is freed two
  blocks after the swap, so the fade lives in the new graph: `IirCascade`
  crossfades 20 ms from a copy of the outgoing bands, and each band that is
  still there carries its filter state over (same type, frequency and Q; then
  type and frequency; then type at the same index). The preamp ramps over the
  same 20 ms. A bass +6 → −6 click fell from -68 to -91 dBFS, adding an
  unrelated band from -49 to -104 dBFS. An edit landing mid-fade (a drag)
  keeps fading from the sound before it and switches its incoming side at
  once, so a matched band at 0 dB is unity on its own poles, never a
  pole-less identity that jumps from the band's output to the input in one
  sample: +6 → −6 → 0 leaves -90 dBFS (`graph_test.cpp`,
  `an_edit_landing_mid_fade_on_zero_does_not_click`). The rack's EQ fades
  the same way (`chain_eq_fade.cpp`).

- **A preset switch never steps, and one that moves the delay crosses
  over** (Ivan, 2026-09-25: "make sure the engine when switch preset doesnt
  sound crac and is smooth"). Measured under four low tones through the
  engine's own graph, every factory chain to the next and back, to None and
  to Default: 534 of 636
  switches moved the delay — each preset carries its own Maximizer
  look-ahead, None drops the rack, Game mode and the curves stage change it
  too — and landed at -24 to -30 dBFS above 5 kHz; now none passes -80. Such
  a graph takes nothing from the one before: that one plays on, fed the same
  input, while the new one fills from silence, and after its delay and 40 ms
  the sound crosses over 30 ms (`graph.h`, `start_crossing`; sharing a rack,
  the rack runs once and the old graph plays from after it). A graph still
  filling when the next switch lands is passed over, so held arrows never
  play more than two graphs. The watcher frees no graph a kept one is still
  crossing from (`graph_reclaim.cpp`), and a test that hands over has to keep
  the replaced graph alive the same way (`phase_test.cpp`). Into a longer
  delay, what was heard just before the cross is heard again after it — the
  delay grew by that much — never on top of it. A switch that keeps the delay
  still carries the state, and the rack's stages no longer step there: the
  mono maker runs after the EQ on its own mid/side and crosses in 20 ms (it
  sat inside the EQ's, so turning it on moved every band from left/right to
  mid/side: -42 dBFS), the Maximizer's drive glides and a stage switched off
  lets its reduction go over 50 ms, Bass Forge fades out until its level
  normaliser is back at unity, and Dimension holds its decorrelation off for
  160 ms while an empty all-pass network fills. Held by
  `chain_switch_test.cpp` and `graph_crossing_test.cpp`, each case beside
  the same two outputs spliced unsmoothed as its control. A release never
  finishes in a jump either (`release_toward` in `limiter_internal.h`): the
  Maximizer's used to cover its last 2% (0.17 dB) in one sample, a tick after
  every hit it limited, and the switch probe heard it 150 ms into Punch at
  -69 dBFS with the arrows held and -80 on one switch; it now crosses that
  2% in a straight line, one release time, and every switch of the walk and
  of None is within 3.2 dB of the chains' steady floor.

- **A stage switched off is out of the chain: it holds nothing back, and
  switching it crosses over** (Ivan, 2026-12-16: "if I disable a filter it
  needs to get removed completely from the chain"). Bass Punch's FIR, the
  De-esser's, the Maximizer's and the Master's auto headroom's look-aheads,
  the Normalizer's peak guard and the EQ's output guard each kept their
  buffer while off, so that switching one on never moved the sound: a DSP
  page with every filter off read 20 ms, and only game mode took the buffers
  away. Off, each now has none (`chain_bass_punch_idle` and its neighbours in
  `chain_internal.h`; the output guard is built with no look-ahead while Auto
  normalize is off, `OutputGuard`'s `holds`), and the latency report leaves
  it out, so a page with everything off reads 0 and measures 0
  (`chain_latency_test.cpp`, `dsp_chain_test.cpp`, `rate_sweep_test.cpp`).
  What stays: a stage that is on keeps its look-ahead, in game mode too,
  because there the delay is how it works (two give part of it up there: the
  rack's Equaliser plays in minimum phase whatever was chosen, and Denoise's
  and Dialogue's voice model keep one block's margin instead of four hops);
  the output guard under Auto normalize is one of those. The switch is then a
  change of delay, and both hosts cross over to it instead of handing it
  state: that stage alone where nothing else moved (the next rule), otherwise
  the whole rack, the engine's graph as above and the Library player's host the
  same way
  (`ChainExchange` in `dsp-host/src/chain_exchange.h`: the rack playing
  goes on, fed the same input, while the new one fills from silence, and
  after its delay and 40 ms the sound crosses over 30 ms). Measured under
  the four low tones: +45 to +57 dB over the steady racks above 5 kHz when
  such a switch was handed over, none when crossed
  (`host_chain_exchange_test.cpp`, `graph_crossing_test.cpp`). **The test
  for crossing is each stage's delay, never the total**
  (`feq_chain_latency_parts_equal`): one look-ahead out and another in can
  leave the sum where it was, and the state carried is each stage's own
  line, the length it had. A new stage with a look-ahead joins
  `FeqChainLatencyParts`, holds none while off, and is compared there.

- **One filter switched is one filter switched** (engine 1.40,
  `chain_crossing.cpp`; Ivan, 2026-12-24). A switch, a look-ahead or the
  Equaliser's phase that moves ONE stage's delay and changes nothing else no
  longer plays two whole racks: the new one takes every other stage's state as
  an equal-delay edit does, and only the stage that moved plays both ways,
  inside the rack, for its own delay and 40 ms, then crosses in 30 ms at its
  own output (the Room and Dimension as one, where Dimension steps aside for
  the Room). Both hosts ask `feq_chain_transfer_crossing` first and cross the
  whole rack when it says no: two delays moved, any other value of the rack or
  the EQ changed with it (a preset), the Normalizer or the Master's loudness
  (a level is let go of by the whole rack), a mic's cleaner (its gate listens
  ahead of it), channels the rack does not run on. The settings structs are
  compared by the compiler (`FEQ_COMPARED`), so a new field is seen by itself;
  **a new struct in `FeqChainSettings` needs that line, and a new stage with a
  delay joins `ChainStage`** or it crosses whole. The rack before is still
  played from inside the new one: the engine keeps its graph alive by
  `Graph::stage_from`, the Library's host by the slot `behind`. Auto
  normalize's level waits for the stage to be heard (`Graph::let_level_move`):
  its guard is the one playing, so a level taken at the handover would land on
  the old sound. Held by `chain_crossing_test.cpp`, `chain_switch_test.cpp`,
  `graph_crossing_test.cpp` and `host_chain_exchange_test.cpp`.

- **A Room is never faded to itself** (engine 1.40, `same_room_playing` in
  `room.cpp`). Every edit of the rack prepares a new Room, and one set exactly
  as the one playing, head included, was still faded in: both sets of filters
  ran for 90 ms, 0.6 ms more of every block, all the while a dial anywhere in
  the rack was turned. Whatever is prepared with every edit is compared with
  what plays before anything is crossed to.

- **Every filter that is on is in the delay menu, with what it adds, and
  the number is measured** (Ivan, 2026-12-17: "add all the filters that we
  currently have to that count and make sure they are accurate"; "knob eq
  still not counted in the lag"). The rack says which stages are on
  (`feq_chain_active_stages`, the Knob EQ and Dynamics among them) and the
  engine adds the layers by name from their files (`Chain::layers`:
  the headset correction, the preset's curve, the driver's, Smart
  correction's). One that adds nothing is listed at 0, never left out; one
  that is off is not listed. `chain_latency_test.cpp` switches each rack
  filter on alone at 44.1, 48 and 96 kHz and compares what the rack reports
  with the lag at which noise through it best matches its input (an impulse
  is a click to the restoration and a peak to a limiter). A new stage joins
  the list, that test and `LATENCY_STAGES` in the same commit.

- **An edit that leaves the rack alone keeps the rack running** (`Graph`'s
  `rack_from`, `reuse_rack`): the watcher hands in the graph it published
  last, and where the rack's values, the EQ side's game mode, the room's
  head (by the watcher's head generation), the format, the block size, the
  channel mask and the leveling memory are all the same, the new graph runs
  that chain and builds none. A Room rack takes 13 to 43 ms to build, and a
  drag on a Room preset was heard every 100 to 135 ms (engine.log,
  2026-09-26); kept, the edit's graph builds in about 6 ms. **Anything new
  handed to `build_rack` joins `reuse_rack`'s comparison in the same
  commit**, or an edit keeps a rack built for something else — the old
  `inherit_rack` compared the values alone and would have kept a rack built
  for the other game mode. A kept chain's meters are never set again from
  the watcher thread: the chain's pointer to them is a plain one.

- **The curves stage is there only while a sampled curve is, and in minimum
  phase it costs one partition.** It used to keep a linear design's half
  length in front of every output — 55 ms with `# FluidEQCurveStage: ON`,
  curve or not; the minimum-phase kernel (16384 taps at 48 kHz, APO's
  resolution) leaves one partition, 11 ms. With no sampled curve it was then
  kept in place empty, a ring of that length, so that a first curve never
  moved the delay: every output with a preset's or a headset's parametric
  curve paid 11 ms for a filter that was not there. Now with no sampled
  curve there is no stage (Ivan, 2026-12-16, the rule below), and the first
  curve and the last one cross over like any change of delay
  (`output_transition_test.cpp`). Inside `CurveStage` nothing changed: a
  curve of another length keeps playing until its successor is warm, and a
  stage whose curve is not warm yet plays its delay and then fades in over
  20 ms (`curve_stage_test.cpp`). A
  linear-phase stage starts on its FIR, which is what stopped it replaying
  the first 0.7 s of every stream. `APOProcess` turns denormals off for its
  call and restores them (`denormals.h`): silence from a paused player cost
  13x the EQ's work without it.

- **Every Linear group shares one filter and one delay** (engine 1.15,
  `ENGINE_SHARED_LINEAR_SINCE`). The bands of each group set to Linear go into
  one `EqPhaseStage` (`linear_phase_`, run first), minimum-phase groups after
  it, so Your EQ and the curves both on Linear cost 352 ms at 48 kHz rather
  than 704 (Ivan: "adding layers wont make it crazy"). The delay is counted
  once, a group leaving Linear hands the stage over without a jump
  (`a_layer_leaving_linear_keeps_the_shared_delay`), and the menu says
  "shared" only over an engine that does it. The sampled-curve stage still
  adds its own 53 ms in Linear; folding it in is open.
