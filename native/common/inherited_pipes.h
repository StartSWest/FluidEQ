/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#pragma once

/**
 * A HELPER LETS GO OF EVERY PIPE IT WAS NOT MEANT TO HAVE, BEFORE ANYTHING.
 *
 * Node starts a program with every inheritable handle of FluidEQ's main
 * process, not only the three the program is given to speak on. Chromium, in
 * that same process, makes its end of the pipe to each process it starts
 * inheritable, and has it so for the moment that start takes. A helper started
 * in that moment holds a copy of it for as long as it runs, and a pipe only
 * breaks when its last holder lets go: main never hears that the graphics
 * process died, and the next thing it asks of it waits for ever, with the
 * window not shown yet (Chromium's `GpuChannelHost::VerifyFlush`, 2026-12-27).
 *
 * The sound core starts exactly then, at every launch. In Windows Sandbox,
 * where the graphics process gives up once and is started again, FluidEQ 3.2
 * never opened. In a plain Electron 44.13.3 on a real card, its graphics
 * process ended: told of it within 50 ms with no helper; never told with one
 * started as the app was ready, until that helper ended.
 *
 * First thing in a helper's `main`, before it opens a handle of its own or
 * starts a thread. In every one FluidEQ keeps running but the DSP host, whose
 * sources are in the DSP receipts: it goes in the next time those are rendered.
 */

#ifndef NOMINMAX
#define NOMINMAX
#endif
#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#include <windows.h>

namespace feq {

/**
 * Closes the inherited pipes that are not this process's input, output or
 * errors. A handle that came by inheritance is still marked inheritable, and
 * one Windows opened in this process for itself is not. Only pipes: the rest
 * keeps nobody waiting, and a console's handles are among it.
 *
 * A helper given more than those three by its starter cannot use this as it
 * is; none is.
 */
inline void close_inherited_pipes() noexcept {
  const HANDLE own[] = {GetStdHandle(STD_INPUT_HANDLE),
                        GetStdHandle(STD_OUTPUT_HANDLE),
                        GetStdHandle(STD_ERROR_HANDLE)};
  DWORD left = 0;
  if (GetProcessHandleCount(GetCurrentProcess(), &left) == FALSE) {
    return;
  }
  // Handles are multiples of four, and an inherited one has the number it had
  // in the process it came from: a few thousand there. The end is for a count
  // that a thread of Windows' own changed meanwhile.
  constexpr ULONG_PTR kStep = 4;
  constexpr ULONG_PTR kEnd = 0x100000;
  for (ULONG_PTR value = kStep; left > 0 && value < kEnd; value += kStep) {
    const HANDLE handle = reinterpret_cast<HANDLE>(value);
    DWORD flags = 0;
    if (GetHandleInformation(handle, &flags) == FALSE) {
      continue;
    }
    --left;
    if ((flags & HANDLE_FLAG_INHERIT) == 0 || handle == own[0] ||
        handle == own[1] || handle == own[2]) {
      continue;
    }
    if (GetFileType(handle) == FILE_TYPE_PIPE) {
      CloseHandle(handle);
    }
  }
}

}  // namespace feq
