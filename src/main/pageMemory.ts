/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * HOW MUCH LITTER THE WINDOW'S PAGE AND ITS THREADS MAY PILE UP.
 *
 * A theme's devices, the graph and a scene are drawn by some fifteen threads
 * of the page, up to 240 times a second, and every frame leaves its litter:
 * canvas states, paths, the message that asked for it. V8 sweeps a thread
 * when its heap reaches a size chosen for a whole web page, so each of them
 * kept a minute and more of it, on a computer with memory to spare. Electron
 * 44 waits longer still than 43 did (blink's own share of the threads: 43 MB
 * there, 131 here).
 *
 * MEASURED on a real card with a theme of four devices, 2560 × 1392, Electron
 * 44.13.3 (2026-12-27), the page alone, in MB: as the app, as the compact
 * player from it, as the app again.
 *
 *   as it was                579   652 (740 at its peak)   705
 *   2 MB and 8 MB, these     388   399 (439)               412
 *   the 8 MB alone           424   451                     487
 *   1 MB and 8 MB            395   410                     417
 *   1 MB and 16 MB           456   511                     532
 *
 * Swept at each change (`pageSweep.ts`). FluidEQ sweeps on the way to the
 * player alone, and is 450 as the app again: the rest is not worth 130 ms more
 * of a window that is awaited.
 *
 * The processor and the frames a second were the same with and without, and so
 * was the time the window takes to stand (1,016 and 1,038 ms, four launches
 * of each in turn).
 *
 * - `max-semi-space-size`: the room for what is new, two halves of it in
 *   each thread, which took some 7 MB of every one of them.
 * - `initial-old-space-size`: where the first full sweep comes, counting
 *   what the browser holds for the page's objects. From then on V8 goes by
 *   what is really alive, so a heap that needs more has it.
 *
 * GIVEN TO THIS WINDOW'S OWN PROCESS, and not to the app's command line: a
 * page of Online Media is somebody else's, and gets none of it (looked at in
 * both processes).
 */
const PAGE_MEMORY_ARGUMENTS: readonly string[] = [
  '--js-flags=--max-semi-space-size=2 --initial-old-space-size=8',
];

export default PAGE_MEMORY_ARGUMENTS;
