/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What the two files of `OutputGuard` share and nobody else needs: the
 * numbers of a level that is owed. `output_guard.cpp` holds what every block
 * does; `output_guard_level.cpp` how a level reaches the guard from an edit,
 * apart because the one file had passed 500 lines.
 *
 * A named namespace, not an anonymous one: MSVC names what an anonymous
 * namespace holds after the path of the file it was compiled from, and the
 * engine has to build to the same bytes wherever it is built
 * (`repro_test.cpp`).
 */
#ifndef FLUIDEQ_ENGINE_OUTPUT_GUARD_INTERNAL_H
#define FLUIDEQ_ENGINE_OUTPUT_GUARD_INTERNAL_H

namespace fluideq_engine::output_guard_internal {

/**
 * A level asked down after its edit is heard (`move_target`): how long the
 * music plays on where it was once the edits have stopped, how fast what is
 * owed then comes off, and how much may be owed at all.
 *
 * A second and a half is long enough to hear what a band raised does to the
 * sound before anything else moves, and it outlasts a preset's two writes
 * and the first look that follows them (0.5 to 1.3 s on a quiet machine).
 * 2 dB a second is under a sixth of the pace a late level otherwise takes:
 * 4 dB go in two seconds, which is heard as the volume settling and not as
 * a move. Six decibels at most: over that the limiter is holding back more
 * than Punch's whole dial would on most music and what is heard is the
 * limiter, so the rest of a larger drop is taken as before, at the late
 * glide's pace. All three are Ivan's ears' to change; the measurements only
 * say the level no longer dips (`level_owed_test.cpp`).
 */
constexpr double kOwedWaitSeconds = 1.5;
constexpr double kOwedDbPerSecond = 2.0;
constexpr double kOwedMostDb = 6.0;

/**
 * How long what is owed goes on waiting for a level that is still being
 * worked out (`owed_waits`). A preset's level is ten seconds of music
 * through its whole chain, replayed on a thread below normal priority: a
 * second on a quiet machine, 3.6 s on Ivan's with the app in development
 * beside it, 8.4 s on one core shared with a busy thread while other
 * builds ran. Left to come off after its second and a half, the curve's
 * 1.9 dB would be gone by then and the rack's 4.3 dB up would arrive on top
 * of it — the bump again, slower; at six seconds it still did, on that
 * shared core. Every held graph is told a level, a NaN at the least
 * (`Watcher::settle_level`), so this is only for a watcher that has gone:
 * half a minute, three times the longest level seen, and not for good.
 */
constexpr double kOwedPatienceSeconds = 30.0;

}  // namespace fluideq_engine::output_guard_internal

#endif  // FLUIDEQ_ENGINE_OUTPUT_GUARD_INTERNAL_H
