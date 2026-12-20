# FluidEQ — GPL-3.0-or-later
# The Mac's `FluidEQ-Games`: the same protocol as `foreground-watch`.
enable_language(OBJC)
add_executable(fluideq-mac-games main.m)
target_compile_options(fluideq-mac-games PRIVATE -fobjc-arc -Wall -Wextra -Werror)
target_link_libraries(fluideq-mac-games PRIVATE
  "-framework AppKit" "-framework Foundation")
set_target_properties(fluideq-mac-games PROPERTIES OUTPUT_NAME "FluidEQ-Games"
  RUNTIME_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}/bin")
