# The Room in the engine: heads, rates, the Library host, 7.1 output

Part of the project rules (`CLAUDE.md`, at the root). Read it before touching this area; a new rule about it goes here, in the same commit as the code.

- **The Room is a stage of the rack that folds every channel onto the
  front pair, and it needs a head file to do anything.** `FeqRoom`
  (`room.h`, `room.cpp`, `room_kernels.cpp`) runs after Bass Punch and
  before Dimension: each channel with a speaker on the ring goes through
  the head's ear responses for its direction plus four image-source wall
  reflections, the LFE is low-passed into both ears, and channels 2 and up
  leave silent; everything below it then runs on the binaural pair. The
  kernels are built on the control thread and adopted through an atomic
  exchange, warmed for the convolver's warm-up and faded in over its
  blend, and the sets the audio thread finishes with are handed back to be
  freed (`retired`), never freed on the audio thread. The engine rebuilds
  the whole chain on every rack change and `feq_chain_transfer_state` runs
  on the audio thread at the swap, so the room is part of that handover
  (`feq_room_transfer`: the previous room's live set and tail move to the
  prepared one, whose own set goes back into `handoff` to be adopted as the
  replacement) — without it every dial move put one partition of silence
  into the sound, and the surround alignment lines (`denoise_align`,
  `punch_align`) emptied the same way; `chain_transfer_test.cpp` and
  `chain_surround_test.cpp` hold both. The card's eleven classic rooms
  (`roomPresets.ts`) are pinned by value in `dspRoomPresets.test.ts` and
  again in `room_presets_test.cpp`, which runs the engine's room through
  them: retune a room on both sides in one commit. `ROOM_PRESETS` in
  `chain.ts` is wire order (the engine logs the index), so an index keeps
  its meaning for good: the eleven and `custom` are the first twelve, the six
  featured rooms came after `custom` was already the twelfth and stand after
  it, and anything newer goes after them — never between. Saved rooms
  (`savedRooms.ts`) keep the shape and never the head, like the presets, and
  a save never replaces a room of the same name: it is numbered
  (`uniqueRoomName`). Bass management
  (`bass_management`, `crossover_hz`, the twenty-fourth and twenty-fifth of
  the room's forty-two wire scalars; `FEQ_CHAIN_PARAM_LEAD` was 140 when
  they landed and is 158 now) is a Linkwitz-Riley 4th-order
  high-pass on every speaker channel and the same low-pass on their sum
  into the sub's path, both ears alike at unity; its coefficients ride the
  kernel set (so a crossover change lands with the set), its histories live
  on the room and cross a handover; the LFE keeps its own 120 Hz one-pole.
  Like the head it is the listener's: no preset or saved room touches it.
  The music upmix (`music_upmix`, `upmix_amount`, the two scalars after
  those; LEAD 142) applies only to a two-channel stream on the front pair:
  the kernel set then holds a kernel for every speaker at the speaker's own
  index, and `feq_room_process` derives seven feeds from the pair — the
  fronts untouched, the centre `0.25·amount·(L+R)`, the side signal
  `0.5·(L−R)` high-passed at 150 Hz through a ring to the sides (10 ms,
  `0.8·amount`, opposite polarities) and the rears (22 ms, `0.6·amount`,
  low-passed at 6 kHz) — and renders each through `render_source`, which
  is also the surround path. The engine reports the state as `music`
  (`ROOM_STATES` on the app side), and the 7.1 offer treats it as a stereo
  fold like `front-stage`. After the upmix's two come each speaker's own
  distance (`speaker_distance_m[7]`, 0 meaning the ring's) and eight mutes
  (`mute[8]`, the sub's last; LEAD 157). The nearest speaker that will be
  heard is the kernel's origin: it arrives at once and at unity, every
  other speaker later by its extra path and quieter by inverse distance
  (`arrivals_for`'s `reference`, capped at half the kernel so a far
  speaker never falls off its end), and the reflections keep their
  geometry from that origin — with every speaker on the ring nothing
  changes, which is what keeps `room_presets_test.cpp` true. A muted
  speaker gets no kernel and the muted sub a zero gain; a room with every
  speaker muted is still active (latency, status). On the card the selected
  speaker's pane (`DspRoomSpeakerPanel`) is always there and becomes a
  speaker's on the press itself; travel past `PRESS_TRAVEL_PX` makes the
  press a drag; Solo is spelled as mutes on the other six
  and never the sub, whose path carries every speaker's managed bass. Held by `room_test.cpp`: nothing after the direct
  sound on a dead-walled front stage, a later ring with the upmix, no side
  signal from a mono record. Which channel is
  which speaker comes from the stream's mask (`speaker_of_channel`), the
  head from `fluideq-room-head.txt` beside the rack (`room_head.h`, written
  by main from the rack message itself — `roomHeadOnWire` — only when the
  head changes, because the engine reloads every output on any write in
  that folder), and the twenty-three room scalars ride the wire before the
  surround switch (`FEQ_CHAIN_PARAM_LEAD` is 138). No head, or a mono
  stream, or no channel with a speaker, and the room is inactive whatever
  its switch says — `feq_chain_room_active` says which, the status carries
  `channels` and `room` (`off`, `no-head`, `front-stage`, `5.1`, `7.1`,
  `on`) for the card's chip, and the engine log gets one `room on/off:`
  line per chain build. The shipped heads are MIT KEMAR at three sizes
  (`build-room-heads.ts` from the compact set, mirrored for the left half;
  `assets/room/heads/LICENSES.md`), never HeSuVi's recordings, and
  diffuse-field equalised at build: the raw measurement carries the dummy
  head's ear-canal resonance (+9 dB at 2.5 kHz, -7 dB at 100 Hz on the
  average over the ring), headphones deliver to the listener's own ear
  canal, and the room sounded "mid-like" with it counted twice. The
  average over every direction and ear is inverted (third-octave smoothed,
  80 Hz to 16 kHz, ±12 dB, minimum phase) and `roomHeadsDiffuseField.test.ts`
  holds each head flat within 2.5 dB on that average — rebuild the heads
  with the script, never edit the files. Held by
  `room_test.cpp` (a synthetic head whose delays are known frame counts:
  the left speaker reaches the right ear 16 frames later at 48 kHz, dead
  walls leave nothing after the direct path, a wall change mid-stream
  makes no step beyond either steady room's) and `chain_surround_test.cpp`
  (a six-channel chain folds and reports +512 frames).

- **A head is a filter, and the Room is as loud at 192 kHz as at 48.** It was
  not: `build-room-heads.ts` resampled the heads as if they were sounds —
  the taps kept their height, so a block with twice the taps summed to twice
  as much — and the engine's 192 kHz doubling did the same. A 1 kHz tone
  left the room at -3.8 dB on a 48 kHz output, +2.2 dB at 96 and +8.3 dB at
  192, on both renderers, and the large head played about 1 dB louder than
  the small one inside Fit, where the louder of two sounds is the one that
  gets picked. Every block is now levelled by the inverse of its resampling
  ratio (the rate's and the head size's), anchored so the medium head's
  48 kHz block is the numbers it shipped as; the doubling halves
  (`head_response`, `RoomInterpolation`). `room_profiles_test.cpp` holds the
  same tone within 0.3 dB across the eight rates on both renderers.

- **Faster than its heads, the Room renders at a head's rate between a
  converter's two halves.** A 2.0.0 report came from a DAC at 384 kHz, where
  the card blamed a missing head and the room passed everything through:
  the heads ship at 44.1, 48 and 96 kHz and only 192 had a way to one. Now
  88.2, 176.4 and 352.8 kHz render at 44.1 and 384 kHz at 96
  (`feq_room_head_rate`, the one table the engine's head reader, the
  Library host's and the room all go by; 192 still doubles the 96 block).
  `RoomRate` (`room_rate.h`) takes the room's input down by the integer
  factor and its two ears back up: one linear-phase Kaiser sinc, 100 dB
  down, flat to 20 kHz and stopped from the room's rate less 20 kHz, so
  nothing heard aliases or images — 139 to 553 taps at a 44.1 kHz room, 45
  at 96. Its delay is the filter's length less one exactly, so the room
  reports its partition times the factor plus that. A handover swaps the
  converter's histories with the rest (`feq_room_transfer`), and a room that
  stops rendering starts it clean when it renders again. Interpolating the
  head four or eight times is not the way: the classic renderer's 2048 taps
  would be 5.3 ms at 384 kHz, too short for its walls, and either renderer
  would do four to sixty-four times the work for an octave no measurement
  carries. Neither converter the core had serves
  (`resampler.h` is not for the audio thread and has no fixed delay;
  `oversample.h` stops at 4x and needs whole multiples of its factor). A
  stereo 10 ms block costs 0.05 ms at 88.2 kHz, 0.10 at 176.4 and 384, 0.18
  at 352.8 on a performance core — eight partial sums and the folded
  symmetric filter, because MSVC under `/fp:precise` vectorises neither.
  `room_rate_test.cpp` holds the converter alone (its delay at 1 and 19.5
  kHz, any block length, a tone that would fold under 20 kHz 90 dB down,
  a handover), and `room_converted_test.cpp` the room through it sample for
  sample against the room at its head's rate behind a converter of its own:
  both renderers, game mode, a handover, switched off and on. At the rates
  with a head the room runs the same code as before, and rendered byte for
  byte what the version before it did.

- **The Library's DSP host reads the room's head from the shipped folder,
  not from the wire.** The host is spawned with `--room-heads <dir>`
  (`supervisor.ts`, `roomHeadsDir()`), and `apply_room_head` in the host's
  `host_device.cpp` parses `<dir>/<small|medium|large>.txt` with the
  engine's own `room_head.cpp` (shared through the `fluideq-dsp-host`
  target's sources) whenever the settings arrive with the room on and a head
  it has not loaded; a head file that cannot be read leaves the room
  inactive and a line on stderr. The head text travels twice — main writes
  it beside the engine's rack, the host reads it from assets — because the
  engine reloads every output on any write in its folder and the host has no
  folder.

- **An output's format is set to 7.1 for the Room through PolicyConfig, not
  the registry, and only where the driver takes it.**
  `windows-audio-format.ps1` reads an output's shared-mode format, asks the
  driver in exclusive mode whether it takes a 7.1 format at the output's own
  depth or the three common ones (or whether Windows already knows the
  output as six or more physical speakers), and sets or restores the format
  through `IPolicyConfig::SetDeviceFormat` — the call Sound settings makes,
  no administrator, Windows restarts the streams itself. `outputFormat.ts`
  remembers the first "before" per output in `output-formats.json` under
  userData so Undo puts back exactly that; `RoomOutputNotice` offers the
  press only when the engine's status says the room is folding a stereo
  stream on the output being played through (`front-stage`) and the driver
  said yes, and steps aside for the engine notice. Ivan's outputs all say no
  (a USB headset dongle and a Realtek jack), so the notice was tested and
  not seen; it reuses the engine notice's layout.

- **On a Mac the Room's channels are the output's own stream, and surround is
  told from stereo by the sound.** Core Audio's stereo tap mixes everything
  down, so an output Audio MIDI Setup has as 5.1 or 7.1 is tapped at its
  stream instead (`native/mac-engine/src/output_speakers.cpp`), its channels
  put in the order of Windows' mask by the labels macOS gives them
  (`speaker_layout.cpp`) and the shared engine left as it is. It is handed the
  speakers and nothing else: `room_build_kernels` stands aside for a stream
  with a channel it has no speaker for, and 5.1 on an HDMI output comes in
  eight. The others play as they came, or are folded into their neighbours
  when they are heights or a back centre. Such an output also hands over every
  channel whatever plays: a song arrives as six channels, four of them silent,
  which would never be spread round the room and would read as 5.1 on the
  page. So the I/O thread listens (`surround_sound.h`) and, for
  stereo, the engine turns off the rack's every-channel switch on its way to
  the graph (`keep_to_the_front`), the one the Room holds on. A chain value
  added after the Room's moves that switch's index: the engine reads its own
  change back and leaves the rack alone if it missed, and
  `mac-engine-surround` fails. The two racks have the same delay and different
  widths, so they cross over (`Graph::adopt_state`); `graph_crossing_test.cpp`
  holds it on every platform.
