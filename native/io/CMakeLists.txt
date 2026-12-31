#[[
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
]]

# The helpers' event loop: one thread on an I/O completion port, as Node's
# own loop is on Windows, with named pipes on it.
add_library(fluideq-io STATIC
  src/loop.cpp
  src/pipes.cpp)
target_include_directories(fluideq-io PUBLIC include)
target_link_libraries(fluideq-io PUBLIC ntdll bcrypt PRIVATE feq_strict)
