/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "../../background_work.h"

#include <windows.h>

#include <objbase.h>

void feq_begin_background_work() {
  // Refused, it reads at normal priority: slower for others, never wrong.
  SetPriorityClass(GetCurrentProcess(), BELOW_NORMAL_PRIORITY_CLASS);
  // For Media Foundation, and for the life of the process.
  static_cast<void>(CoInitializeEx(nullptr, COINIT_MULTITHREADED));
}
