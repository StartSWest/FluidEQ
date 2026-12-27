/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#pragma once

#include <windows.h>

#include <optional>
#include <utility>

namespace fluideq_engine {

/** A file version's first two numbers, as Microsoft's runtime is told apart. */
using RuntimeVersion = std::pair<unsigned, unsigned>;

/** The version a loaded module carries, or nothing when it carries none. */
std::optional<RuntimeVersion> module_version(HMODULE module);

/** Whether ONNX Runtime would fault on a C++ runtime of this version. */
bool too_old_for_voice(RuntimeVersion version);

/**
 * The version of an old C++ runtime this process already holds, or nothing.
 *
 * The voice library (`onnxruntime.dll`) is Microsoft's own build and asks for
 * `msvcp140.dll`. Windows gives it the one already in the process, whatever
 * folder that came from, and audiodg.exe is shared with every other program's
 * effects. On a runtime from before 14.40 its first mutex faults as the
 * library loads, and that takes the audio service's process down with it
 * (issue 113; seen with 14.25, 14.29 and 14.30, not with 14.44). So where one
 * is found the library is not loaded, and the sound plays without the voice
 * cleaner. The engine itself has its runtime inside (`native/CMakeLists.txt`).
 */
std::optional<RuntimeVersion> old_runtime_in_process();

}  // namespace fluideq_engine
