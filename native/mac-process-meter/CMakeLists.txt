# FluidEQ — GPL-3.0-or-later
# The Mac's `FluidEQ-Meter`: the same protocol as `process-meter`.
add_executable(fluideq-mac-process-meter main.cpp)
target_link_libraries(fluideq-mac-process-meter PRIVATE feq_strict
  "-framework IOKit" "-framework CoreFoundation")
set_target_properties(fluideq-mac-process-meter PROPERTIES
  OUTPUT_NAME "FluidEQ-Meter"
  RUNTIME_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}/bin")
