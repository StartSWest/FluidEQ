#[[
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
]]

cmake_minimum_required(VERSION 3.21)

project(fluideq_native LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

if(NOT CMAKE_BUILD_TYPE AND NOT CMAKE_CONFIGURATION_TYPES)
  set(CMAKE_BUILD_TYPE Release CACHE STRING "" FORCE)
endif()

# The same sources make the same bytes.
#
# The MSVC linker stamps the time of the link into every file it writes, so
# two builds of an unchanged tree never matched: measured, two builds of the
# FluidEQ Engine a minute apart hashed 7A481FEB… and 244A6539…. The app
# offers the installed engine's replacement whenever its bytes differ from the
# one the app carries (src/main/engineUpdate.ts), so with the stamp every
# release — each built afresh — offered a Windows prompt and an audio restart
# for an engine that had not changed. /Brepro puts a hash of the content where
# the time was. Anything else that varies from one build to the next (a date,
# a git revision, an absolute path) must stay out of the engine for the same
# reason: FEQ_BUILD_REVISION goes into the DSP host alone.
if(MSVC)
  add_compile_options($<$<COMPILE_LANGUAGE:CXX>:/Brepro>)
  add_link_options(/Brepro)
endif()

# Every program here carries Microsoft's C++ runtime inside it.
#
# The engine is a DLL inside somebody else's process, and Windows gives a DLL
# that asks for `msvcp140.dll` whichever copy is already loaded there, by name,
# wherever it came from: the newer one shipped beside the engine was not even
# looked at. Another program's effect often brings an old one from System32,
# and with 14.25, 14.29 and 14.30 this engine faulted at its first mutex
# (0xC0000005 inside that file), before the first line of its log: a silent
# engine, on every output, with nothing to say why (issue 113). Microsoft asks
# that the runtime be at least as new as the compiler, which nobody can
# promise in a process that is not theirs.
#
# The C library underneath (`ucrt`) stays Windows' own, which every Windows
# this runs on has: linked in, its `sin` and `pow` would be other code, and
# the DSP other numbers. FEQ_RUNTIME_WHOLE on a target takes that in too (the
# setup helper, for its own reason). `build-native-dsp.ts` refuses a program
# that asks for the runtime again.
if(MSVC)
  set(CMAKE_MSVC_RUNTIME_LIBRARY "MultiThreaded$<$<CONFIG:Debug>:Debug>")
  set(FEQ_WINDOWS_UCRT "$<NOT:$<BOOL:$<TARGET_PROPERTY:FEQ_RUNTIME_WHOLE>>>")
  add_link_options(
    "$<${FEQ_WINDOWS_UCRT}:/NODEFAULTLIB:libucrt$<$<CONFIG:Debug>:d>.lib>"
    "$<${FEQ_WINDOWS_UCRT}:/DEFAULTLIB:ucrt$<$<CONFIG:Debug>:d>.lib>")
endif()

# Stamped into the handshake so a support report can name the host that ran.
# Once the host can be rebuilt independently of the app, the app's own version
# stops being an answer to "which engine was this".
if(NOT DEFINED FEQ_CORE_VERSION)
  set(FEQ_CORE_VERSION "0.1.0-identity")
endif()
if(NOT DEFINED FEQ_BUILD_REVISION)
  set(FEQ_BUILD_REVISION "unknown")
endif()

add_library(feq_strict INTERFACE)
if(MSVC)
  target_compile_options(feq_strict INTERFACE /W4 /WX /permissive-)
  # RTTI is off; exceptions are NOT.
  #
  # The spec asked for both, and both was wrong: the MSVC standard library is
  # not supported with exceptions disabled, and `std::vector`'s allocation
  # failure has nowhere to go without them. The invariant that actually matters
  # is narrower and is enforced by hand instead — nothing inside
  # `feq_engine_process_planar` allocates, and so nothing in it can throw. The
  # allocating calls are `create` and `prepare`, neither of which is on the
  # audio thread.
  target_compile_options(feq_strict INTERFACE /GR-)
else()
  target_compile_options(feq_strict INTERFACE
    -Wall -Wextra -Wpedantic -Werror -fno-rtti)
endif()

# Never global fast-math: invalid-sample repair and true-peak safety both
# depend on IEEE behaviour, and -ffast-math tells the compiler that a NaN
# cannot happen — which deletes the very branch that catches one.
if(MSVC)
  target_compile_options(feq_strict INTERFACE /fp:precise)
else()
  target_compile_options(feq_strict INTERFACE -ffp-contract=off)
endif()

add_library(fluideq-dsp-core STATIC
  dsp-core/src/engine.cpp
  dsp-core/src/biquad.cpp
  dsp-core/src/biquad_matched.cpp
  dsp-core/src/eq.cpp
  dsp-core/src/dynamics.cpp
  dsp-core/src/oversample.cpp
  dsp-core/src/primitives.cpp
  dsp-core/src/saturate.cpp
  dsp-core/src/limiter.cpp
  dsp-core/src/post_filter_normalizer.cpp
  dsp-core/src/live_normalizer.cpp
  dsp-core/src/leveling_memory.cpp
  dsp-core/src/analog_diode.cpp
  dsp-core/src/harmonics.cpp
  dsp-core/src/phase_align.cpp
  dsp-core/src/exciter_guard.cpp
  dsp-core/src/organic.cpp
  dsp-core/src/organic_stage.cpp
  dsp-core/src/exciter_oversample.cpp
  dsp-core/src/exciter.cpp
  dsp-core/src/fft.cpp
  dsp-core/src/convolver.cpp
  dsp-core/src/linear_phase.cpp
  dsp-core/src/loudness.cpp
  dsp-core/src/loudness_meter.cpp
  dsp-core/src/crossfade.cpp
  dsp-core/src/doorbell.cpp
  dsp-core/src/dimension.cpp
  dsp-core/src/room.cpp
  dsp-core/src/room_kernels.cpp
  dsp-core/src/room_interpolation.cpp
  dsp-core/src/room_ambience.cpp
  dsp-core/src/room_comparison.cpp
  dsp-core/src/room_rate.cpp
  dsp-core/src/room_recording.cpp
  dsp-core/src/room_paths.cpp
  dsp-core/src/bass_forge.cpp
  dsp-core/src/bass_forge_meters.cpp
  dsp-core/src/bass_punch.cpp
  dsp-core/src/bass_punch_band.cpp
  dsp-core/src/bass_punch_bloom.cpp
  dsp-core/src/denoise.cpp
  dsp-core/src/denoise_transfer.cpp
  dsp-core/src/denoise_spectral.cpp
  dsp-core/src/denoise_spectral_gain.cpp
  dsp-core/src/denoise_floor.cpp
  dsp-core/src/denoise_floor_gap.cpp
  dsp-core/src/denoise_hum.cpp
  dsp-core/src/denoise_live_hum.cpp
  dsp-core/src/denoise_click.cpp
  dsp-core/src/denoise_click_ar.cpp
  dsp-core/src/denoise_click_rebuild.cpp
  dsp-core/src/denoise_voice.cpp
  dsp-core/src/denoise_voice_blend.cpp
  dsp-core/src/denoise_voice_model.cpp
  dsp-core/src/deesser.cpp
  dsp-core/src/deesser_process.cpp
  dsp-core/src/deesser_decide.cpp
  dsp-core/src/footsteps.cpp
  dsp-core/src/footsteps_bed.cpp
  dsp-core/src/footsteps_decide.cpp
  dsp-core/src/footsteps_headroom.cpp
  dsp-core/src/game_dialogue.cpp
  dsp-core/src/dialogue.cpp
  dsp-core/src/dialogue_decide.cpp
  dsp-core/src/game_environment.cpp
  dsp-core/src/game_shared.cpp
  dsp-core/src/compander.cpp
  dsp-core/src/voice.cpp
  dsp-core/src/voice_level.cpp
  dsp-core/src/reverb.cpp
  dsp-core/src/knob_eq.cpp
  dsp-core/src/drive.cpp
  dsp-core/src/meters.cpp
  dsp-core/src/meters_deesser.cpp
  dsp-core/src/meters_footsteps.cpp
  dsp-core/src/meters_eq_live.cpp
  dsp-core/src/meters_voice.cpp
  dsp-core/src/meters_transform.cpp
  dsp-core/src/chain.cpp
  dsp-core/src/chain_process.cpp
  dsp-core/src/chain_eq.cpp
  dsp-core/src/chain_eq_delay.cpp
  dsp-core/src/chain_eq_drive.cpp
  dsp-core/src/chain_eq_fade.cpp
  dsp-core/src/chain_mono_maker.cpp
  dsp-core/src/chain_eq_linear.cpp
  dsp-core/src/chain_exciter.cpp
  dsp-core/src/chain_stages.cpp
  dsp-core/src/chain_linear.cpp
  dsp-core/src/chain_transfer.cpp
  dsp-core/src/chain_crossing.cpp
  dsp-core/src/chain_source.cpp
  dsp-core/src/chain_tone.cpp
  dsp-core/src/chain_decode.cpp
  dsp-core/src/chain_deesser.cpp
  dsp-core/src/chain_footsteps.cpp
  dsp-core/src/chain_dialogue.cpp
  dsp-core/src/resampler.cpp
  dsp-core/src/player.cpp
  dsp-core/src/player_roles.cpp
  dsp-core/src/player_changes.cpp
  dsp-core/src/player_render.cpp
  dsp-core/src/player_layers.cpp
  dsp-core/src/player_layer_mix.cpp
)
target_include_directories(fluideq-dsp-core PUBLIC dsp-core/include)
# The ONNX Runtime C API header, vendored. Nothing is LINKED against it: the
# voice module loads the shared library by path at runtime, so this is a set of
# declarations rather than a build dependency.
target_include_directories(fluideq-dsp-core PRIVATE dsp-host/src/vendor)
target_link_libraries(fluideq-dsp-core PRIVATE feq_strict)
target_compile_definitions(fluideq-dsp-core
  PUBLIC FEQ_CORE_VERSION="${FEQ_CORE_VERSION}")

enable_testing()
add_executable(fluideq-live-normalizer-test dsp-core/tests/live_normalizer_test.cpp)
target_link_libraries(fluideq-live-normalizer-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME live-normalizer COMMAND fluideq-live-normalizer-test)
add_executable(fluideq-song-leveling-test dsp-core/tests/song_leveling_test.cpp)
target_link_libraries(fluideq-song-leveling-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME song-leveling COMMAND fluideq-song-leveling-test)

# Execute actual complete chains on public audio, rather than historical JSON.
# The TS generator and contract test bind all frequency/model/Q/rack settings.
add_executable(fluideq-music-factory-test dsp-core/tests/music_factory_test.cpp)
target_link_libraries(fluideq-music-factory-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME music-factory COMMAND fluideq-music-factory-test
  "${CMAKE_CURRENT_SOURCE_DIR}/dsp-core/tests/fixtures/music-factory.txt")

find_package(Threads REQUIRED)
add_executable(fluideq-host-chain-exchange-test dsp-core/tests/host_chain_exchange_test.cpp)
target_link_libraries(fluideq-host-chain-exchange-test PRIVATE fluideq-dsp-core feq_strict Threads::Threads)
add_test(NAME host-chain-exchange COMMAND fluideq-host-chain-exchange-test)

add_executable(fluideq-dsp-core-test dsp-core/tests/engine_test.cpp)
target_link_libraries(fluideq-dsp-core-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME dsp-core COMMAND fluideq-dsp-core-test)

# The analog-matched designs against the shapes they reproduce and the
# cookbook they replace: a treble band as drawn, never worse, always stable.
add_executable(fluideq-biquad-matched-test dsp-core/tests/biquad_matched_test.cpp)
target_link_libraries(fluideq-biquad-matched-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME biquad-matched COMMAND fluideq-biquad-matched-test)

add_executable(fluideq-resampler-test dsp-core/tests/resampler_test.cpp)
target_link_libraries(fluideq-resampler-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME resampler COMMAND fluideq-resampler-test)

add_executable(fluideq-exciter-test dsp-core/tests/exciter_test.cpp)
target_link_libraries(fluideq-exciter-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME exciter COMMAND fluideq-exciter-test)
add_executable(fluideq-colour-filter-test dsp-core/tests/colour_filter_test.cpp)
target_link_libraries(fluideq-colour-filter-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME colour-filter COMMAND fluideq-colour-filter-test)
add_executable(fluideq-source-reference-test dsp-core/tests/source_reference_test.cpp)
target_link_libraries(fluideq-source-reference-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME source-reference COMMAND fluideq-source-reference-test)

add_executable(fluideq-dimension-test dsp-core/tests/dimension_test.cpp)
target_link_libraries(fluideq-dimension-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME dimension COMMAND fluideq-dimension-test)

# The De-esser on a mix: the S down, the panned hi-hat kept, the same quiet
# or loud, a ride learned as the bed, and its delay alone at rest.
add_executable(fluideq-deesser-test dsp-core/tests/deesser_test.cpp)
target_link_libraries(fluideq-deesser-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME deesser COMMAND fluideq-deesser-test)
# Its three cuts, Isolate, the depth dial, surround, a handover and an edit
# mid-S, each beside the control that would fail it.
add_executable(fluideq-deesser-modes-test dsp-core/tests/deesser_modes_test.cpp)
target_link_libraries(fluideq-deesser-modes-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME deesser-modes COMMAND fluideq-deesser-modes-test)

# Footsteps on a match: steps up, shots, blast, rain and echoes left alone, a
# shot inside a lift at its own peak, one lift on every side, the LFE
# untouched, Calm's let-go, a handover, every rate — and the input to the bit
# with nothing to do.
add_executable(fluideq-footsteps-test dsp-core/tests/footsteps_test.cpp)
target_link_libraries(fluideq-footsteps-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME footsteps COMMAND fluideq-footsteps-test)

# Footsteps in mixes the way games play them: loud, paused, heavy in the bass
# — where judging against fixed levels lifted a match's steps 0.4 dB.
add_executable(fluideq-footsteps-mix-test dsp-core/tests/footsteps_mix_test.cpp)
target_link_libraries(fluideq-footsteps-mix-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME footsteps-mix COMMAND fluideq-footsteps-mix-test)

add_executable(fluideq-footsteps-overlay-test dsp-core/tests/footsteps_overlay_test.cpp)
target_link_libraries(fluideq-footsteps-overlay-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME footsteps-overlay COMMAND fluideq-footsteps-overlay-test)

add_executable(fluideq-footsteps-stems-test dsp-core/tests/footsteps_stems_test.cpp)
target_link_libraries(fluideq-footsteps-stems-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME footsteps-stems COMMAND fluideq-footsteps-stems-test)

add_executable(fluideq-compander-test dsp-core/tests/compander_test.cpp)
target_link_libraries(fluideq-compander-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME compander COMMAND fluideq-compander-test)

# The microphone's Voice stage: gate, low cut, proximity, pop guard.
add_executable(fluideq-voice-test dsp-core/tests/voice_test.cpp)
target_link_libraries(fluideq-voice-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME voice COMMAND fluideq-voice-test)

add_executable(fluideq-dynamics-meters-test dsp-core/tests/dynamics_meters_test.cpp)
target_link_libraries(fluideq-dynamics-meters-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME dynamics-meters COMMAND fluideq-dynamics-meters-test)
# A mic's taps either side of its low cut and its gate's own reading, at
# every shared-mode rate, beside the controls that tell a tap from its
# neighbour.
add_executable(fluideq-voice-meters-test dsp-core/tests/voice_meters_test.cpp)
target_link_libraries(fluideq-voice-meters-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME voice-meters COMMAND fluideq-voice-meters-test)
add_executable(fluideq-voice-level-test dsp-core/tests/voice_level_test.cpp)
target_link_libraries(fluideq-voice-level-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME voice-level COMMAND fluideq-voice-level-test)
add_executable(fluideq-reverb-test dsp-core/tests/reverb_test.cpp)
target_link_libraries(fluideq-reverb-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME reverb COMMAND fluideq-reverb-test)
add_executable(fluideq-knob-eq-test dsp-core/tests/knob_eq_test.cpp)
target_link_libraries(fluideq-knob-eq-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME knob-eq COMMAND fluideq-knob-eq-test)
add_executable(fluideq-knob-eq-change-test dsp-core/tests/knob_eq_change_test.cpp)
target_link_libraries(fluideq-knob-eq-change-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME knob-eq-change COMMAND fluideq-knob-eq-change-test)
add_executable(fluideq-knob-eq-chain-test dsp-core/tests/knob_eq_chain_test.cpp)
target_link_libraries(fluideq-knob-eq-chain-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME knob-eq-chain COMMAND fluideq-knob-eq-chain-test)
# Dialogue: a film's voices held over its blasts and its score.
add_executable(fluideq-dialogue-test dsp-core/tests/dialogue_test.cpp)
target_link_libraries(fluideq-dialogue-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME dialogue COMMAND fluideq-dialogue-test)
# One sample that is not a number, and the rack playing on after it.
add_executable(fluideq-chain-broken-sample-test
  dsp-core/tests/chain_broken_sample_test.cpp)
target_link_libraries(fluideq-chain-broken-sample-test
  PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME chain-broken-sample COMMAND fluideq-chain-broken-sample-test)
# Saturation's drive on its own: none exact, its taper, its glides.
add_executable(fluideq-drive-test dsp-core/tests/drive_test.cpp)
target_link_libraries(fluideq-drive-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME drive COMMAND fluideq-drive-test)
# The Equaliser's Saturation, the stage's and each band's, through the rack.
add_executable(fluideq-drive-chain-test dsp-core/tests/drive_chain_test.cpp)
target_link_libraries(fluideq-drive-chain-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME drive-chain COMMAND fluideq-drive-chain-test)


# The Game filter's other two parts: a voice brought forward and the rest
# stepping back (stereo, 5.1, mono, every rate), the bed turned down or up
# without a step or a voice going with it, and both the input to the bit at
# zero.
add_executable(fluideq-game-parts-test dsp-core/tests/game_parts_test.cpp)
target_link_libraries(fluideq-game-parts-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME game-parts COMMAND fluideq-game-parts-test)

# The three-band split every multiband stage shares, held to the response of
# the bands put back together rather than to any one of them.
add_executable(fluideq-crossover-test dsp-core/tests/crossover_test.cpp)
target_link_libraries(fluideq-crossover-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME crossover COMMAND fluideq-crossover-test)

add_executable(fluideq-bass-forge-test dsp-core/tests/bass_forge_test.cpp)
target_link_libraries(fluideq-bass-forge-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME bass-forge COMMAND fluideq-bass-forge-test)

add_executable(fluideq-bass-punch-test dsp-core/tests/bass_punch_test.cpp)
target_link_libraries(fluideq-bass-punch-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME bass-punch COMMAND fluideq-bass-punch-test)

add_executable(fluideq-bass-mix-test dsp-core/tests/bass_mix_test.cpp)
target_link_libraries(fluideq-bass-mix-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME bass-mix COMMAND fluideq-bass-mix-test)

# Guard both bass boundaries against cancellation and unwanted upper-band cuts.
add_executable(fluideq-bass-split-test dsp-core/tests/bass_split_test.cpp)
target_link_libraries(fluideq-bass-split-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME bass-split COMMAND fluideq-bass-split-test)

add_executable(fluideq-bass-isolate-test dsp-core/tests/bass_isolate_test.cpp)
target_link_libraries(fluideq-bass-isolate-test
  PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME bass-isolate COMMAND fluideq-bass-isolate-test)

# The transform and the convolver against the plain ones they were, bit by bit:
# faster is the only thing they may be.
add_executable(fluideq-fft-test dsp-core/tests/fft_test.cpp)
target_link_libraries(fluideq-fft-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME fft COMMAND fluideq-fft-test)
add_executable(fluideq-convolver-exact-test
  dsp-core/tests/convolver_exact_test.cpp)
target_link_libraries(fluideq-convolver-exact-test
  PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME convolver-exact COMMAND fluideq-convolver-exact-test)

add_executable(fluideq-denoise-test dsp-core/tests/denoise_test.cpp)
target_link_libraries(fluideq-denoise-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME denoise COMMAND fluideq-denoise-test)

add_executable(fluideq-denoise-stage-test dsp-core/tests/denoise_stage_test.cpp)
target_link_libraries(fluideq-denoise-stage-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME denoise-stage COMMAND fluideq-denoise-stage-test)

# What the voice cleaner plays when its worker is late, at every rate.
add_executable(fluideq-voice-blend-test dsp-core/tests/voice_blend_test.cpp)
target_link_libraries(fluideq-voice-blend-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME voice-blend COMMAND fluideq-voice-blend-test)

# A rack edit mid-speech with the cleaner running: no gap, no step. Needs the
# real model, its runtime and a recording (see the test); skips without them.
add_executable(fluideq-voice-handover-test dsp-core/tests/voice_handover_test.cpp)
target_link_libraries(fluideq-voice-handover-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME voice-handover COMMAND fluideq-voice-handover-test)

# The cleaned voice lands where the chain's latency says, so a Strength under
# 100% is never the voice twice. Real model and recording, as above.
add_executable(fluideq-voice-alignment-test dsp-core/tests/voice_alignment_test.cpp)
target_link_libraries(fluideq-voice-alignment-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME voice-alignment COMMAND fluideq-voice-alignment-test)

add_executable(fluideq-denoise-bounds-test
  dsp-core/tests/denoise_bounds_test.cpp)
target_link_libraries(fluideq-denoise-bounds-test
  PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME denoise-bounds COMMAND fluideq-denoise-bounds-test)

add_executable(fluideq-denoise-live-test dsp-core/tests/denoise_live_test.cpp)
target_link_libraries(fluideq-denoise-live-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME denoise-live COMMAND fluideq-denoise-live-test)

add_executable(fluideq-denoise-floor-test dsp-core/tests/denoise_floor_test.cpp)
target_link_libraries(fluideq-denoise-floor-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME denoise-floor COMMAND fluideq-denoise-floor-test)

add_executable(fluideq-denoise-click-test dsp-core/tests/denoise_click_test.cpp)
target_link_libraries(fluideq-denoise-click-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME denoise-click COMMAND fluideq-denoise-click-test)

add_executable(fluideq-meters-test dsp-core/tests/meters_test.cpp)
target_link_libraries(fluideq-meters-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME meters COMMAND fluideq-meters-test)
add_executable(fluideq-meters-eq-live-test dsp-core/tests/meters_eq_live_test.cpp)
target_link_libraries(fluideq-meters-eq-live-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME meters-eq-live COMMAND fluideq-meters-eq-live-test)

# Separate from `meters` because it asks a different question: not whether the
# meters measure, but where in the chain each one is tapped. A tap taken at the
# wrong point reports a real measurement of the wrong signal, which every check
# in `meters_test` still passes.
add_executable(fluideq-chain-meters-test dsp-core/tests/chain_meters_test.cpp)
target_link_libraries(fluideq-chain-meters-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME chain-meters COMMAND fluideq-chain-meters-test)

add_executable(fluideq-chain-transfer-test dsp-core/tests/chain_transfer_test.cpp)
target_link_libraries(fluideq-chain-transfer-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME chain-transfer COMMAND fluideq-chain-transfer-test)
# One filter switched: the rack goes on, and that stage alone plays both ways.
add_executable(fluideq-chain-crossing-test dsp-core/tests/chain_crossing_test.cpp)
target_link_libraries(fluideq-chain-crossing-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME chain-crossing COMMAND fluideq-chain-crossing-test)
add_executable(fluideq-chain-switch-test dsp-core/tests/chain_switch_test.cpp)
target_link_libraries(fluideq-chain-switch-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME chain-switch COMMAND fluideq-chain-switch-test)
add_executable(fluideq-exciter-stereo-test dsp-core/tests/exciter_stereo_test.cpp)
target_link_libraries(fluideq-exciter-stereo-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME exciter-stereo COMMAND fluideq-exciter-stereo-test)
add_executable(fluideq-oversample-test dsp-core/tests/oversample_test.cpp)
target_link_libraries(fluideq-oversample-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME oversample COMMAND fluideq-oversample-test)
add_executable(fluideq-exciter-oversample-test dsp-core/tests/exciter_oversample_test.cpp)
target_link_libraries(fluideq-exciter-oversample-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME exciter-oversample COMMAND fluideq-exciter-oversample-test)

# The Master's loudness target with no track analysis behind it, which is
# every stream the system engine plays: measured as the loudness of what
# leaves, because that is the only thing a listener could have complained
# about when the dial did nothing.
add_executable(fluideq-master-live-test dsp-core/tests/master_live_test.cpp)
target_link_libraries(fluideq-master-live-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME master-live COMMAND fluideq-master-live-test)

# The chain on six channels: the front pair bit-identical to stereo, the
# surrounds identical to the front under the same programme, one level
# decision across all of them, and every channel leaving on the same frame.
add_executable(fluideq-chain-surround-test dsp-core/tests/chain_surround_test.cpp)
target_link_libraries(fluideq-chain-surround-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME chain-surround COMMAND fluideq-chain-surround-test)
add_executable(fluideq-chain-latency-test dsp-core/tests/chain_latency_test.cpp)
target_link_libraries(fluideq-chain-latency-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME chain-latency COMMAND fluideq-chain-latency-test)

# A band's Dynamic switch moved while the EQ runs through its linear-phase
# kernel: a sine at the band, held fully open, must not move at all — by one
# chain reconfigured, and by the system engine's new chain per change.
add_executable(fluideq-eq-dynamic-handover-test
  dsp-core/tests/eq_dynamic_handover_test.cpp)
target_link_libraries(fluideq-eq-dynamic-handover-test
  PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME eq-dynamic-handover COMMAND fluideq-eq-dynamic-handover-test)

# Isolate on a dynamic band: the band's own change and nothing beside it —
# the minimum-phase step it used to run as leaked the record around it.
add_executable(fluideq-eq-isolate-dynamic-test
  dsp-core/tests/eq_isolate_dynamic_test.cpp)
target_link_libraries(fluideq-eq-isolate-dynamic-test
  PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME eq-isolate-dynamic COMMAND fluideq-eq-isolate-dynamic-test)

# The room through a synthetic head whose delays are known frame counts.
add_executable(fluideq-room-test dsp-core/tests/room_test.cpp)
target_link_libraries(fluideq-room-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME room COMMAND fluideq-room-test)

# The converter a room uses on an output faster than its heads: its delay
# exactly, its level, and blocks that are not a multiple of its factor.
add_executable(fluideq-room-rate-test dsp-core/tests/room_rate_test.cpp)
target_link_libraries(fluideq-room-rate-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME room-rate COMMAND fluideq-room-rate-test)

# The room through that converter, sample for sample the room at its head's
# rate: both renderers, game mode, a handover, switched off and on.
add_executable(fluideq-room-converted-test dsp-core/tests/room_converted_test.cpp)
target_link_libraries(fluideq-room-converted-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME room-converted COMMAND fluideq-room-converted-test)

# A recorded room: against a convolution done the slow way, at the volume of
# the sound without it, through its fades, and what it costs at every rate.
add_executable(fluideq-room-recording-test dsp-core/tests/room_recording_test.cpp)
target_link_libraries(fluideq-room-recording-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME room-recording COMMAND fluideq-room-recording-test)

add_executable(fluideq-room-contract-test dsp-core/tests/room_contract_test.cpp)
target_link_libraries(fluideq-room-contract-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME room-contract COMMAND fluideq-room-contract-test)

add_executable(fluideq-maximizer-tone-test dsp-core/tests/maximizer_tone_test.cpp)
target_link_libraries(fluideq-maximizer-tone-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME maximizer-tone COMMAND fluideq-maximizer-tone-test)

add_executable(fluideq-limiter-release-test dsp-core/tests/limiter_release_test.cpp)
target_link_libraries(fluideq-limiter-release-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME limiter-release COMMAND fluideq-limiter-release-test)

add_executable(fluideq-maximizer-hold-test dsp-core/tests/maximizer_hold_test.cpp)
target_link_libraries(fluideq-maximizer-hold-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME maximizer-hold COMMAND fluideq-maximizer-hold-test)

add_executable(fluideq-eq-fade-test dsp-core/tests/eq_fade_test.cpp)
target_link_libraries(fluideq-eq-fade-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME eq-fade COMMAND fluideq-eq-fade-test)
add_executable(fluideq-chain-ears-test dsp-core/tests/chain_ears_test.cpp)
target_link_libraries(fluideq-chain-ears-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME chain-ears COMMAND fluideq-chain-ears-test)

add_executable(fluideq-room-interpolation-test
  dsp-core/tests/room_interpolation_test.cpp system-apo/src/room_head.cpp)
target_link_libraries(fluideq-room-interpolation-test PRIVATE fluideq-dsp-core feq_strict)
target_compile_definitions(fluideq-room-interpolation-test PRIVATE
  FEQ_ROOM_HEAD_DIR="${CMAKE_CURRENT_SOURCE_DIR}/../assets/room/heads")
add_test(NAME room-interpolation COMMAND fluideq-room-interpolation-test)

# The card's eleven rooms through the engine's room: no clipping, walls that
# come back when and only when the room says, a louder sub that is louder.
add_executable(fluideq-room-presets-test dsp-core/tests/room_presets_test.cpp)
target_link_libraries(fluideq-room-presets-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME room-presets COMMAND fluideq-room-presets-test)

# The six featured rooms, the app's own table, through the head that ships:
# four rates, three streams, both bufferings.
add_executable(fluideq-room-profiles-test
  dsp-core/tests/room_profiles_test.cpp system-apo/src/room_head.cpp)
target_link_libraries(fluideq-room-profiles-test PRIVATE fluideq-dsp-core feq_strict)
target_compile_definitions(fluideq-room-profiles-test PRIVATE
  FEQ_ROOM_HEAD_DIR="${CMAKE_CURRENT_SOURCE_DIR}/../assets/room/heads")
add_test(NAME room-profiles COMMAND fluideq-room-profiles-test)

add_executable(fluideq-preset-safety-test dsp-core/tests/preset_safety_test.cpp)
target_link_libraries(fluideq-preset-safety-test PRIVATE fluideq-dsp-core feq_strict)
# Every cross-family pair is owned by its first family in catalogue order;
# Master is last, so its pairs are already covered by the other families.
foreach(partition individual chains denoise equaliser exciter bass-forge
                  bass-punch dimension maximizer)
  add_test(NAME preset-safety-${partition}
    COMMAND fluideq-preset-safety-test
      "${CMAKE_BINARY_DIR}/preset-fixtures.txt" "${partition}")
endforeach()

add_executable(fluideq-chain-transparency-test
  dsp-core/tests/chain_transparency_test.cpp)
target_link_libraries(fluideq-chain-transparency-test
  PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME chain-transparency COMMAND fluideq-chain-transparency-test)

add_executable(fluideq-output-quality-test dsp-core/tests/output_quality_test.cpp)
target_link_libraries(fluideq-output-quality-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME output-quality COMMAND fluideq-output-quality-test)

# A hang is this test's failure — a ring lost is a waiter that never wakes —
# so it gets a ceiling rather than the default of waiting for ever.
add_executable(fluideq-doorbell-test dsp-core/tests/doorbell_test.cpp)
target_link_libraries(fluideq-doorbell-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME doorbell COMMAND fluideq-doorbell-test)
set_tests_properties(doorbell PROPERTIES TIMEOUT 60)
add_executable(fluideq-player-test dsp-core/tests/player_test.cpp)
target_link_libraries(fluideq-player-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME player COMMAND fluideq-player-test)

add_executable(fluideq-player-handoff-test dsp-core/tests/player_handoff_test.cpp)
target_link_libraries(fluideq-player-handoff-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME player-handoff COMMAND fluideq-player-handoff-test)

add_executable(fluideq-player-layer-test dsp-core/tests/player_layer_test.cpp)
target_link_libraries(fluideq-player-layer-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME player-layer COMMAND fluideq-player-layer-test)

# Held to the final output of the TypeScript engine that the native rack
# replaced. The frozen corpus is expanded by `build-native-dsp.ts --test`.
add_executable(fluideq-dsp-parity-test
  dsp-core/tests/parity_test.cpp
  dsp-core/tests/parity_fixture.cpp
  dsp-core/tests/parity_render.cpp
  dsp-core/tests/parity_render_chain.cpp)
target_link_libraries(fluideq-dsp-parity-test
  PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME dsp-parity
  COMMAND fluideq-dsp-parity-test "${CMAKE_BINARY_DIR}/fixtures")

# The system-wide engine's config resolver: Windows-only, and its own
# subtree because everything past this task loads inside audiodg.exe rather
# than the DSP host process below.
if(WIN32)
  add_subdirectory(system-apo)
endif()

# The song files, opened: the formats, and a file's channels onto the player's.
# A library of its own because its tests need it without a device.
add_library(fluideq-decoders STATIC
  dsp-host/src/decoders/any_decoder.cpp
  dsp-host/src/decoders/channel_levels.cpp
  dsp-host/src/decoders/fold_level.cpp
  dsp-host/src/decoders/source_layout.cpp
  dsp-host/src/decoders/pcm_decoder.cpp
  dsp-host/src/decoders/compressed_decoder.cpp
  dsp-host/src/decoders/vendor/vendor.cpp
)
target_link_libraries(fluideq-decoders PUBLIC fluideq-dsp-core PRIVATE feq_strict)
if(WIN32)
  # The platform decoder: AAC since Windows 7, WMA since Vista, and the MPEG-4
  # and ASF containers around them. Microsoft licenses those codecs for the
  # operating system, so this is the one route to m4a and wma that costs
  # nothing to link and carries no patent question into a binary that is sold.
  target_sources(fluideq-decoders PRIVATE
    dsp-host/src/decoders/platform/windows/media_foundation_decoder.cpp)
  target_link_libraries(fluideq-decoders PUBLIC
    ole32 mfplat mfreadwrite mfuuid propsys)
else()
  target_sources(fluideq-decoders PRIVATE
    dsp-host/src/decoders/platform/unsupported_media_decoder.cpp)
endif()

# A whole song read by a process of its own: as columns (the host's
# --song-wave), or measured (its --song-level).
add_library(fluideq-whole-song STATIC
  dsp-host/src/whole_song.cpp
  dsp-host/src/song_wave.cpp
  dsp-host/src/song_level.cpp
  dsp-host/src/parent_watch.cpp
)
target_link_libraries(fluideq-whole-song PUBLIC fluideq-decoders PRIVATE feq_strict)
if(WIN32)
  target_sources(fluideq-whole-song PRIVATE
    dsp-host/src/platform/windows/background_work_windows.cpp)
else()
  target_sources(fluideq-whole-song PRIVATE
    dsp-host/src/platform/background_work_posix.cpp)
  target_link_libraries(fluideq-whole-song PUBLIC Threads::Threads)
endif()

add_executable(fluideq-source-channels-test
  dsp-host/tests/source_channels_test.cpp)
target_link_libraries(fluideq-source-channels-test
  PRIVATE fluideq-decoders feq_strict)
add_test(NAME source-channels COMMAND fluideq-source-channels-test
  "${CMAKE_CURRENT_SOURCE_DIR}/dsp-host/tests/fixtures/five-one.ogg")

add_executable(fluideq-fold-level-test dsp-host/tests/fold_level_test.cpp)
target_link_libraries(fluideq-fold-level-test
  PRIVATE fluideq-decoders feq_strict)
add_test(NAME fold-level COMMAND fluideq-fold-level-test)

add_executable(fluideq-channel-levels-test
  dsp-host/tests/channel_levels_test.cpp)
target_link_libraries(fluideq-channel-levels-test
  PRIVATE fluideq-decoders feq_strict)
add_test(NAME channel-levels COMMAND fluideq-channel-levels-test)

add_executable(fluideq-song-wave-test dsp-host/tests/song_wave_test.cpp)
target_link_libraries(fluideq-song-wave-test
  PRIVATE fluideq-whole-song feq_strict)
add_test(NAME song-wave COMMAND fluideq-song-wave-test)

add_executable(fluideq-song-level-test dsp-host/tests/song_level_test.cpp)
target_link_libraries(fluideq-song-level-test
  PRIVATE fluideq-whole-song feq_strict)
add_test(NAME song-level COMMAND fluideq-song-level-test)

add_executable(fluideq-dsp-host
  dsp-host/src/main.cpp
  dsp-host/src/host_audio.cpp
  dsp-host/src/host_commands.cpp
  dsp-host/src/host_deck_commands.cpp
  dsp-host/src/host_device.cpp
  dsp-host/src/host_telemetry.cpp
  dsp-host/src/host_wire.cpp
  # The room's head and recording files, the same ones the engine reads.
  system-apo/src/room_head.cpp
  system-apo/src/room_recording_file.cpp
)
target_link_libraries(fluideq-dsp-host PRIVATE fluideq-whole-song feq_strict)
target_include_directories(fluideq-dsp-host PRIVATE system-apo/src)

# Warnings-as-errors, off for the vendored decoders and nowhere else — on
# GCC and Clang. The diagnostic pragmas in `vendor.cpp` cover -Wall and
# -Wextra but not -Wpedantic, so -Werror comes off for this ONE source:
# twenty-three thousand lines of somebody else's public domain code cannot be
# held to this project's standard without patching every release, and
# dropping it for the whole target would take our own code with it.
#
# MSVC keeps /WX here. It used to get /WX- because `#pragma warning(push, 0)`
# let one optimiser warning through, and the answer was to stop promoting it;
# that produced D9025 ("overriding /WX with /WX-") on every build, which is a
# warning about the fix for a warning. The file now disables the optimiser's
# four by number, which is the mechanism that reaches them.
set_source_files_properties(dsp-host/src/decoders/vendor/vendor.cpp
  PROPERTIES COMPILE_OPTIONS "$<$<NOT:$<BOOL:${MSVC}>>:-Wno-error>")


# The device backend, which is the only platform-specific code in the project.
# Every platform gets one, and the two that have no real implementation get a
# stub that refuses through the same channel a broken device would — a build
# that fails to link on macOS is a tree nobody notices breaking further.
if(WIN32)
  target_sources(fluideq-dsp-host PRIVATE
    dsp-host/src/platform/windows/wasapi_backend.cpp
    # What Windows says about the outputs and the audio service, which is
    # what a failed reopen waits on instead of a retry clock.
    dsp-host/src/platform/windows/device_watch.cpp
    # The version resource, which is what Task Manager's Name column reads.
    # Without it this is one more row saying "FluidEQ" in a tree of eight, and
    # none of them says which is holding the memory.
    dsp-host/src/platform/windows/host.rc)
  set_source_files_properties(dsp-host/src/platform/windows/host.rc
    PROPERTIES COMPILE_DEFINITIONS
      "FEQ_HOST_VERSION_STRING=\"${FEQ_CORE_VERSION}\"")
  # What this process costs, which only this process can cheaply see: Electron
  # measures its own children and the host is not one of them.
  target_sources(fluideq-dsp-host PRIVATE
    dsp-host/src/platform/windows/process_stats_windows.cpp)
  # Both ship with Windows. `psapi` is where `GetProcessMemoryInfo` lives; on
  # Windows 7 and later the header redirects it into kernel32 and this import
  # library goes unused, which costs nothing and keeps the link honest about
  # what the code asked for.
  # `advapi32` is the service control manager, which the device watch asks to
  # be told when Windows Audio is running again.
  target_link_libraries(fluideq-dsp-host PRIVATE
    ole32 avrt psapi advapi32)

else()
  target_sources(fluideq-dsp-host PRIVATE
    dsp-host/src/platform/unsupported_backend.cpp
    dsp-host/src/platform/unsupported_process_stats.cpp)
  target_link_libraries(fluideq-dsp-host PRIVATE Threads::Threads)
endif()
target_compile_definitions(fluideq-dsp-host PRIVATE
  FEQ_BUILD_REVISION="${FEQ_BUILD_REVISION}")

# One known place for the build to leave the host, so the development runtime
# and the packaging step both know where to look without either of them
# guessing at a generator's directory layout.
#
# `FluidEQ-DSP` rather than the CMake target's name: this is the one process in
# the tree that is not Electron, and a machine-readable name in Task Manager is
# a name nobody reads. Electron's own children cannot be distinguished this way
# — they are all one binary and share one file description — so this is the
# only row in that list that can say what it actually is.
set_target_properties(fluideq-dsp-host PROPERTIES
  OUTPUT_NAME "FluidEQ-DSP"
  RUNTIME_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}/bin"
  RUNTIME_OUTPUT_DIRECTORY_DEBUG "${CMAKE_BINARY_DIR}/bin"
  RUNTIME_OUTPUT_DIRECTORY_RELEASE "${CMAKE_BINARY_DIR}/bin"
)

# Windows process-loopback capture is separate from the DSP host because it
# must exclude its own process tree. That places the tap before endpoint APOs:
# the sender's EQ can still be heard locally, while the network receives the
# unprocessed system mix and the receiver applies its own FluidEQ profile.
if(WIN32)
  add_executable(fluideq-remote-audio-capture
    remote-audio-capture/src/main.cpp
    remote-audio-capture/src/capture_args.cpp
    remote-audio-capture/src/capture_queue.cpp
    remote-audio-capture/src/capture_writer.cpp
    remote-audio-capture/src/mirror_output.cpp
    remote-audio-capture/src/mirror_control.cpp
    remote-audio-capture/src/hold_output.cpp
    # The second output plays through Share Audio's own playback engine.
    remote-audio-playback/src/playback_core.cpp
    remote-audio-playback/src/sinc_kernel.cpp)
  target_include_directories(fluideq-remote-audio-capture PRIVATE
    remote-audio-playback/src)
  target_link_libraries(fluideq-remote-audio-capture PRIVATE
    feq_strict ole32 avrt mmdevapi)
  set_target_properties(fluideq-remote-audio-capture PROPERTIES
    OUTPUT_NAME "FluidEQ-LAN-Capture"
    RUNTIME_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}/bin"
    RUNTIME_OUTPUT_DIRECTORY_DEBUG "${CMAKE_BINARY_DIR}/bin"
    RUNTIME_OUTPUT_DIRECTORY_RELEASE "${CMAKE_BINARY_DIR}/bin"
  )
endif()

add_subdirectory(remote-audio-playback)
add_executable(fluideq-capture-queue-test
  remote-audio-capture/tests/capture_queue_test.cpp
  remote-audio-capture/src/capture_queue.cpp)
target_link_libraries(fluideq-capture-queue-test PRIVATE feq_strict)
target_include_directories(fluideq-capture-queue-test PRIVATE remote-audio-capture/src)
add_test(NAME capture-queue COMMAND fluideq-capture-queue-test)
if(WIN32)
  add_executable(fluideq-capture-args-test
    remote-audio-capture/tests/capture_args_test.cpp
    remote-audio-capture/src/capture_args.cpp)
  target_link_libraries(fluideq-capture-args-test PRIVATE feq_strict)
  target_include_directories(fluideq-capture-args-test PRIVATE remote-audio-capture/src)
  add_test(NAME capture-args COMMAND fluideq-capture-args-test)
endif()

# The Processes list's meter: private working set, CPU time, reads and writes
# and the graphics card's figures for each of the app's processes, which Node
# cannot read (process-meter/src/main.cpp). Runs only while that list is open.
if(WIN32)
  add_executable(fluideq-process-meter
    process-meter/src/main.cpp
    process-meter/src/gpu_counters.cpp
    process-meter/src/process_tree.cpp
    process-meter/src/process-meter.rc)
  target_link_libraries(fluideq-process-meter PRIVATE feq_strict psapi pdh)
  set_source_files_properties(process-meter/src/process-meter.rc
    PROPERTIES COMPILE_DEFINITIONS
      "FEQ_METER_VERSION_STRING=\"${FEQ_CORE_VERSION}\"")
  set_target_properties(fluideq-process-meter PROPERTIES
    OUTPUT_NAME "FluidEQ-Meter"
    RUNTIME_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}/bin"
    RUNTIME_OUTPUT_DIRECTORY_DEBUG "${CMAKE_BINARY_DIR}/bin"
    RUNTIME_OUTPUT_DIRECTORY_RELEASE "${CMAKE_BINARY_DIR}/bin"
  )
endif()

# How the meter reads the GPU counters' instance names: plain C++, so it runs
# wherever the tree builds.
add_executable(fluideq-gpu-instance-test process-meter/tests/gpu_instance_test.cpp)
target_link_libraries(fluideq-gpu-instance-test PRIVATE feq_strict)
target_include_directories(fluideq-gpu-instance-test PRIVATE process-meter/src)
add_test(NAME gpu-instance COMMAND fluideq-gpu-instance-test)

# Game profiles' eyes: which program is in front, told by Windows itself
# (foreground-watch/src/main.cpp). Runs only while there are profiles to
# match, and exits when its input closes.
if(WIN32)
  add_executable(fluideq-foreground-watch
    foreground-watch/src/main.cpp
    foreground-watch/src/foreground-watch.rc)
  target_link_libraries(fluideq-foreground-watch PRIVATE feq_strict psapi version dwmapi)
  set_source_files_properties(foreground-watch/src/foreground-watch.rc
    PROPERTIES COMPILE_DEFINITIONS
      "FEQ_WATCH_VERSION_STRING=\"${FEQ_CORE_VERSION}\"")
  set_target_properties(fluideq-foreground-watch PROPERTIES
    OUTPUT_NAME "FluidEQ-Games"
    RUNTIME_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}/bin"
    RUNTIME_OUTPUT_DIRECTORY_DEBUG "${CMAKE_BINARY_DIR}/bin"
    RUNTIME_OUTPUT_DIRECTORY_RELEASE "${CMAKE_BINARY_DIR}/bin"
  )
endif()

# The compact player's system volume: the level and mute of the output Windows
# plays through, told by Windows itself (volume-watch/src/main.cpp). Runs only
# while the player shows its slider, and exits when its input closes.
if(WIN32)
  add_executable(fluideq-volume-watch
    volume-watch/src/main.cpp
    volume-watch/src/volume-watch.rc)
  target_link_libraries(fluideq-volume-watch PRIVATE feq_strict ole32)
  set_source_files_properties(volume-watch/src/volume-watch.rc
    PROPERTIES COMPILE_DEFINITIONS
      "FEQ_VOLUME_VERSION_STRING=\"${FEQ_CORE_VERSION}\"")
  set_target_properties(fluideq-volume-watch PROPERTIES
    OUTPUT_NAME "FluidEQ-Volume"
    RUNTIME_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}/bin"
    RUNTIME_OUTPUT_DIRECTORY_DEBUG "${CMAKE_BINARY_DIR}/bin"
    RUNTIME_OUTPUT_DIRECTORY_RELEASE "${CMAKE_BINARY_DIR}/bin"
  )
endif()

# The core (`core`, FluidEQ-Core): what FluidEQ's sound depends on from the
# moment FluidEQ starts to the moment it ends, in a program of its own, so
# none of it lives in a window or changes hands when one is put away; and
# the event loop it runs on (`io`). Each folder says its own targets.
if(WIN32)
  add_subdirectory(io)
  add_subdirectory(core)
endif()

# The outputs: when an output is plugged in, pulled out, made the default or
# has its effects changed, told by Windows itself (output-watch/src/main.cpp),
# so the app follows a new headset with its window hidden and nothing polls.
# Runs for as long as the app does, and exits when its input closes.
if(WIN32)
  # spatial_watch.cpp hears Windows' spatial sound events through C++/WinRT
  # from the SDK, like the media helper below: WindowsApp, and Microsoft's
  # projection compiled as external so /W4 /WX holds for this code alone.
  add_executable(fluideq-output-watch
    output-watch/src/main.cpp
    output-watch/src/spatial_watch.cpp
    output-watch/src/output-watch.rc)
  target_link_libraries(fluideq-output-watch PRIVATE
    feq_strict ole32 advapi32 WindowsApp)
  target_compile_options(fluideq-output-watch PRIVATE
    /external:anglebrackets /external:W0 /bigobj)
  set_source_files_properties(output-watch/src/output-watch.rc
    PROPERTIES COMPILE_DEFINITIONS
      "FEQ_OUTPUTS_VERSION_STRING=\"${FEQ_CORE_VERSION}\"")
  set_target_properties(fluideq-output-watch PROPERTIES
    OUTPUT_NAME "FluidEQ-Outputs"
    RUNTIME_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}/bin"
    RUNTIME_OUTPUT_DIRECTORY_DEBUG "${CMAKE_BINARY_DIR}/bin"
    RUNTIME_OUTPUT_DIRECTORY_RELEASE "${CMAKE_BINARY_DIR}/bin"
  )
endif()

# What the rest of the machine is playing, for the transport bar: Windows'
# media sessions, told by Windows itself through their WinRT events
# (media-watch/src/main.cpp) where a PowerShell loop used to read them every
# 700 ms. Runs while the window asks for it, and exits when its input closes.
# C++/WinRT from the SDK like the lighting helper, its headers compiled as
# external so /W4 /WX holds for this code and not for Microsoft's projection.
if(WIN32)
  add_executable(fluideq-media-watch
    media-watch/src/main.cpp
    media-watch/src/media-watch.rc)
  target_link_libraries(fluideq-media-watch PRIVATE feq_strict WindowsApp bcrypt)
  target_compile_options(fluideq-media-watch PRIVATE
    /external:anglebrackets /external:W0 /bigobj)
  set_source_files_properties(media-watch/src/media-watch.rc
    PROPERTIES COMPILE_DEFINITIONS
      "FEQ_MEDIA_VERSION_STRING=\"${FEQ_CORE_VERSION}\"")
  set_target_properties(fluideq-media-watch PROPERTIES
    OUTPUT_NAME "FluidEQ-Media"
    RUNTIME_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}/bin"
    RUNTIME_OUTPUT_DIRECTORY_DEBUG "${CMAKE_BINARY_DIR}/bin"
    RUNTIME_OUTPUT_DIRECTORY_RELEASE "${CMAKE_BINARY_DIR}/bin"
  )
endif()

# The media helper's lines, held byte for byte against the app's parser. Plain
# C++ with no Windows in it, so it runs wherever the tree builds.
add_executable(fluideq-media-line-test media-watch/tests/media_line_test.cpp)
target_link_libraries(fluideq-media-line-test PRIVATE feq_strict)
target_include_directories(fluideq-media-line-test PRIVATE media-watch/src)
add_test(NAME media-line COMMAND fluideq-media-line-test)

# Which session the bar shows, a session that is going left out of it: plain
# C++ like the lines.
add_executable(fluideq-media-choice-test media-watch/tests/media_choice_test.cpp)
target_link_libraries(fluideq-media-choice-test PRIVATE feq_strict)
target_include_directories(fluideq-media-choice-test PRIVATE media-watch/src)
add_test(NAME media-choice COMMAND fluideq-media-choice-test)

# The guard that makes an empty WinRT answer an ordinary failure, against a
# real C++/WinRT object.
if(WIN32)
  add_executable(fluideq-media-present-test
    media-watch/tests/media_present_test.cpp)
  target_link_libraries(fluideq-media-present-test PRIVATE feq_strict WindowsApp)
  target_compile_options(fluideq-media-present-test PRIVATE
    /external:anglebrackets /external:W0)
  target_include_directories(fluideq-media-present-test PRIVATE media-watch/src)
  add_test(NAME media-present COMMAND fluideq-media-present-test)
endif()

# The lighting helper: the app's hands on Windows Dynamic Lighting, and the one
# executable in the tree with Windows package identity (see
# lighting-host/src/identity.h for why it needs one and how it gets it).
#
# C++/WinRT, from the Windows SDK itself — the headers ship in the SDK's
# `cppwinrt` folder and link against WindowsApp.lib, so there is nothing to
# vendor. The SDK's headers are compiled as external (warning level 0): the
# project's /W4 /WX holds for this code, not for Microsoft's generated
# projection.
if(WIN32)
  # The signing certificate's full subject, which the embedded `msix` element
  # must repeat exactly. Read from the environment rather than passed as a
  # -D argument: a subject is commas, spaces and sometimes quotes
  # (O="Example, Inc."), and the build script hands its arguments to cmd.exe.
  # Read on every configure and never cached, so an unsigned build after a
  # signed one does not keep the release's publisher. A development name when
  # no release is being signed.
  if(NOT "$ENV{FLUIDEQ_SIGN_SUBJECT}" STREQUAL "")
    set(FEQ_LIGHTING_PUBLISHER "$ENV{FLUIDEQ_SIGN_SUBJECT}")
  else()
    set(FEQ_LIGHTING_PUBLISHER "CN=FluidEQ Development")
  endif()
  set(FEQ_LIGHTING_PACKAGE_NAME "FluidEQ.DynamicLighting")
  set(FEQ_LIGHTING_APPLICATION_ID "FluidEQLighting")
  set(FEQ_LIGHTING_PUBLISHER_XML "${FEQ_LIGHTING_PUBLISHER}")
  string(REPLACE "&" "&amp;" FEQ_LIGHTING_PUBLISHER_XML "${FEQ_LIGHTING_PUBLISHER_XML}")
  string(REPLACE "<" "&lt;" FEQ_LIGHTING_PUBLISHER_XML "${FEQ_LIGHTING_PUBLISHER_XML}")
  string(REPLACE ">" "&gt;" FEQ_LIGHTING_PUBLISHER_XML "${FEQ_LIGHTING_PUBLISHER_XML}")
  string(REPLACE "\"" "&quot;" FEQ_LIGHTING_PUBLISHER_XML "${FEQ_LIGHTING_PUBLISHER_XML}")
  configure_file(lighting-host/src/lighting-host.manifest.in
    "${CMAKE_BINARY_DIR}/lighting-host.manifest" @ONLY)

  add_executable(fluideq-lighting-host WIN32
    lighting-host/src/main.cpp
    lighting-host/src/lamp_arrays.cpp
    lighting-host/src/razer_devices.cpp
    lighting-host/src/identity.cpp
    lighting-host/src/lighting_settings.cpp
    lighting-host/src/lighting-host.rc)
  target_link_libraries(fluideq-lighting-host PRIVATE feq_strict WindowsApp shell32)
  target_compile_options(fluideq-lighting-host PRIVATE
    /external:anglebrackets /external:W0 /bigobj)
  set_source_files_properties(lighting-host/src/lighting-host.rc
    PROPERTIES COMPILE_DEFINITIONS
      "FEQ_LIGHTING_VERSION_STRING=\"${FEQ_CORE_VERSION}\"")
  # Embedded, not beside the exe: Windows ignores a manifest file next to an
  # executable that already carries one, and reads package identity only from
  # the embedded manifest.
  target_link_options(fluideq-lighting-host PRIVATE
    "/MANIFEST:EMBED"
    "/MANIFESTINPUT:${CMAKE_BINARY_DIR}/lighting-host.manifest"
    "/ENTRY:wWinMainCRTStartup")
  set_target_properties(fluideq-lighting-host PROPERTIES
    # The linker is not told the manifest is an input, so without this a
    # publisher that changed between builds would leave the old one embedded
    # in an exe Ninja considers up to date.
    LINK_DEPENDS "${CMAKE_BINARY_DIR}/lighting-host.manifest"
    OUTPUT_NAME "FluidEQ-Lighting"
    RUNTIME_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}/bin"
    RUNTIME_OUTPUT_DIRECTORY_DEBUG "${CMAKE_BINARY_DIR}/bin"
    RUNTIME_OUTPUT_DIRECTORY_RELEASE "${CMAKE_BINARY_DIR}/bin"
  )

  add_executable(fluideq-lighting-wire-test lighting-host/tests/wire_test.cpp)
  target_link_libraries(fluideq-lighting-wire-test PRIVATE feq_strict)
  add_test(NAME lighting-wire COMMAND fluideq-lighting-wire-test)
endif()

add_executable(fluideq-room-ambience-test dsp-core/tests/room_ambience_test.cpp)
target_link_libraries(fluideq-room-ambience-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME room-ambience COMMAND fluideq-room-ambience-test)

add_executable(fluideq-room-comparison-test dsp-core/tests/room_comparison_test.cpp)
target_link_libraries(fluideq-room-comparison-test PRIVATE fluideq-dsp-core feq_strict)
add_test(NAME room-comparison COMMAND fluideq-room-comparison-test)
