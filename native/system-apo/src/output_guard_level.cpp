/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * How a level reaches the output guard from an edit: held while it is
 * worked out, moved by each look at the music, settled, and taken across
 * when one graph hands over to another. Split from `output_guard.cpp`,
 * which holds what the guard does with every block.
 */

#include <algorithm>
#include <cmath>
#include <cstdint>

#include "output_guard.h"
#include "output_guard_internal.h"

namespace fluideq_engine {

using namespace output_guard_internal;

namespace {

/**
 * How long a level takes that changes with its edit (`move_target`): the
 * bands' own crossfade (`IirCascade::kFadeSeconds`), so the level and the EQ
 * it is for move together.
 */
constexpr double kEditGlideSeconds = 0.02;

/**
 * How a level moves that arrives after its edit is already heard: a look at
 * the music, landing a few blocks to a second and a half later
 * (`move_target`). At 12 dB a second, and never in under a tenth of one.
 *
 * Why 12: 3 dB takes a quarter of a second and 6 dB half of one, which is
 * heard as the volume easing to its place right behind the edit; the same
 * 3 dB in 20 ms is a step. A level going up cannot be heard arriving any
 * faster in any case — the limiter lets its gain back up at its own
 * release, 6 dB in a third of a second — and going down, the limiter holds
 * the ceiling for that quarter of a second as it did for the whole wait
 * before the level came. Why a tenth of a second at least: a dial being
 * turned gets a look every 40 to 160 ms, each a few tenths of a decibel
 * from the one before, and gliding each over 20 ms drew a staircase where a
 * tenth of a second joins them into one ramp. Ivan's ears settle both
 * numbers; the measurements only say neither is a step
 * (`level_glide_test.cpp`).
 */
constexpr double kLateGlideDbPerSecond = 12.0;
constexpr double kLateGlideSeconds = 0.1;

constexpr double kPi = 3.14159265358979323846;

}  // namespace

void OutputGuard::move_target(double db, bool with_the_edit) noexcept {
  // Already on its way there: left to arrive as it set out. A sound gone
  // back to is told its level twice, at its start and as its settled level
  // a moment later, and the second telling must not start the glide again
  // at a later level's pace.
  if (db == target_db_ && glide_left_ > 0) {
    return;
  }
  // Where the music is playing now, which is where every move starts from.
  const double playing = applied_db();
  if (with_the_edit) {
    // The sound itself changes in this moment, and its level with it:
    // nothing of the sound before is owed to the one after.
    owed_db_ = 0;
    owed_wait_ = 0;
  } else {
    // Whatever of this move is downwards is owed rather than taken, and a
    // move upwards comes off what is owed before the level rises (the
    // header). Asked for more than before, the wait starts over.
    const double owed = std::clamp(playing - db, 0.0, kOwedMostDb);
    if (owed > owed_db_) {
      owed_wait_ = static_cast<uint32_t>(std::lround(kOwedWaitSeconds * rate_));
    }
    owed_db_ = owed;
  }
  glide_from_db_ = playing - owed_db_;
  target_db_ = db;
  const double distance = std::abs(target_db_ - glide_from_db_);
  const double seconds =
      with_the_edit ? kEditGlideSeconds
                    : std::max(kLateGlideSeconds, distance / kLateGlideDbPerSecond);
  glide_frames_ =
      std::max(1u, static_cast<uint32_t>(std::lround(seconds * rate_)));
  // Nothing to glide where what is owed took the whole move: the difference
  // left is the arithmetic's, a millionth of a millionth of a decibel.
  glide_left_ = distance < 1e-9 ? 0 : glide_frames_;
}

double OutputGuard::level_db() const noexcept {
  if (glide_left_ == 0) {
    return target_db_;
  }
  const double done =
      1.0 - static_cast<double>(glide_left_) / static_cast<double>(glide_frames_);
  const double weight = 0.5 - 0.5 * std::cos(kPi * done);
  return glide_from_db_ + weight * (target_db_ - glide_from_db_);
}

double OutputGuard::applied_db() const noexcept { return level_db() + owed_db_; }

bool OutputGuard::owed_waits() const noexcept {
  return owed_wait_ > 0 ||
         (holding_ && hold_frames_ < static_cast<uint32_t>(kOwedPatienceSeconds * rate_));
}

void OutputGuard::hold(double curve_level_db, uint32_t settling_frames,
                       bool sound_changed) noexcept {
  const double level = std::min(0.0, curve_level_db);
  if (!sound_changed) {
    // The same sound under another start level (the app sizing the preamp
    // again): what `set_curve_level` has always done — unless a hold is
    // running, whose estimate reads the curve level at the next edit.
    if (holding_) {
      curve_level_db_ = level;
    } else {
      set_curve_level(level);
    }
    return;
  }
  if (armed_) {
    holding_ = false;
    curve_level_db_ = level;
    return;
  }
  if (!holding_) {
    holding_ = true;
    held_db_ = target_db_;
    held_curve_db_ = curve_level_db_;
  }
  // The level stays where it is until a look at the music says where it
  // goes (the header): the curve's worst case is taken only by a level
  // that had nothing to go on (`settle`).
  curve_level_db_ = level;
  // An edit: what is owed waits again, and for this edit's level
  // (`owed_waits`), and a drop the music itself shows meanwhile is counted
  // as this edit's (`process`).
  owed_wait_ = static_cast<uint32_t>(std::lround(kOwedWaitSeconds * rate_));
  hold_frames_ = 0;
  // The window being measured holds the old EQ's peaks, and the next few
  // milliseconds still carry them through the stages' delay and the bands'
  // crossfade: judged against the new level, they would read as room or as
  // an overload that neither EQ made.
  settling_frames_ = settling_frames;
  reassess_frames_ = 0;
  reassess_peak_ = 0;
  edit_recovery_ = false;
  measured_frames_ = 0;
  window_peak_ = 0;
  quiet_seconds_ = 0;
}

void OutputGuard::estimate(double shift_db, Arrival arrival) noexcept {
  if (!holding_ || !std::isfinite(shift_db)) {
    return;
  }
  // The ceiling does not move with it: whatever this guess gets wrong on the
  // loud side the limiter holds, until the level that settles it arrives.
  move_target(std::min(0.0, held_db_ + shift_db),
              arrival != Arrival::kAfterTheEdit);
  quiet_seconds_ = 0;
  if (arrival == Arrival::kUnheard) {
    // As `take_level` seeds a guard that is about to cross over: its line
    // is empty, so the gain it starts from is heard by nobody.
    glide_left_ = 0;
    const double gain = std::pow(10.0, target_db_ / 20.0);
    state_.limiter.gain = gain;
    state_.limiter.detector_gain = gain;
    state_.limiter.release_hold_remaining = 0;
  }
}

void OutputGuard::settle(double shift_db, uint32_t settling_frames) noexcept {
  if (!holding_) {
    return;
  }
  holding_ = false;
  if (!std::isfinite(shift_db)) {
    // Nothing to judge it on: what an edit always did without a prediction,
    // from here — down by however much the curve's worst case grew over the
    // basis's, never up, and the climb back as the music shows its need.
    // At the edit's own pace: a level with nothing to go on is known as
    // soon as it is asked for, so this is still the edit.
    move_target(std::min(target_db_,
                         std::min(0.0, held_db_ + std::min(0.0, curve_level_db_ -
                                                                    held_curve_db_))),
                true);
    reassess(settling_frames);
    return;
  }
  move_target(std::min(0.0, held_db_ + shift_db), false);
  // What the after-edit climb would have measured is known, so none of it
  // runs. The window being measured is the new EQ's already and is kept.
  reassess_frames_ = 0;
  reassess_peak_ = 0;
  edit_recovery_ = false;
  quiet_seconds_ = 0;
}

void OutputGuard::take_level(const OutputGuard& from) noexcept {
  curve_level_db_ = from.curve_level_db_;
  armed_ = from.armed_;
  quiet_seconds_ = from.quiet_seconds_;
  target_db_ = from.target_db_;
  overload_age_ = from.overload_age_;
  settling_frames_ = from.settling_frames_;
  reassess_frames_ = from.reassess_frames_;
  reassess_peak_ = from.reassess_peak_;
  edit_goal_db_ = from.edit_goal_db_;
  edit_recovery_ = from.edit_recovery_;
  holding_ = from.holding_;
  held_db_ = from.held_db_;
  held_curve_db_ = from.held_curve_db_;
  glide_from_db_ = from.glide_from_db_;
  glide_left_ = from.glide_left_;
  glide_frames_ = from.glide_frames_;
  owed_db_ = from.owed_db_;
  owed_wait_ = from.owed_wait_;
  hold_frames_ = from.hold_frames_;
  // Where its Punch is, so the two graphs cross over at one loudness; what
  // this chain asks for is told after (`Graph::tell_punch`).
  punch_goal_db_ = from.punch_goal_db_;
  punch_db_ = from.punch_db_;
  punch_gain_ = from.punch_gain_;
  punch_return_ = from.punch_return_;
  heard_ = from.heard_;
  state_.limiter.gain = from.state_.limiter.gain;
  state_.limiter.detector_gain = from.state_.limiter.detector_gain;
  state_.limiter.platform_db = from.state_.limiter.platform_db;
  state_.limiter.release_hold_remaining = from.state_.limiter.release_hold_remaining;
}

void OutputGuard::set_curve_level(double db) noexcept {
  const double level = std::min(0.0, db);
  if (!armed_ && level < curve_level_db_) {
    move_target(std::min(0.0, target_db_ + (level - curve_level_db_)), true);
  }
  curve_level_db_ = level;
}

}  // namespace fluideq_engine
