#[[
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
]]

# The macOS engine: the FluidEQ Engine's own graph (`native/system-apo`'s DSP
# core, the code the Windows effect runs), applied to every app's sound.
#
# macOS has no audio effect slot to load into, so the engine is a process of
# FluidEQ's own: a Core Audio process tap takes what every other process plays
# and silences it at the source, and a private aggregate device plays the
# processed copy to the output. FluidEQ's Library player is one of those
# processes, which is how it gets the EQ — exactly as on Windows, where the
# effect processes the player's output like any other stream.
#
# macOS only, as the effect it mirrors is Windows only. Objective-C++ for the
# one file that needs it: `AudioHardwareCreateProcessTap` takes a
# `CATapDescription`, which is an Objective-C class.

enable_language(OBJCXX)

# The Windows effect's own version (`engine.rc`), which the app gates every
# engine feature on — the Room, Game mode, the curve comparison. Read from
# that file rather than written here a second time: this engine is built from
# the same tree, so it has every feature that number names, and a release that
# raises it raises it for both engines.
set(FEQ_ENGINE_RC "${CMAKE_CURRENT_SOURCE_DIR}/../system-apo/src/engine.rc")
file(STRINGS "${FEQ_ENGINE_RC}" FEQ_ENGINE_FILEVERSION REGEX "^FILEVERSION ")
string(REGEX MATCHALL "[0-9]+" FEQ_ENGINE_VERSION_PARTS
  "${FEQ_ENGINE_FILEVERSION}")
list(JOIN FEQ_ENGINE_VERSION_PARTS "." FEQ_ENGINE_VERSION)
if(NOT FEQ_ENGINE_VERSION MATCHES "^[0-9]+\\.[0-9]+\\.[0-9]+\\.[0-9]+$")
  message(FATAL_ERROR
    "The engine's version could not be read from ${FEQ_ENGINE_RC}")
endif()
set_property(DIRECTORY APPEND PROPERTY CMAKE_CONFIGURE_DEPENDS
  "${FEQ_ENGINE_RC}")

# The display frame — the DSP page's meters, the automatic preamp's readout —
# is built by the Windows effect's own `analysis_snapshot.cpp`, compiled here
# unchanged, so a meter main adds to the frame reaches a Mac without a line
# written for the Mac. That file includes "analysis_link.h", the effect's
# class and Windows' header, and a quoted include is looked for beside the
# including file before anywhere else. So it is compiled from a copy placed
# beside a header of this program's that declares the same class for a Mac
# (`mac_analysis_link.h`); `configure_file` copies it again whenever the
# original changes, and `file(CONFIGURE)` writes the header only when it
# differs, so neither rebuilds anything that has not changed.
set(FEQ_FROM_EFFECT "${CMAKE_CURRENT_BINARY_DIR}/from-effect")
configure_file(../system-apo/src/analysis_snapshot.cpp
  "${FEQ_FROM_EFFECT}/analysis_snapshot.cpp" COPYONLY)
file(CONFIGURE OUTPUT "${FEQ_FROM_EFFECT}/analysis_link.h" CONTENT
  "// Written by native/mac-engine/CMakeLists.txt: the effect's analysis\n// class, as the Mac engine declares it.\n#include \"mac_analysis_link.h\"\n")

# Auto normalize's level for an edit, a preset and a song — the effect's own
# sources again, unchanged, for the same reason: what `main` teaches the level
# on Windows it has taught the Mac's. Three of them need nothing of Windows
# and are compiled where they are. `watcher_level.cpp` is written as a part of
# the effect's `Watcher` and includes "watcher.h"; `chain_signature.cpp`
# includes "log.h" and <windows.h>. Each of those two is compiled from a copy
# beside headers of this program's that declare the same names for a Mac
# (`mac_level_watcher.h`, `mac_effect_log.h`), and the signature alone is
# given `src/effect_shims`, where the one question it asks of Windows — an
# impulse file's size and write time — is answered by macOS.
configure_file(../system-apo/src/watcher_level.cpp
  "${FEQ_FROM_EFFECT}/watcher_level.cpp" COPYONLY)
configure_file(../system-apo/src/chain_signature.cpp
  "${FEQ_FROM_EFFECT}/chain_signature.cpp" COPYONLY)
file(CONFIGURE OUTPUT "${FEQ_FROM_EFFECT}/watcher.h" CONTENT
  "// Written by native/mac-engine/CMakeLists.txt: the part of the effect's\n// watcher the Mac engine has.\n#include \"mac_level_watcher.h\"\n")
file(CONFIGURE OUTPUT "${FEQ_FROM_EFFECT}/log.h" CONTENT
  "// Written by native/mac-engine/CMakeLists.txt: the effect's log, as the\n// Mac engine has one.\n#include \"mac_effect_log.h\"\n")

add_library(fluideq-mac-level STATIC
  ../system-apo/src/level_prediction.cpp
  ../system-apo/src/level_quick_look.cpp
  "${FEQ_FROM_EFFECT}/chain_signature.cpp"
  src/mac_effect_log.cpp)
set_source_files_properties("${FEQ_FROM_EFFECT}/chain_signature.cpp" PROPERTIES
  COMPILE_OPTIONS "-I${CMAKE_CURRENT_SOURCE_DIR}/src/effect_shims")
target_include_directories(fluideq-mac-level PUBLIC
  src
  ../system-apo/src
  ../system-apo/src/platform/posix)
target_link_libraries(fluideq-mac-level PUBLIC
  fluideq-engine-dsp fluideq-engine-config PRIVATE feq_strict)

# The stages a graph's delay is made of, by the names the app reads: the
# effect's own list (`latency_parts_of` in `watcher_load.cpp`), taken from
# that file as text. A copy written here went stale each time `main` named a
# stage — six by 3.0 — and the page then left that stage out of the delay it
# shows, with nothing failing anywhere.
set(FEQ_WATCHER_LOAD
  "${CMAKE_CURRENT_SOURCE_DIR}/../system-apo/src/watcher_load.cpp")
file(READ "${FEQ_WATCHER_LOAD}" FEQ_WATCHER_LOAD_TEXT)
set(FEQ_LATENCY_OPENS "named[] = {")
string(FIND "${FEQ_WATCHER_LOAD_TEXT}" "${FEQ_LATENCY_OPENS}" FEQ_LATENCY_AT)
if(FEQ_LATENCY_AT LESS 0)
  message(FATAL_ERROR
    "The delay's stage names were not found in ${FEQ_WATCHER_LOAD}")
endif()
string(LENGTH "${FEQ_LATENCY_OPENS}" FEQ_LATENCY_SKIP)
math(EXPR FEQ_LATENCY_FROM "${FEQ_LATENCY_AT} + ${FEQ_LATENCY_SKIP}")
string(SUBSTRING "${FEQ_WATCHER_LOAD_TEXT}" ${FEQ_LATENCY_FROM} -1
  FEQ_LATENCY_REST)
string(FIND "${FEQ_LATENCY_REST}" "};" FEQ_LATENCY_END)
if(FEQ_LATENCY_END LESS 0)
  message(FATAL_ERROR
    "The delay's stage names do not end in ${FEQ_WATCHER_LOAD}")
endif()
string(SUBSTRING "${FEQ_LATENCY_REST}" 0 ${FEQ_LATENCY_END} FEQ_LATENCY_NAMES)
if(NOT FEQ_LATENCY_NAMES MATCHES "\"leveler\"" OR
   NOT FEQ_LATENCY_NAMES MATCHES "\"preamp\"")
  message(FATAL_ERROR
    "What was read from ${FEQ_WATCHER_LOAD} is not the delay's stage names")
endif()
file(CONFIGURE OUTPUT "${FEQ_FROM_EFFECT}/latency_names.inc" CONTENT
  "// Written by native/mac-engine/CMakeLists.txt from the effect's\n// watcher_load.cpp.\n@FEQ_LATENCY_NAMES@\n" @ONLY)
set_property(DIRECTORY APPEND PROPERTY CMAKE_CONFIGURE_DEPENDS
  "${FEQ_WATCHER_LOAD}")

add_library(fluideq-mac-graph STATIC
  src/engine.cpp
  src/config_file.cpp
  src/mac_analysis_link.cpp
  src/speaker_layout.cpp
  src/status_report.cpp
  src/voice_model.cpp
  # The status text both engines print, so the app reads them alike. The
  # effect's writer beside it is Windows' own and stays there.
  ../system-apo/src/status_json.cpp
  "${FEQ_FROM_EFFECT}/analysis_snapshot.cpp"
  "${FEQ_FROM_EFFECT}/watcher_level.cpp")
target_include_directories(fluideq-mac-graph PUBLIC
  src
  ../system-apo/src
  ../system-apo/src/platform/posix
  PRIVATE "${FEQ_FROM_EFFECT}")
target_link_libraries(fluideq-mac-graph PUBLIC
  fluideq-mac-level fluideq-engine-dsp fluideq-engine-config
  PRIVATE feq_strict)

add_executable(fluideq-mac-engine
  src/main.cpp src/audio_permission.cpp src/controller.cpp
  src/dir_watch.cpp src/output_devices.cpp src/output_speakers.cpp
  src/system_tap.mm)
target_link_libraries(fluideq-mac-engine PRIVATE
  fluideq-mac-graph feq_strict
  "-framework AudioToolbox"
  "-framework CoreAudio"
  "-framework CoreFoundation"
  "-framework Foundation")
set_source_files_properties(src/system_tap.mm PROPERTIES
  COMPILE_OPTIONS "-fobjc-arc")
target_compile_definitions(fluideq-mac-engine PRIVATE
  FEQ_BUILD_REVISION="${FEQ_BUILD_REVISION}"
  FEQ_ENGINE_VERSION="${FEQ_ENGINE_VERSION}")
# `FluidEQ-Engine`, like the Windows effect's file: it is the name somebody
# reads in Activity Monitor while working out what is holding their sound.
set_target_properties(fluideq-mac-engine PROPERTIES
  OUTPUT_NAME "FluidEQ-Engine"
  RUNTIME_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}/bin"
  RUNTIME_OUTPUT_DIRECTORY_DEBUG "${CMAKE_BINARY_DIR}/bin"
  RUNTIME_OUTPUT_DIRECTORY_RELEASE "${CMAKE_BINARY_DIR}/bin")

# Exercise the real file reader and graph without opening a device or taking
# the system's sound. Shared-engine tests cannot catch a Mac-only filename.
add_executable(fluideq-mac-engine-config-test tests/engine_config_test.cpp)
target_include_directories(fluideq-mac-engine-config-test PRIVATE
  ../system-apo/tests)
target_link_libraries(fluideq-mac-engine-config-test PRIVATE
  fluideq-mac-graph feq_strict)
add_test(NAME mac-engine-config COMMAND fluideq-mac-engine-config-test)

# Which of a cycle's channels are the music, when the output is an audio
# interface whose own inputs arrive ahead of it. Share Audio reads its tap by
# the same header (`../mac-remote-audio/capture.mm`).
add_executable(fluideq-mac-tap-input-test tests/tap_input_test.cpp)
target_include_directories(fluideq-mac-tap-input-test PRIVATE src)
target_link_libraries(fluideq-mac-tap-input-test PRIVATE feq_strict)
add_test(NAME mac-engine-tap-input COMMAND fluideq-mac-tap-input-test)

# An output's speakers: which channel is which, however macOS orders them,
# each read from its place and played back into it, and stereo told from
# surround by what is heard.
add_executable(fluideq-mac-speakers-test
  tests/speakers_test.cpp src/speaker_layout.cpp
  ../system-apo/src/channel_layout.cpp)
target_include_directories(fluideq-mac-speakers-test PRIVATE
  src ../system-apo/src ../system-apo/include)
target_link_libraries(fluideq-mac-speakers-test PRIVATE feq_strict)
add_test(NAME mac-engine-speakers COMMAND fluideq-mac-speakers-test)

# And the whole engine on them: a film's channels each in their own place of
# the Room, and a film starting after a song without a hole between them.
add_executable(fluideq-mac-engine-surround-test
  tests/engine_surround_test.cpp)
target_include_directories(fluideq-mac-engine-surround-test PRIVATE
  ../system-apo/tests)
target_link_libraries(fluideq-mac-engine-surround-test PRIVATE
  fluideq-mac-graph feq_strict)
add_test(NAME mac-engine-surround COMMAND fluideq-mac-engine-surround-test)

# That this engine asks the effect's level code for an edit's level at all:
# the one thing neither the effect's tests nor the compiler can say.
add_executable(fluideq-mac-engine-level-test tests/engine_level_test.cpp)
target_include_directories(fluideq-mac-engine-level-test PRIVATE
  ../system-apo/tests)
target_link_libraries(fluideq-mac-engine-level-test PRIVATE
  fluideq-mac-graph feq_strict)
add_test(NAME mac-engine-level COMMAND fluideq-mac-engine-level-test)

# And that a level being worked out can ask the watch whether a newer edit
# has landed without that edit's wake being lost. It waits on the wake
# itself, so a lost one is this test never ending: hence the limit.
add_executable(fluideq-mac-dir-watch-test
  tests/dir_watch_test.cpp src/dir_watch.cpp)
target_include_directories(fluideq-mac-dir-watch-test PRIVATE
  src ../system-apo/tests)
target_link_libraries(fluideq-mac-dir-watch-test PRIVATE
  fluideq-engine-dsp feq_strict)
add_test(NAME mac-engine-dir-watch COMMAND fluideq-mac-dir-watch-test)
set_tests_properties(mac-engine-dir-watch PROPERTIES TIMEOUT 30)

# The effect's own tests of that level, built here against the Mac's signature
# and run by this compiler on this processor: `main` builds them on Windows
# only, because there they compile the effect's log and paths in.
foreach(FEQ_LEVEL_TEST
    level_prediction level_whole_chain level_handover level_quick_look punch)
  string(REPLACE "_" "-" FEQ_LEVEL_NAME "${FEQ_LEVEL_TEST}")
  add_executable(fluideq-mac-${FEQ_LEVEL_NAME}-test
    ../system-apo/tests/${FEQ_LEVEL_TEST}_test.cpp)
  target_include_directories(fluideq-mac-${FEQ_LEVEL_NAME}-test PRIVATE
    ../system-apo/tests)
  target_link_libraries(fluideq-mac-${FEQ_LEVEL_NAME}-test PRIVATE
    fluideq-mac-level feq_strict)
  add_test(NAME mac-engine-${FEQ_LEVEL_NAME}
    COMMAND fluideq-mac-${FEQ_LEVEL_NAME}-test)
endforeach()
