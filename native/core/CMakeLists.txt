#[[
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
]]

# FluidEQ-Core: holds the engine's line to FluidEQ and takes the sound off
# every output when FluidEQ ends without doing so itself. Runs for as long
# as FluidEQ does.
add_library(fluideq-core-parts STATIC
  src/json.cpp
  src/keys.cpp
  src/quit_recipe.cpp
  src/links.cpp
  src/core_host.cpp)
target_include_directories(fluideq-core-parts PUBLIC src)
target_link_libraries(fluideq-core-parts
  PUBLIC fluideq-io bcrypt PRIVATE feq_strict)

add_executable(fluideq-core WIN32
  src/main.cpp
  src/session_window.cpp
  src/core.rc)
target_link_libraries(fluideq-core
  PRIVATE fluideq-core-parts shell32 feq_strict)
set_source_files_properties(src/core.rc
  PROPERTIES COMPILE_DEFINITIONS
    "FEQ_SOUND_CORE_VERSION_STRING=\"${FEQ_CORE_VERSION}\"")
set_target_properties(fluideq-core PROPERTIES
  OUTPUT_NAME "FluidEQ-Core"
  RUNTIME_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}/bin"
  RUNTIME_OUTPUT_DIRECTORY_DEBUG "${CMAKE_BINARY_DIR}/bin"
  RUNTIME_OUTPUT_DIRECTORY_RELEASE "${CMAKE_BINARY_DIR}/bin"
)

add_executable(fluideq-core-json-test tests/core_json_test.cpp)
target_link_libraries(fluideq-core-json-test
  PRIVATE fluideq-core-parts feq_strict)
add_test(NAME core-json COMMAND fluideq-core-json-test)

add_executable(fluideq-core-recipe-test tests/core_recipe_test.cpp)
target_link_libraries(fluideq-core-recipe-test
  PRIVATE fluideq-core-parts feq_strict)
add_test(NAME core-recipe COMMAND fluideq-core-recipe-test)

# With the engine's own end of the line compiled in (`owner_link.cpp`).
add_executable(fluideq-core-keys-test
  tests/core_keys_test.cpp
  src/session_window.cpp)
target_link_libraries(fluideq-core-keys-test
  PRIVATE fluideq-core-parts feq_strict)
add_test(NAME core-keys COMMAND fluideq-core-keys-test)

add_executable(fluideq-core-host-test
  tests/core_host_test.cpp
  ${CMAKE_CURRENT_SOURCE_DIR}/../system-apo/src/owner_link.cpp)
target_link_libraries(fluideq-core-host-test
  PRIVATE fluideq-core-parts feq_strict)
add_test(NAME core-host COMMAND fluideq-core-host-test)

# The helpers FluidEQ keeps running let go of the pipes they inherit, or main
# never hears that Chromium's graphics process died
# (`common/inherited_pipes.h`). The real programs, one test each; not the
# lighting host, which takes the lamps of whoever runs the tests, nor the
# capture, which ends by itself with no output to capture.
add_executable(fluideq-inherited-pipes-test tests/inherited_pipes_test.cpp)
target_link_libraries(fluideq-inherited-pipes-test PRIVATE feq_strict)
add_test(NAME inherited-pipes COMMAND fluideq-inherited-pipes-test)
set_tests_properties(inherited-pipes PROPERTIES TIMEOUT 30)
function(feq_inherited_pipes_test name target)
  add_test(NAME inherited-pipes-${name}
    COMMAND fluideq-inherited-pipes-test $<TARGET_FILE:${target}> ${ARGN})
  set_tests_properties(inherited-pipes-${name} PROPERTIES TIMEOUT 30)
endfunction()
feq_inherited_pipes_test(core fluideq-core --key inherited-pipes-test --main @pid)
# With no command sent to it, the host opens no output.
feq_inherited_pipes_test(dsp-host fluideq-dsp-host --parent-pid @pid)
feq_inherited_pipes_test(process-meter fluideq-process-meter)
feq_inherited_pipes_test(foreground-watch fluideq-foreground-watch)
feq_inherited_pipes_test(volume-watch fluideq-volume-watch)
feq_inherited_pipes_test(output-watch fluideq-output-watch)
feq_inherited_pipes_test(media-watch fluideq-media-watch FluidEQ.InheritedPipesTest)
feq_inherited_pipes_test(playback fluideq-remote-audio-playback --parent-pid @pid)
# These end by themselves where Windows has no sound or media to tell of.
set_tests_properties(inherited-pipes-volume-watch inherited-pipes-output-watch
  inherited-pipes-media-watch PROPERTIES SKIP_RETURN_CODE 77)
