#[[
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
]]

# The system-wide engine: an audio effect Windows loads into audiodg.exe for
# every output it is attached to, plus the helper that attaches it. Windows
# only, and deliberately split from the DSP host: the host is a process FluidEQ
# owns, the effect is code running inside somebody else's.

add_library(fluideq-engine-config STATIC src/config.cpp src/config_grammar.cpp
  src/programme.cpp src/endpoint_config.cpp)
target_include_directories(fluideq-engine-config PUBLIC include
  PRIVATE ../dsp-core/include) # Shared chain wire bounds used by the parser.
target_link_libraries(fluideq-engine-config PRIVATE feq_strict)

add_executable(fluideq-engine-config-test tests/config_test.cpp)
target_link_libraries(fluideq-engine-config-test PRIVATE fluideq-engine-config feq_strict)
add_test(NAME engine-config COMMAND fluideq-engine-config-test)

# Whether the process holds an older C++ runtime than the voice library can
# run on, brought there by another program's effect.
add_executable(fluideq-engine-foreign-runtime-test
  tests/foreign_runtime_test.cpp src/foreign_runtime.cpp)
target_link_libraries(fluideq-engine-foreign-runtime-test PRIVATE feq_strict)
add_test(NAME engine-foreign-runtime COMMAND fluideq-engine-foreign-runtime-test)

add_executable(fluideq-engine-log-test tests/log_test.cpp src/log.cpp src/paths.cpp)
target_link_libraries(fluideq-engine-log-test PRIVATE feq_strict ole32 shell32)
add_test(NAME engine-log COMMAND fluideq-engine-log-test)

# The DSP side of the engine: reading an impulse response off disk, designing
# a graphic-EQ FIR from a resolved `Chain`, and the per-output processing
# graph that runs both of them alongside the biquads.
add_library(fluideq-engine-dsp STATIC
  src/wav.cpp src/graphic_eq.cpp src/curve_phase.cpp src/dsp_chain.cpp src/graph.cpp
  src/graph_handover.cpp src/graph_reclaim.cpp src/iir_cascade.cpp src/curve_stage.cpp
  src/graph_stages.cpp src/eq_phase.cpp src/linear_bands.cpp src/output_guard.cpp
  src/output_guard_level.cpp
  src/leveling_board.cpp src/channel_layout.cpp src/room_head.cpp
  src/room_recording_file.cpp
  src/input_history.cpp
  src/source_analysis.cpp
  src/split_board.cpp src/split_transport.cpp src/split_file.cpp src/split_reader.cpp src/split_tap.cpp
  # Share Audio's interpolation kernel, which the second output's reader
  # follows the main output's clock through too.
  ../remote-audio-playback/src/sinc_kernel.cpp)
target_include_directories(fluideq-engine-dsp PRIVATE ../remote-audio-playback/src)
# PUBLIC on both: `graphic_eq.h`'s `design_graphic_kernel` takes a
# `GraphicPoint` and `graph.h` takes a `Chain` — both defined in
# fluideq-engine-config's public header, so anything that links this library
# needs that include path too. `graph.h` names `FeqBiquadState` and
# `FeqConvolver` in its own members, so fluideq-dsp-core's headers are part of
# this library's interface for the same reason.
target_link_libraries(fluideq-engine-dsp
  PUBLIC fluideq-dsp-core fluideq-engine-config)
# advapi32: the split transport reads who owns the named objects it opens.
target_link_libraries(fluideq-engine-dsp PRIVATE feq_strict bcrypt advapi32)

# The second output played straight from the main output's engine: the file
# the app writes, the ring between the two, and the reader keeping time with a
# writer on another clock.
add_executable(fluideq-engine-split-test tests/split_test.cpp)
target_link_libraries(fluideq-engine-split-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-split COMMAND fluideq-engine-split-test)

add_executable(fluideq-engine-split-lifecycle-test tests/split_lifecycle_test.cpp)
target_link_libraries(fluideq-engine-split-lifecycle-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-split-lifecycle COMMAND fluideq-engine-split-lifecycle-test)

add_executable(fluideq-engine-split-graph-test tests/split_graph_test.cpp)
target_link_libraries(fluideq-engine-split-graph-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-split-graph COMMAND fluideq-engine-split-graph-test)

add_executable(fluideq-engine-split-process-test tests/split_process_test.cpp)
target_link_libraries(fluideq-engine-split-process-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-split-process COMMAND fluideq-engine-split-process-test)

add_executable(fluideq-engine-split-lease-test tests/split_lease_test.cpp)
target_link_libraries(fluideq-engine-split-lease-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-split-lease COMMAND fluideq-engine-split-lease-test)
set_tests_properties(engine-split-lease engine-split-process PROPERTIES TIMEOUT 30)

add_executable(fluideq-engine-output-contract-test tests/output_contract_test.cpp)
target_link_libraries(fluideq-engine-output-contract-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-output-contract COMMAND fluideq-engine-output-contract-test)

add_executable(fluideq-engine-wav-test tests/wav_test.cpp)
target_link_libraries(fluideq-engine-wav-test PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-wav COMMAND fluideq-engine-wav-test)

add_executable(fluideq-engine-graphic-eq-test tests/graphic_eq_test.cpp)
target_link_libraries(fluideq-engine-graphic-eq-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-graphic-eq COMMAND fluideq-engine-graphic-eq-test)

add_executable(fluideq-engine-phase-test tests/phase_test.cpp src/chain_signature.cpp src/paths.cpp src/log.cpp)
target_link_libraries(fluideq-engine-phase-test PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-phase COMMAND fluideq-engine-phase-test)

# The graph's biquads, preamp and state carry-over. Split from the
# convolution checks below: one file holding both was past the 500-line limit,
# and the two halves ask different questions — this one measures level in
# decibels, the other measures where in time a tap lands.
# A band kept to one ear: the `Channel:` lines read, the ear found in the
# stream's layout, and the band run on that channel alone.
add_executable(fluideq-engine-channels-test tests/config_channels_test.cpp)
target_link_libraries(fluideq-engine-channels-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-channels COMMAND fluideq-engine-channels-test)

add_executable(fluideq-engine-graph-test tests/graph_test.cpp)
target_link_libraries(fluideq-engine-graph-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-graph COMMAND fluideq-engine-graph-test)
add_executable(fluideq-engine-output-transition-test tests/output_transition_test.cpp)
target_link_libraries(fluideq-engine-output-transition-test PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-output-transition COMMAND fluideq-engine-output-transition-test)
# The curves stage: the exact delay it is with no curve, and every way into
# and out of a curve without a click, a gap or a burst of work.
add_executable(fluideq-engine-curve-stage-test tests/curve_stage_test.cpp)
target_link_libraries(fluideq-engine-curve-stage-test PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-curve-stage COMMAND fluideq-engine-curve-stage-test)

add_executable(fluideq-engine-output-guard-test tests/output_guard_test.cpp)
target_link_libraries(fluideq-engine-output-guard-test PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-output-guard COMMAND fluideq-engine-output-guard-test)

# Punch: the level held over where the peaks fit for the final limiter to take
# off every peak, its two returns, and the config line that asks for it.
add_executable(fluideq-engine-punch-test tests/punch_test.cpp
  src/chain_signature.cpp src/paths.cpp src/log.cpp)
target_link_libraries(fluideq-engine-punch-test PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-punch COMMAND fluideq-engine-punch-test)

# Auto normalize's level for an edit, worked out before the edit is heard: the
# history the audio thread keeps, the two replays, and the handover taking it.
add_executable(fluideq-engine-level-prediction-test
  tests/level_prediction_test.cpp src/level_prediction.cpp src/level_quick_look.cpp
  src/chain_signature.cpp src/paths.cpp src/log.cpp)
target_link_libraries(fluideq-engine-level-prediction-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-level-prediction
  COMMAND fluideq-engine-level-prediction-test)

# The same for a preset switch, where the rack is another too: the music kept
# as it arrives, the level judged through the whole chain, the first look and
# what an output remembers of a chain it has played.
add_executable(fluideq-engine-level-whole-chain-test
  tests/level_whole_chain_test.cpp src/level_prediction.cpp src/level_quick_look.cpp
  src/chain_signature.cpp src/paths.cpp src/log.cpp)
target_link_libraries(fluideq-engine-level-whole-chain-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-level-whole-chain
  COMMAND fluideq-engine-level-whole-chain-test)

# And the switch itself taking that level at the handover: remembered, at a
# first look, settled; crossing over or carried across; never a click.
add_executable(fluideq-engine-level-handover-test
  tests/level_handover_test.cpp src/level_prediction.cpp src/level_quick_look.cpp
  src/chain_signature.cpp src/paths.cpp src/log.cpp)
target_link_libraries(fluideq-engine-level-handover-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-level-handover
  COMMAND fluideq-engine-level-handover-test)

# An EQ edit's first look, on the passage that set the level, and the way
# back to a sound: the distance its level came, taken the other way.
add_executable(fluideq-engine-level-quick-look-test
  tests/level_quick_look_test.cpp src/level_prediction.cpp src/level_quick_look.cpp
  src/chain_signature.cpp src/paths.cpp src/log.cpp)
target_link_libraries(fluideq-engine-level-quick-look-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-level-quick-look
  COMMAND fluideq-engine-level-quick-look-test)

# How a level an edit waits for reaches the guard: eased in when it arrives
# after the edit, a drag's looks joined into one ramp.
add_executable(fluideq-engine-level-glide-test tests/level_glide_test.cpp)
target_link_libraries(fluideq-engine-level-glide-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-level-glide COMMAND fluideq-engine-level-glide-test)

# Louder music takes the level down once, and a song heard before plays at
# the level it asked then (song_level_memory.h).
add_executable(fluideq-engine-song-level-test tests/song_level_test.cpp)
target_link_libraries(fluideq-engine-song-level-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-song-level COMMAND fluideq-engine-song-level-test)

add_executable(fluideq-engine-graph-slot-test tests/graph_slot_test.cpp)
target_link_libraries(fluideq-engine-graph-slot-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-graph-slot COMMAND fluideq-engine-graph-slot-test)

add_executable(fluideq-engine-graph-convolution-test
  tests/graph_convolution_test.cpp)
target_link_libraries(fluideq-engine-graph-convolution-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-graph-convolution
  COMMAND fluideq-engine-graph-convolution-test)

# The DSP rack running system-wide: the file the app writes, what the DLL
# decodes out of it, and where the rack sits relative to the EQ. Its own
# binary because its fixture is a line frozen from the TypeScript encoder —
# the only thing that can catch the two sides disagreeing about the layout.
add_executable(fluideq-engine-dsp-chain-test tests/dsp_chain_test.cpp)
target_link_libraries(fluideq-engine-dsp-chain-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-dsp-chain COMMAND fluideq-engine-dsp-chain-test)
# Footsteps' trailer, from lines the TypeScript encoder wrote: read where it
# stands, refused whole when it is one the engine does not know.
add_executable(fluideq-engine-footsteps-line-test tests/footsteps_line_test.cpp)
target_link_libraries(fluideq-engine-footsteps-line-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-footsteps-line COMMAND fluideq-engine-footsteps-line-test)

add_executable(fluideq-engine-gaming-stability-test tests/gaming_stability_test.cpp)
target_link_libraries(fluideq-engine-gaming-stability-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-gaming-stability COMMAND fluideq-engine-gaming-stability-test
  ${CMAKE_BINARY_DIR}/gaming-stability-fixtures.txt)
add_test(NAME engine-heroes-cues COMMAND fluideq-engine-gaming-stability-test
  ${CMAKE_BINARY_DIR}/gaming-stability-fixtures.txt --heroes
  ${CMAKE_CURRENT_SOURCE_DIR}/../../assets/room/heads/large.txt)
# Dynamics' trailer, from lines the TypeScript encoder wrote, likewise.
add_executable(fluideq-engine-dynamics-line-test tests/dynamics_line_test.cpp)
target_link_libraries(fluideq-engine-dynamics-line-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-dynamics-line COMMAND fluideq-engine-dynamics-line-test)
# The knob EQ's trailer, from lines the TypeScript encoder wrote, likewise.
add_executable(fluideq-engine-knob-eq-line-test tests/knob_eq_line_test.cpp)
target_link_libraries(fluideq-engine-knob-eq-line-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-knob-eq-line COMMAND fluideq-engine-knob-eq-line-test)
# Dialogue's trailer, from lines the TypeScript encoder wrote, likewise.
add_executable(fluideq-engine-dialogue-line-test tests/dialogue_line_test.cpp)
target_link_libraries(fluideq-engine-dialogue-line-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-dialogue-line COMMAND fluideq-engine-dialogue-line-test)
# Dialogue's AI voices with nothing else asking for the model; skips itself
# where the model and its runtime are not named.
add_executable(fluideq-engine-dialogue-voice-test tests/dialogue_voice_test.cpp)
target_link_libraries(fluideq-engine-dialogue-voice-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-dialogue-voice COMMAND fluideq-engine-dialogue-voice-test)
# Each band's Saturation trailer, from lines the TypeScript encoder wrote.
add_executable(fluideq-engine-band-drive-line-test tests/band_drive_line_test.cpp)
target_link_libraries(fluideq-engine-band-drive-line-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-band-drive-line COMMAND fluideq-engine-band-drive-line-test)
# A microphone's Voice trailer, from lines the TypeScript encoder wrote.
add_executable(fluideq-engine-voice-line-test tests/voice_line_test.cpp)
target_link_libraries(fluideq-engine-voice-line-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-voice-line COMMAND fluideq-engine-voice-line-test)
# Every mic profile through the engine's graph: the limiter holds its ceiling
# on a loud voice and the gate leaves a quiet room quiet.
add_executable(fluideq-engine-mic-profiles-test tests/mic_profiles_test.cpp)
target_link_libraries(fluideq-engine-mic-profiles-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-mic-profiles COMMAND fluideq-engine-mic-profiles-test)
add_executable(fluideq-engine-graph-crossing-test tests/graph_crossing_test.cpp)
target_link_libraries(fluideq-engine-graph-crossing-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-graph-crossing COMMAND fluideq-engine-graph-crossing-test)

# The EQ and the rack measured at 44.1, 48, 96 and 192 kHz: every other
# measured test builds its graph at 48 kHz, so a rate assumption would pass
# all of them and be heard only on somebody's 96 kHz DAC.
add_executable(fluideq-engine-rate-sweep-test tests/rate_sweep_test.cpp)
target_link_libraries(fluideq-engine-rate-sweep-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-rate-sweep COMMAND fluideq-engine-rate-sweep-test)

# Song leveling on the engine side: the programme file the app writes, the
# memory an output keeps across locks, and the song each announcement ends.
add_executable(fluideq-engine-leveling-test tests/leveling_board_test.cpp)
target_link_libraries(fluideq-engine-leveling-test
  PRIVATE fluideq-engine-dsp feq_strict)
add_test(NAME engine-leveling COMMAND fluideq-engine-leveling-test)

# The effect itself: the DLL Windows loads into audiodg.exe once per output it
# is attached to. `FluidEQ-Engine` rather than the target's name because this
# file's name is what someone debugging a broken audio stack reads out of the
# module list of a process they did not start.
add_library(fluideq-engine SHARED
  src/apo.cpp src/apo_identity.cpp src/apo_endpoint.cpp
  src/apo_format.cpp src/apo_process.cpp
  src/watcher.cpp src/watcher_load.cpp src/watcher_log.cpp src/watcher_level.cpp
  src/watcher_source.cpp src/foreign_runtime.cpp
  src/level_prediction.cpp src/level_quick_look.cpp src/owner_link.cpp src/config_file.cpp
  src/status_file.cpp src/status_json.cpp src/block_timing.cpp
  src/analysis_link.cpp src/analysis_snapshot.cpp src/channel_meter.cpp
  src/chain_signature.cpp src/paths.cpp src/log.cpp src/dll.cpp
  # Exports by name, and a version resource so the module list can say whose
  # this is.
  src/engine.def src/engine.rc)
target_link_libraries(fluideq-engine PRIVATE
  fluideq-engine-config fluideq-engine-dsp feq_strict
  # `audiomediatypecrt` is the static library that carries
  # `CreateAudioMediaType`; there is no DLL to import it from.
  ole32 propsys mmdevapi shell32 bcrypt audiomediatypecrt)
set_target_properties(fluideq-engine PROPERTIES
  OUTPUT_NAME "FluidEQ-Engine"
  RUNTIME_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}/bin"
  RUNTIME_OUTPUT_DIRECTORY_DEBUG "${CMAKE_BINARY_DIR}/bin"
  RUNTIME_OUTPUT_DIRECTORY_RELEASE "${CMAKE_BINARY_DIR}/bin")
set_source_files_properties(src/engine.rc PROPERTIES COMPILE_DEFINITIONS
  "FEQ_ENGINE_VERSION_STRING=\"${FEQ_CORE_VERSION}\"")

# Whether FluidEQ is running, as the effect sees it: a real named pipe served
# from the test and closed under the link, which is the one thing that has to
# work — a fake would pass with the overlapped read never armed.
add_executable(fluideq-engine-owner-link-test
  tests/owner_link_test.cpp src/owner_link.cpp)
target_link_libraries(fluideq-engine-owner-link-test PRIVATE feq_strict)
add_test(NAME engine-owner-link COMMAND fluideq-engine-owner-link-test)

# The status file the effect writes for the app: its exact text, which a
# TypeScript parser on the other side has to agree with, and the count that
# lets several instances on one output share it. paths.cpp for the root the
# file goes in; shell32 and ole32 are what that root is looked up with.
add_executable(fluideq-engine-status-test
  tests/status_test.cpp src/status_json.cpp src/status_file.cpp
  src/block_timing.cpp src/paths.cpp)
target_link_libraries(fluideq-engine-status-test
  PRIVATE feq_strict shell32 ole32)
add_test(NAME engine-status COMMAND fluideq-engine-status-test)

# How long a microphone's rack plays out on silence, at every rate.
add_executable(fluideq-engine-silence-flush-test tests/silence_flush_test.cpp)
target_link_libraries(fluideq-engine-silence-flush-test PRIVATE feq_strict)
add_test(NAME engine-silence-flush COMMAND fluideq-engine-silence-flush-test)

# Which channel is the subwoofer feed, from the stream's mask: the exciter
# leaves that one alone, and a rule off by one buzzes a subwoofer.
add_executable(fluideq-engine-channel-layout-test
  tests/channel_layout_test.cpp src/channel_layout.cpp)
# The config library for `ChannelSelection`, which `selected_channels` reads
# a band's `Channel:` line from.
target_link_libraries(fluideq-engine-channel-layout-test
  PRIVATE fluideq-engine-config feq_strict)
add_test(NAME engine-channel-layout
  COMMAND fluideq-engine-channel-layout-test)

# Each channel of a 5.1 or 7.1 output, between the audio thread that writes them
# and the display connection that reads: the levels themselves, and that no
# reading is ever of two moments at once.
add_executable(fluideq-engine-channel-meter-test
  tests/channel_meter_test.cpp src/channel_meter.cpp)
target_link_libraries(fluideq-engine-channel-meter-test
  PRIVATE feq_strict Threads::Threads)
add_test(NAME engine-channel-meter
  COMMAND fluideq-engine-channel-meter-test)

# The head file the app writes for the room: a missing block or a short one
# must read as "no head", never as a head of zeros.
add_executable(fluideq-engine-room-head-test
  tests/room_head_test.cpp src/room_head.cpp)
# The room's own rate table (`feq_room_head_rate`) decides which block is read.
target_link_libraries(fluideq-engine-room-head-test
  PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME engine-room-head COMMAND fluideq-engine-room-head-test)

# A recorded room's file: the app's own bytes, and every way one can be broken.
add_executable(fluideq-engine-room-recording-test
  tests/room_recording_file_test.cpp src/room_recording_file.cpp)
target_link_libraries(fluideq-engine-room-recording-test
  PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME engine-room-recording COMMAND fluideq-engine-room-recording-test)

# The DLL tests load the built module directly, so they take the path
# CMake put it at rather than one spelled out here.
#
# The COM surface, standalone processing, and aggregated endpoint processing
# exercise different host contracts and are kept in separate binaries.
add_executable(fluideq-engine-dll-smoke-test tests/dll_smoke_test.cpp)
target_link_libraries(fluideq-engine-dll-smoke-test
  PRIVATE feq_strict ole32 audiomediatypecrt)
add_test(NAME engine-dll-smoke
  COMMAND fluideq-engine-dll-smoke-test $<TARGET_FILE:fluideq-engine>)

add_executable(fluideq-engine-dll-process-test tests/dll_process_test.cpp)
target_link_libraries(fluideq-engine-dll-process-test
  PRIVATE feq_strict ole32 audiomediatypecrt)
add_test(NAME engine-dll-process
  COMMAND fluideq-engine-dll-process-test $<TARGET_FILE:fluideq-engine>)

add_executable(fluideq-engine-dll-aggregation-test tests/dll_aggregation_test.cpp)
target_link_libraries(fluideq-engine-dll-aggregation-test
  PRIVATE feq_strict ole32 propsys audiomediatypecrt)
add_test(NAME engine-dll-aggregation
  COMMAND fluideq-engine-dll-aggregation-test $<TARGET_FILE:fluideq-engine>)

add_executable(fluideq-engine-dll-split-test tests/dll_split_test.cpp)
target_link_libraries(fluideq-engine-dll-split-test
  PRIVATE fluideq-engine-dsp feq_strict ole32 propsys audiomediatypecrt)
add_test(NAME engine-dll-split
  COMMAND fluideq-engine-dll-split-test $<TARGET_FILE:fluideq-engine>)

# A recorded room, from the app's own line and the shipped files to the sound.
add_executable(fluideq-engine-dll-room-recording-test
  tests/dll_room_recording_test.cpp)
target_link_libraries(fluideq-engine-dll-room-recording-test
  PRIVATE feq_strict ole32 propsys audiomediatypecrt)
add_test(NAME engine-dll-room-recording
  COMMAND fluideq-engine-dll-room-recording-test $<TARGET_FILE:fluideq-engine>
  ${CMAKE_CURRENT_SOURCE_DIR}/../../assets/room/heads/medium.txt
  ${CMAKE_CURRENT_SOURCE_DIR}/../../assets/room/recorded/361899759.fqroom)

# Each channel of an 8-channel output, as FluidEQ is told them.
add_executable(fluideq-engine-dll-channel-meter-test
  tests/dll_channel_meter_test.cpp)
target_link_libraries(fluideq-engine-dll-channel-meter-test
  PRIVATE feq_strict ole32 propsys audiomediatypecrt)
add_test(NAME engine-dll-channel-meter
  COMMAND fluideq-engine-dll-channel-meter-test $<TARGET_FILE:fluideq-engine>
  ${CMAKE_CURRENT_SOURCE_DIR}/../../assets/room/heads/medium.txt
  ${CMAKE_CURRENT_SOURCE_DIR}/../../assets/room/recorded/361899759.fqroom)

# Auto normalize's level carried from one lock of an output to the next.
add_executable(fluideq-engine-dll-level-test tests/dll_level_test.cpp)
target_link_libraries(fluideq-engine-dll-level-test
  PRIVATE feq_strict ole32 propsys audiomediatypecrt)
add_test(NAME engine-dll-level
  COMMAND fluideq-engine-dll-level-test $<TARGET_FILE:fluideq-engine>)

# The engine carries nothing that depends on the folder it was built in, or
# every release offers an engine update for an engine that did not change.
add_executable(fluideq-engine-repro-test tests/repro_test.cpp)
target_link_libraries(fluideq-engine-repro-test PRIVATE feq_strict)
add_test(NAME engine-repro
  COMMAND fluideq-engine-repro-test $<TARGET_FILE:fluideq-engine>)

# The decision the setup helper makes about an endpoint, with no Windows API
# anywhere near it. Split out from the helper's executable so the rules that
# decide what happens to somebody else's audio driver can be exercised on
# fixtures instead of on their speakers.
add_library(fluideq-engine-setup-core STATIC
  setup/fx_list.cpp setup/fx_modes.cpp setup/json.cpp setup/multi_sz.cpp
  setup/attach_outcome.cpp setup/com_paths.cpp setup/service_restart.cpp
  setup/retry.cpp setup/slot_report.cpp setup/capture_slots.cpp
  setup/own_effects.cpp setup/apo_names.cpp setup/output_effects.cpp
  setup/value_guard.cpp)
target_link_libraries(fluideq-engine-setup-core PRIVATE feq_strict)

# An output's own effects taken off and put back (`output_effects.h`): the
# plan in each generation the engine can sit in, what the writer's guard lets
# it remove and what it refuses, and the way back after somebody else wrote
# to the output in between.
add_executable(fluideq-engine-output-effects-test
  tests/output_effects_test.cpp)
target_link_libraries(fluideq-engine-output-effects-test
  PRIVATE fluideq-engine-setup-core feq_strict)
add_test(NAME engine-output-effects
  COMMAND fluideq-engine-output-effects-test)

# A microphone's own effects taken off and put back (`own_effects.h`): the
# plan against the shapes real mics have, the vendor's values never
# rewritten, and what Windows then runs.
add_executable(fluideq-engine-own-effects-test tests/own_effects_test.cpp)
target_link_libraries(fluideq-engine-own-effects-test
  PRIVATE fluideq-engine-setup-core feq_strict)
add_test(NAME engine-own-effects COMMAND fluideq-engine-own-effects-test)

# What an effect is called and who made it, from everything Windows keeps
# about its class id (`apo_names.h`), on the registrations of real machines.
add_executable(fluideq-engine-apo-names-test tests/apo_names_test.cpp)
target_link_libraries(fluideq-engine-apo-names-test
  PRIVATE fluideq-engine-setup-core feq_strict)
add_test(NAME engine-apo-names COMMAND fluideq-engine-apo-names-test)

# Where the engine may go on a microphone: GFX is never created on one, and a
# legacy-only mic reads its effect from LFX.
add_executable(fluideq-engine-capture-slots-test tests/capture_slots_test.cpp)
target_link_libraries(fluideq-engine-capture-slots-test
  PRIVATE fluideq-engine-setup-core feq_strict)
add_test(NAME engine-capture-slots COMMAND fluideq-engine-capture-slots-test)

# How often a failed engine command is tried, and that each try after the
# first waits for Windows audio to settle rather than for a clock.
add_executable(fluideq-engine-retry-test tests/retry_test.cpp)
target_link_libraries(fluideq-engine-retry-test
  PRIVATE fluideq-engine-setup-core feq_strict)
add_test(NAME engine-retry COMMAND fluideq-engine-retry-test)

# What an audio restart puts back when one of its steps fails. A fake stands
# in for the service control manager: the failure this guards against is a
# machine left with no sound until a reboot, which is not something to
# reproduce on real services.
add_executable(fluideq-engine-service-restart-test
  tests/service_restart_test.cpp)
target_link_libraries(fluideq-engine-service-restart-test
  PRIVATE fluideq-engine-setup-core feq_strict)
add_test(NAME engine-service-restart
  COMMAND fluideq-engine-service-restart-test)

# The two registry paths the effect is found by. Pinned in a test because a
# wrong one fails with no message anywhere: the install succeeds, the effect
# is attached, and audiodg.exe skips it — which is what the first build did.
add_executable(fluideq-engine-com-paths-test tests/com_paths_test.cpp)
target_link_libraries(fluideq-engine-com-paths-test
  PRIVATE fluideq-engine-setup-core feq_strict)
add_test(NAME engine-com-paths COMMAND fluideq-engine-com-paths-test)

add_executable(fluideq-engine-fx-list-test tests/fx_list_test.cpp)
target_link_libraries(fluideq-engine-fx-list-test
  PRIVATE fluideq-engine-setup-core feq_strict)
add_test(NAME engine-fx-list COMMAND fluideq-engine-fx-list-test)

# The processing modes beside an effect value, without which Windows lists
# the effect for discovery and never streams through it.
add_executable(fluideq-engine-fx-list-mode-test tests/fx_list_mode_test.cpp)
target_link_libraries(fluideq-engine-fx-list-mode-test PRIVATE fluideq-engine-setup-core feq_strict)
add_test(NAME engine-fx-list-mode COMMAND fluideq-engine-fx-list-mode-test)

add_executable(fluideq-engine-fx-list-apo-test tests/fx_list_apo_test.cpp)
target_link_libraries(fluideq-engine-fx-list-apo-test PRIVATE fluideq-engine-setup-core feq_strict)
add_test(NAME engine-fx-list-apo COMMAND fluideq-engine-fx-list-apo-test)

# The verdict a whole `--attach-all` run reaches, which is the half of the
# loop that can be tested without a registry: one endpoint that refuses to be
# read must not fail an install that worked everywhere else.
add_executable(fluideq-engine-attach-outcome-test tests/attach_outcome_test.cpp)
target_link_libraries(fluideq-engine-attach-outcome-test
  PRIVATE fluideq-engine-setup-core feq_strict)
add_test(NAME engine-attach-outcome
  COMMAND fluideq-engine-attach-outcome-test)

# The effects key made on a device that never had one, and taken away again
# (`setup/effects_key.h`), in a key of the test's own that has the
# permissions Windows gives a device's. What gets past those permissions is
# only tested in an elevated run, as on GitHub.
add_executable(fluideq-engine-effects-key-test tests/effects_key_test.cpp
  setup/effects_key.cpp setup/privilege.cpp)
target_include_directories(fluideq-engine-effects-key-test PRIVATE
  "${CMAKE_CURRENT_SOURCE_DIR}/setup")
target_link_libraries(fluideq-engine-effects-key-test
  PRIVATE feq_strict advapi32 ntdll)
add_test(NAME engine-effects-key COMMAND fluideq-engine-effects-key-test)

# Decoding the raw bytes of a registry string value, which is its own kind of
# bug: a `REG_MULTI_SZ` whose last entry has no terminator, or whose byte count
# is odd, is a heap over-read rather than a wrong effect list. Separate binary
# because the fixtures are byte buffers rather than endpoint shapes, and one
# file holding both was past the 500-line limit.
# Who sits in which effect slot, named, and how many are free — the report
# line that says whether the engine was added beside somebody's effect.
add_executable(fluideq-engine-slot-report-test tests/slot_report_test.cpp)
target_link_libraries(fluideq-engine-slot-report-test
  PRIVATE fluideq-engine-setup-core feq_strict)
add_test(NAME engine-slot-report COMMAND fluideq-engine-slot-report-test)

add_executable(fluideq-engine-multi-sz-test tests/multi_sz_test.cpp)
target_link_libraries(fluideq-engine-multi-sz-test
  PRIVATE fluideq-engine-setup-core feq_strict)
add_test(NAME engine-multi-sz COMMAND fluideq-engine-multi-sz-test)

# The digest of every DLL the helper installs, compiled into the helper so it
# installs nothing else (`setup/digest.h`). Run every build, after the engine
# is linked; the header is rewritten only when a digest changes.
set(FEQ_SHIPPED_DLLS_DIR "${CMAKE_CURRENT_BINARY_DIR}/generated")
add_custom_target(fluideq-engine-shipped-dlls
  COMMAND "${CMAKE_COMMAND}"
    "-DENGINE=$<TARGET_FILE:fluideq-engine>"
    "-DOUTPUT=${FEQ_SHIPPED_DLLS_DIR}/shipped_dlls.h"
    -P "${CMAKE_CURRENT_SOURCE_DIR}/setup/shipped_dlls.cmake"
  BYPRODUCTS "${FEQ_SHIPPED_DLLS_DIR}/shipped_dlls.h"
  VERBATIM)
add_dependencies(fluideq-engine-shipped-dlls fluideq-engine)

# The helper that installs the effect, attaches it to outputs and takes it all
# back out again. It ships beside the DLL and runs in place; nothing else in
# the product writes the registry.
add_executable(fluideq-engine-setup
  setup/main.cpp setup/commands.cpp setup/registry.cpp
  setup/com_registration.cpp setup/endpoints.cpp
  setup/elevate.cpp setup/services.cpp setup/acl.cpp setup/backup.cpp
  setup/slot_memory.cpp setup/digest.cpp setup/own_effects_commands.cpp
  setup/output_effects_commands.cpp setup/effects_key.cpp setup/privilege.cpp
  setup/fs.cpp setup/console.cpp setup/apo_lookup.cpp
  # The version resource is what the consent prompt shows the user before
  # they decide whether to let this program change their machine.
  setup/setup.rc)
add_dependencies(fluideq-engine-setup fluideq-engine-shipped-dlls)
target_include_directories(fluideq-engine-setup PRIVATE
  "${FEQ_SHIPPED_DLLS_DIR}")
target_link_libraries(fluideq-engine-setup PRIVATE
  fluideq-engine-setup-core feq_strict
  # advapi32: the registry, the service control manager and the security
  # descriptor. shell32: the known folders and the elevated relaunch. ole32:
  # the device enumerator. version: the installed DLL's version resource, and
  # every effect's the status names.
  # bcrypt: the digest every DLL is checked against before it is installed.
  # ntdll: `NtDeleteKey` (`effects_key.cpp`).
  advapi32 shell32 ole32 version bcrypt ntdll)

# The digests the helper was built with are the build's own: the engine it
# shipped beside hashes to what it expects, a DLL it never shipped with has
# no digest at all, and the hash itself is SHA-256 (a published test vector).
add_executable(fluideq-engine-digest-test tests/digest_test.cpp setup/digest.cpp)
add_dependencies(fluideq-engine-digest-test fluideq-engine-shipped-dlls)
target_include_directories(fluideq-engine-digest-test PRIVATE
  "${FEQ_SHIPPED_DLLS_DIR}" "${CMAKE_CURRENT_SOURCE_DIR}/setup")
target_link_libraries(fluideq-engine-digest-test PRIVATE feq_strict bcrypt)
add_test(NAME engine-digest
  COMMAND fluideq-engine-digest-test $<TARGET_FILE:fluideq-engine>)
set_target_properties(fluideq-engine-setup PROPERTIES
  OUTPUT_NAME "FluidEQ-Engine-Setup"
  # The C library inside it too, and not only the C++ one every program here
  # carries. The helper runs elevated out of the app's own folder, which
  # anything the user runs can write to, and Windows looks for a program's
  # DLLs beside it first: a runtime DLL put there ran with administrator
  # rights behind FluidEQ's name on the consent prompt, before a line of the
  # helper had.
  FEQ_RUNTIME_WHOLE ON
  # The windows subsystem, so Windows never gives this program a console of
  # its own. The installer has to run it through StdUtils' `ExecShellWaitEx`
  # to read its exit code at all, and that call hard-codes `SW_SHOWNORMAL` —
  # as a console program it flashed a black window on screen during every
  # install and every uninstall, with nothing the .nsh could pass to stop it.
  # It still prints: `setup/console.cpp` borrows the caller's console or pipe.
  WIN32_EXECUTABLE TRUE
  RUNTIME_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}/bin"
  RUNTIME_OUTPUT_DIRECTORY_DEBUG "${CMAKE_BINARY_DIR}/bin"
  RUNTIME_OUTPUT_DIRECTORY_RELEASE "${CMAKE_BINARY_DIR}/bin")
set_source_files_properties(setup/setup.rc PROPERTIES COMPILE_DEFINITIONS
  "FEQ_SETUP_VERSION_STRING=\"${FEQ_CORE_VERSION}\"")
# Embedded rather than left beside the executable: a manifest in a separate
# file is one the helper can be run without, and a helper running without its
# manifest is one Windows decides the elevation policy for by guessing at the
# file name.
target_link_options(fluideq-engine-setup PRIVATE
  "/MANIFEST:EMBED"
  "/MANIFESTINPUT:${CMAKE_CURRENT_SOURCE_DIR}/setup/setup.manifest"
  # Spelled out rather than left to the linker's guess at which start-up
  # routine goes with which entry point: the wide one is what keeps endpoint
  # names and paths out of the ANSI code page.
  "/ENTRY:wWinMainCRTStartup"
  # What is left to load comes from System32 and nowhere else (0x800,
  # LOAD_LIBRARY_SEARCH_SYSTEM32), for the reason the runtime is inside.
  "/DEPENDENTLOADFLAG:0x800")
