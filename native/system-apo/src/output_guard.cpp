#include "output_guard.h"
#include <algorithm>
#include <cmath>
#include <limits>
#include "auto_level_memory.h"
#include "fluideq_engine/config.h"

namespace fluideq_engine {
namespace {
/**
 * How the level comes back up once the music leaves room: after 5 s with the
 * loudest peak at least a decibel under what the level allows, at 0.15 dB/s.
 *
 * Measured on five of Ivan's songs (rock, pop, EDM, a ballad, smooth jazz)
 * through his BlackShark curve, starting from the curve's level, against the
 * normalizer that started at 0 dB: loudness within 0.9 dB on every song, and
 * the limiter's worst second 15 dB cleaner on the rock master and 11 dB on
 * the jazz. Faster costs cleanliness — at 0.3 dB/s after 3 s the level
 * climbs into the limiter over and over, and the jazz came out 10 dB dirtier
 * than before — and slower costs the loudness this normalizer is for: the
 * old 0.1 dB/s left the jazz 2.9 dB quieter.
 *
 * Keep these two values, and keep the start at the curve's level. On
 * 2026-10-26 a start at 0 dB and a doubled climb (0.3 dB/s) were tried and
 * taken back the same day: Ivan heard the level jump up at every new song
 * ("keep as it was"). The one start that is not the curve's level is an
 * output going on where its music last settled (`auto_level_memory.h`),
 * which is no jump at all: it is the level the music was already heard at.
 */
constexpr double kRecoverAfterSeconds = 5.0;
constexpr double kRecoverDbPerSecond = 0.15;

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

/** Under this a window carries no music: the level is neither judged on it
 * nor remembered from it. */
constexpr double kSoundFloorDb = -65.0;

/**
 * How far under what the level allows a window may be and still say the
 * music leaves room. Further down it is a fade's tail, a pause's faint noise,
 * another program idling, a quiet intro: nothing about how loud the music
 * is, and it is read as nothing, as silence is. Counted as room, any of them
 * lifted the level to 0 dB at the 0.15 dB/s climb — -7.3 dB to 0 on Ivan's
 * headset after a few minutes of sound at -60 dBFS — and the next song came
 * in 4.7 dB loud for its first second and took 20 s to come back (2026-11-08,
 * "the music suddenly higher and then it normalized"). The climb and its
 * 5 s are unchanged; only what counts as room is.
 *
 * Why 40: all 166 reference clips as one playlist through his curve, against
 * the guard before: 158 within half a decibel, the rest 0.5-3.2 dB quieter
 * (jazz, techno and dubstep clips whose breakdowns or intros sit that far
 * down, and no longer lift the level just before the music comes back), and
 * a song 20 dB quieter than the one before still climbs all the way to 0 dB.
 * 20 and 30 held that quiet song where it was and moved 60 and 17 clips by
 * over a decibel; 60 let the faint sound lift the level again.
 */
constexpr double kRoomRangeDb = 40.0;

/**
 * How fast Punch's gain moves when its amount changes, or when Auto normalize
 * goes on or off under it: the whole of the app's dial in half a second, one
 * of its half-decibel steps in 28 ms. A step in gain is a step in the
 * waveform, and a drag has to be heard as one ramp. Ivan's ears settle the
 * number.
 */
constexpr double kPunchDbPerSecond = 18.0;

/**
 * `Return::kBreathe`: the release of Windows' own output limiter
 * (CAudioLimiter in audioeng.dll), measured on the real thing offline: a
 * straight line in dB with no hold, back from 3, 9 and 18 dB of reduction in
 * 158, 471 and 945 ms.
 */
constexpr double kBreatheDbPerSecond = 19.2;

constexpr double kPi = 3.14159265358979323846;
}  // namespace

OutputGuard::OutputGuard(uint32_t rate, uint32_t channels)
    : rate_(rate), latency_(feq_post_filter_normalizer_look_ahead(rate)),
      window_frames_(std::max(1u, rate / 10)),
      detectors_(channels), delay_(channels), planes_(channels),
      reductions_(latency_ + 1, 0.0f),
      processing_planes_(channels) {
  for (uint32_t channel = 0; channel < channels; ++channel) {
    delay_[channel].resize(latency_ + 1, 0.0f);
    planes_[channel] = delay_[channel].data();
  }
  feq_post_filter_normalizer_init(&state_, detectors_.data(), planes_.data(),
      reductions_.data(), channels, latency_ + 1, 4);
  feq_linked_limiter_set_look_ahead(&state_.limiter, latency_);
}
void OutputGuard::process(float* const* planar, uint32_t frames, bool enabled) noexcept {
  FeqLimiterOptions options{};
  options.ceiling = enabled ? std::pow(10.0, -1.0 / 20.0)
                           : std::numeric_limits<double>::infinity();
  options.activation_threshold = options.ceiling;
  options.release_coefficient = std::exp(-1.0 / (rate_ * (enabled ? 0.15 : 1.0)));
  options.limiting_release_coefficient = options.release_coefficient;
  // The limiter's own law unless Punch is asked for with Breathe's return.
  const bool breathe =
      enabled && punch_goal_db_ > 0.0 && punch_return_ == Return::kBreathe;
  options.release_hold_samples = enabled && !breathe ? rate_ * 0.05 : 0;
  options.release_db_per_second = breathe ? kBreatheDbPerSecond : 0.0;
  options.sample_rate = rate_;
  if (!enabled) {
    target_db_ = 0;
    quiet_seconds_ = 0;
    overload_age_ = 10;
    reassess_frames_ = 0;
    edit_recovery_ = false;
    state_.limiter.release_hold_remaining = 0;
    armed_ = true;
    // Off, nothing is held and nothing glides: the next enabled block starts
    // over from the curve's level.
    holding_ = false;
    glide_left_ = 0;
  } else if (armed_) {
    // Where this output's music last settled, or the curve's own level when
    // nothing is remembered (`auto_level_memory.h`). The limiter meets this
    // as a drop and back-fills it across its look-ahead, so the first sample
    // out is already at it.
    target_db_ = memory_ != nullptr ? memory_->start_for(curve_level_db_)
                                    : curve_level_db_;
    glide_left_ = 0;
    armed_ = false;
    // Nothing has come out of this guard yet, so Punch is simply there, as
    // the level is. One that was playing with Auto normalize off is heard,
    // and its Punch comes in at its pace below.
    if (!heard_) {
      punch_db_ = punch_goal_db_;
      punch_gain_ = std::pow(10.0, punch_db_ / 20.0);
    }
  }
  const double punch_goal = enabled ? punch_goal_db_ : 0.0;
  const double punch_step = kPunchDbPerSecond / rate_;
  last_input_peak_ = 0;
  for (uint32_t offset = 0; offset < frames;) {
    uint32_t count = std::min(frames - offset, window_frames_ - measured_frames_);
    // While an edit's level glides, the limiter is handed it a sample at a
    // time. It takes any drop in its ceiling at the slope of its deepest
    // reduction over the look-ahead, so a millisecond's step still arrived
    // as a small click of its own: -72 dBFS above 5 kHz over a 6 dB glide
    // in a millisecond's steps, and none of that one sample at a time.
    if (glide_left_ > 0 || punch_db_ != punch_goal) {
      count = 1;
    }
    if (punch_db_ != punch_goal) {
      punch_db_ = punch_db_ < punch_goal
                      ? std::min(punch_goal, punch_db_ + punch_step)
                      : std::max(punch_goal, punch_db_ - punch_step);
      punch_gain_ = std::pow(10.0, punch_db_ / 20.0);
    }
    for (uint32_t channel = 0; channel < delay_.size(); ++channel) {
      processing_planes_[channel] = planar[channel] + offset;
      // Punch is a gain in front of the limiter: the limiter then holds the
      // ceiling against the louder music, and the level under it is still
      // the one the peaks as they arrived ask for (`set_punch`).
      if (punch_gain_ != 1.0) {
        float* const samples = processing_planes_[channel];
        for (uint32_t at = 0; at < count; ++at) {
          samples[at] = static_cast<float>(samples[at] * punch_gain_);
        }
      }
    }
    options.maximum_gain = std::pow(10.0, applied_db() / 20.0);
    feq_linked_limiter_process(&state_.limiter, processing_planes_.data(), count, &options);
    glide_left_ -= std::min(glide_left_, count);
    // The peak as the music arrived, before Punch's gain: what the level is
    // judged on, and what the EQ made of the block (`last_input_peak`).
    const double arrived_peak = state_.limiter.block_peak / punch_gain_;
    window_peak_ = std::max(window_peak_, arrived_peak);
    last_input_peak_ = std::max(last_input_peak_, arrived_peak);
    offset += count;
    measured_frames_ += count;
    if (measured_frames_ == window_frames_) {
      const double peak_db = 20.0 * std::log10(std::max(1e-12, window_peak_));
      const double required = std::min(0.0, -1.0 - peak_db);
      overload_age_ = std::min(10u, overload_age_ + 1);
      if (settling_frames_ > 0) {
        settling_frames_ -= std::min(settling_frames_, window_frames_);
      } else if (enabled && reassess_frames_ > 0 && peak_db > kSoundFloorDb) {
        reassess_peak_ = std::max(reassess_peak_, window_peak_);
        edit_goal_db_ = std::min(0.0, -1.0 - 20.0 * std::log10(reassess_peak_));
        target_db_ = std::min(edit_goal_db_, target_db_ + static_cast<double>(window_frames_) / rate_);
        edit_recovery_ = target_db_ < edit_goal_db_;
        quiet_seconds_ = 0;
        reassess_frames_ -= std::min(reassess_frames_, window_frames_);
      } else if (enabled && edit_recovery_ && peak_db > kSoundFloorDb) {
        edit_goal_db_ = std::min(edit_goal_db_, required);
        target_db_ = std::min(edit_goal_db_, target_db_ + static_cast<double>(window_frames_) / rate_);
        edit_recovery_ = target_db_ < edit_goal_db_;
        quiet_seconds_ = 0;
      } else if (enabled && peak_db > kSoundFloorDb) {
        if (required < target_db_) {
          if (overload_age_ < 10) target_db_ = required;
          overload_age_ = 0;
          quiet_seconds_ = 0;
        } else if (-1.0 - peak_db > target_db_ + 1.0 &&
                   -1.0 - peak_db <= target_db_ + kRoomRangeDb) {
          const double seconds = static_cast<double>(window_frames_) / rate_;
          quiet_seconds_ += seconds;
          if (quiet_seconds_ > kRecoverAfterSeconds) {
            target_db_ = std::min(0.0, target_db_ + kRecoverDbPerSecond * seconds);
          }
        } else {
          quiet_seconds_ = 0;
        }
      } else {
        quiet_seconds_ = 0;
      }
      measured_frames_ = 0;
      window_peak_ = 0;
    }
  }
  // The level for the next lock on this output to start from: only from a
  // block with music in it, so a silent stream locked on the same output
  // cannot overwrite what the playing one settled at, and only while the
  // level is this guard's own rather than an edit's estimate waiting for its
  // prediction. A glide needs no exception: its destination is the level.
  heard_ = heard_ || frames > 0;
  if (memory_ != nullptr && enabled && !holding_ &&
      20.0 * std::log10(std::max(1e-12, last_input_peak_)) > kSoundFloorDb) {
    memory_->remember(target_db_, curve_level_db_);
  }
}

void OutputGuard::reassess(uint32_t settling_frames) noexcept {
  settling_frames_ = settling_frames;
  reassess_frames_ = rate_ * 2;
  reassess_peak_ = 0;
  edit_recovery_ = false;
  measured_frames_ = 0;
  window_peak_ = 0;
  quiet_seconds_ = 0;
}
double OutputGuard::gain_db() const noexcept {
  // With Punch the limiter is at work on every peak by design, and what it
  // takes off each one is the Punch, not the level: reported with its dips,
  // the window's Preamp dial and the graph's output curve would jump by the
  // whole amount on every kick. So with Punch it is the level the music
  // rides at; without, the limiter's own gain as it always was.
  if (punch_db_ > 0.0) {
    return applied_db() + punch_db_;
  }
  return 20.0 * std::log10(std::max(1e-12, state_.limiter.gain));
}

void OutputGuard::set_punch(double db, Return character) noexcept {
  punch_goal_db_ = std::isfinite(db) ? std::clamp(db, 0.0, kPunchMaxDb) : 0.0;
  punch_return_ = character;
}

void OutputGuard::move_target(double db, bool with_the_edit) noexcept {
  // Already on its way there: left to arrive as it set out. A sound gone
  // back to is told its level twice, at its start and as its settled level
  // a moment later, and the second telling must not start the glide again
  // at a later level's pace.
  if (db == target_db_ && glide_left_ > 0) {
    return;
  }
  glide_from_db_ = applied_db();
  target_db_ = db;
  const double seconds =
      with_the_edit
          ? kEditGlideSeconds
          : std::max(kLateGlideSeconds,
                     std::abs(target_db_ - glide_from_db_) / kLateGlideDbPerSecond);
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
}
