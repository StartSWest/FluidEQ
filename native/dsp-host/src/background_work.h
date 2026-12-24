/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#ifndef FLUIDEQ_HOST_BACKGROUND_WORK_H
#define FLUIDEQ_HOST_BACKGROUND_WORK_H

/**
 * This process is reading a file for later, and gives way to everything else.
 *
 * Its priority goes under normal, asked by the process itself before it opens
 * anything: asked by the app after starting it, the first of the work would
 * run beside the song it must not disturb. The platform's own decoder is made
 * ready on this thread too, which the host's audio threads do for themselves.
 */
void feq_begin_background_work();

#endif /* FLUIDEQ_HOST_BACKGROUND_WORK_H */
