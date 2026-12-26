/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "../background_work.h"

#include <sys/resource.h>

void feq_begin_background_work() {
  // Refused, it reads at normal priority: slower for others, never wrong.
  static_cast<void>(setpriority(PRIO_PROCESS, 0, 10));
}
