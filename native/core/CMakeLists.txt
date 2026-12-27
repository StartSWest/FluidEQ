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
