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
#include <limits>
#include <optional>

#include "output_guard.h"
#include "song_level_memory.h"

namespace fluideq_engine {

namespace {

/**
 * How long a level takes that changes with its edit (`move_target`): the
 * bands' own crossfade (`IirCascade::kFadeSeconds`), so the level and the EQ
 * it is for move together.
 */
constexpr double kEditGlideSeconds = 0.02;

/**
 * How long a level takes that arrives after its edit is already heard: a
 * look at the music, landing a few blocks to a second later (`move_target`).
 * A tenth of a second going down and a quarter going up, whatever the
 * distance.
 *
 * Down is the music being kept clean, and until it is there the limiter is
 * holding the ceiling against all of it: a tenth of a second is the
 * shortest that still joins a dial's looks, 40 to 160 ms apart and a few
 * tenths of a decibel each, into one ramp where 20 ms drew a staircase. Up
 * is only loudness given back, so it takes its time to be smooth, and no
 * longer than that: at the 12 dB a second both first went at, a flattened
 * EQ that had cost 14 dB took over a second to come back, and a band raised
 * by as much stood that long against the limiter (Ivan, 2026-12-14: "volume
 * needs to get resolved asap and no more changes after a sec", "when I flat
 * the eq the volume needs to up immediately", then "perhaps to raise it not
 * instantly"). Neither is a click (`level_glide_test.cpp`). Both numbers are
 * his ears' to change.
 */
constexpr double kLateDropSeconds = 0.1;
constexpr double kLateRiseSeconds = 0.25;

constexpr double kPi = 3.14159265358979323846;

/**
 * The windows at the start of a turn that say nothing of what its song
 * asks: three seconds. The song before is still sounding when the new one
 * is announced — the window being measured is half its own, the Library
 * crosses two songs over two seconds, and Windows' media session names a
 * song a moment before or after its first note — and what a turn is said to
 * ask is kept for every later listen of that song.
 */
constexpr uint32_t kSongStartWindows = 30;

}  // namespace

void OutputGuard::move_target(double db, bool with_the_edit) noexcept {
  // Already on its way there: left to arrive as it set out. A sound gone
  // back to is told its level twice, at its start and as its settled level
  // a moment later, and the second telling must not start the glide again
  // at a later level's pace.
  if (db == target_db_ && glide_left_ > 0) {
    return;
  }
  // From where the level is now, mid-glide included.
  glide_from_db_ = applied_db();
  target_db_ = db;
  // The level is somebody's decision now, not a step's leftover.
  step_further_ = false;
  const double seconds = with_the_edit                    ? kEditGlideSeconds
                         : target_db_ < glide_from_db_ ? kLateDropSeconds
                                                       : kLateRiseSeconds;
  glide_frames_ =
      std::max(1u, static_cast<uint32_t>(std::lround(seconds * rate_)));
  glide_left_ = glide_from_db_ == target_db_ ? 0 : glide_frames_;
}

double OutputGuard::applied_db() const noexcept {
  if (glide_left_ == 0) {
    return target_db_;
  }
  const double done =
      1.0 - static_cast<double>(glide_left_) / static_cast<double>(glide_frames_);
  const double weight = 0.5 - 0.5 * std::cos(kPi * done);
  return glide_from_db_ + weight * (target_db_ - glide_from_db_);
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
  quiet_seconds_ = 0;
  const double level = std::min(0.0, held_db_ + shift_db);
  // A look taken after the edit is heard only ever lowers the level (the
  // header): one that asks it up is a guess at room the music has not shown
  // yet, and the level that settles the edit is the one to give it.
  if (arrival == Arrival::kAfterTheEdit && level > target_db_) {
    return;
  }
  // The ceiling does not move with it: whatever this guess gets wrong on the
  // loud side the limiter holds, until the level that settles it arrives.
  move_target(level, arrival != Arrival::kAfterTheEdit);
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
  level_gain_ = from.level_gain_;
  windows_since_step_ = from.windows_since_step_;
  step_further_ = from.step_further_;
  step_need_db_ = from.step_need_db_;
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

void OutputGuard::follow_songs(SongLevelMemory* songs, uint32_t chain_tag) noexcept {
  if (songs == songs_ && chain_tag == song_chain_) {
    return;
  }
  songs_ = songs;
  song_chain_ = chain_tag;
  // Another chain: whatever turn was followed was the chain before's.
  song_followed_ = false;
  song_start_db_ = std::numeric_limits<double>::quiet_NaN();
}

double OutputGuard::sustained_need(double required) noexcept {
  recent_needs_[recent_at_ % recent_needs_.size()] = required;
  recent_at_ += 1;
  double lowest = 0.0;
  double second = 0.0;
  for (const double need : recent_needs_) {
    if (need < lowest) {
      second = lowest;
      lowest = need;
    } else if (need < second) {
      second = need;
    }
  }
  return second;
}

double OutputGuard::song_window(bool enabled, double asked) noexcept {
  const std::optional<uint32_t> turn =
      songs_ != nullptr ? songs_->turn_of(song_chain_) : std::nullopt;
  if (!turn) {
    song_followed_ = false;
    return 0.0;
  }
  if (!song_followed_ || *turn != song_turn_) {
    song_followed_ = true;
    song_turn_ = *turn;
    song_start_db_ = songs_->known(*turn);
    song_skip_ = kSongStartWindows;
  }
  if (song_skip_ > 0) {
    song_skip_ -= 1;
  } else if (std::isfinite(asked)) {
    songs_->note(song_turn_, asked);
  }
  // A song heard before goes to the level it asked then, as soon as it is
  // this guard's to set: after an edit's hold, the window after the edit's
  // own level arrives, which is ten seconds' worth of what this is all of.
  if (enabled && !holding_ && std::isfinite(song_start_db_)) {
    move_target(std::min(0.0, song_start_db_), false);
    song_start_db_ = std::numeric_limits<double>::quiet_NaN();
  }
  return songs_->cap(song_turn_);
}

void OutputGuard::set_curve_level(double db) noexcept {
  const double level = std::min(0.0, db);
  if (!armed_ && level < curve_level_db_) {
    move_target(std::min(0.0, target_db_ + (level - curve_level_db_)), true);
  }
  curve_level_db_ = level;
}

}  // namespace fluideq_engine
