/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Handing one graph's running state to the next, and the small accessors.
 * Split from `graph.cpp`, which builds a graph and runs it.
 *
 * Everything here runs on the audio thread at a block boundary (`adopt_state`)
 * or reads what the constructor settled: no allocation, no free, no lock.
 */

#include "fluideq_engine/graph.h"

#include <algorithm>
#include <cmath>
#include <memory>
#include <string>
#include <vector>

#include "curve_stage.h"
#include "eq_phase.h"
#include "iir_cascade.h"
#include "input_history.h"
#include "level_mailbox.h"
#include "output_guard.h"

namespace fluideq_engine {

namespace {

constexpr double kPi = 3.14159265358979323846;

/**
 * The crossover's two times (`graph.h`). The settle is what a graph started
 * from silence needs, once its delay has filled, for the transient of the
 * music arriving to die out of its filters: a 30 Hz shelf's decays to a
 * hundredth in 35 ms. The fade is the rack's EQ fade and a half — the two
 * versions of the music it crosses between can be up to 20 ms apart, and a
 * longer cross spreads the comb that overlap makes more thinly.
 */
constexpr double kCrossingSettleSeconds = 0.04;
constexpr double kCrossingFadeSeconds = 0.03;

/** Either both absent, or both present with the same response. */
template <typename Stage>
bool same_stage(const std::unique_ptr<Stage>& current,
                const std::unique_ptr<Stage>& before) {
  return (!current && !before) ||
         (current && before && current->same_response(*before));
}

/**
 * The next stage takes up where the last one is; a stage with nothing before
 * it — FluidEQ switched on while playing — fades in from the untouched sound.
 */
template <typename Stage>
void carry_stage(std::unique_ptr<Stage>& current, std::unique_ptr<Stage>& before) {
  if (!current) {
    return;
  }
  if (before) {
    current->adopt(*before);
  } else {
    current->fade_in();
  }
}

/**
 * Whether two graphs hold the sound back by the same amount at every stage.
 * The linear-phase FIR is one stage whichever layer its delay is said under
 * (`Graph::LatencyParts`), so a layer leaving Linear while another stays
 * keeps the stage and its line.
 */
bool same_delays(const Graph::LatencyParts& one, const Graph::LatencyParts& other) {
  return feq_chain_latency_parts_equal(&one.rack, &other.rack) != 0 &&
         one.curves == other.curves &&
         one.eq_phase + one.curve_phase == other.eq_phase + other.curve_phase &&
         one.convolution == other.convolution && one.guard == other.guard;
}

}  // namespace

const std::vector<float>* Graph::curve_identity() const noexcept {
  return curves_ ? curves_->identity().get() : nullptr;
}

double Graph::current_preamp() const noexcept {
  if (preamp_fade_left_ == 0 || preamp_fade_total_ == 0) {
    return preamp_linear_;
  }
  const uint32_t done = preamp_fade_total_ - preamp_fade_left_;
  const double weight =
      0.5 - 0.5 * std::cos(kPi * static_cast<double>(done) /
                           static_cast<double>(preamp_fade_total_));
  return preamp_from_ + weight * (preamp_linear_ - preamp_from_);
}

bool Graph::start_crossing(Graph* previous) noexcept {
  if (passthrough_ || previous->passthrough_ ||
      source_buffers_.size() != channels_) {
    return false;
  }
  // A graph still filling, never yet heard, is passed over: the one it was
  // crossing from is what is playing, so that is what this crosses from.
  // A switch made while the arrows are held lands here, and so never plays
  // more than two graphs at once.
  Graph* source = previous;
  if (previous->source_ != nullptr &&
      previous->crossing_elapsed_ < previous->crossing_prime_) {
    source = previous->source_;
  }
  const bool shared = rack_ != nullptr && rack_ == source->rack_;
  // Sharing the rack, the graph before is played from after it, and a graph
  // itself mid-crossing cannot be played from there.
  if (shared && source->source_ != nullptr) {
    return false;
  }
  source_ = source;
  source_shares_rack_ = shared;
  crossing_hold_.store(source, std::memory_order_release);
  // Only this graph writes what the window reads from here on.
  source->history_ = nullptr;
  source->raw_history_ = nullptr;
  source->output_gain_ = nullptr;
  source->output_enabled_ = nullptr;
  source->output_active_ = nullptr;
  source->meter_activity_ = nullptr;
  if (!shared && source->rack_ != nullptr) {
    feq_chain_set_meters(source->rack_.get(), nullptr);
  }
  if (!shared) {
    // A graph already fading can still carry an older rack underneath it.
    for (Graph* before = source; before != nullptr; before = before->source_) {
      feq_chain_retire_leveling(before->rack_.get(), rack_.get());
    }
  }
  crossing_elapsed_ = 0;
  crossing_prime_ =
      latency_frames_ +
      static_cast<uint64_t>(std::lround(kCrossingSettleSeconds * sample_rate_));
  crossing_fade_ = std::max<uint32_t>(
      1u, static_cast<uint32_t>(std::lround(kCrossingFadeSeconds * sample_rate_)));

  // The level Auto normalize is holding comes across; its delay line starts
  // empty with the rest of this graph.
  if (output_guard_ && source->output_guard_) {
    output_guard_->take_level(*source->output_guard_);
    tell_punch();
    tell_songs();
    hand_level_over(auto_preamp_, auto_preamp_,
                    std::max(latency_frames_, source->latency_frames_) + sample_rate_ / 20,
                    true);
  }
  return true;
}

bool Graph::same_after_the_rack(const Graph& previous) const noexcept {
  return parts_.curves == previous.parts_.curves &&
         parts_.eq_phase == previous.parts_.eq_phase &&
         parts_.curve_phase == previous.parts_.curve_phase &&
         parts_.convolution == previous.parts_.convolution &&
         parts_.guard == previous.parts_.guard &&
         auto_preamp_ == previous.auto_preamp_ &&
         preamp_linear_ == previous.preamp_linear_ &&
         same_stage(plain_, previous.plain_) &&
         same_stage(linear_phase_, previous.linear_phase_) &&
         same_stage(eq_phase_, previous.eq_phase_) &&
         same_stage(curve_phase_, previous.curve_phase_) &&
         curve_identity() == previous.curve_identity() &&
         impulse_identity_ == previous.impulse_identity_ &&
         impulse_.size() == previous.impulse_.size();
}

bool Graph::cross_one_stage(Graph* previous) noexcept {
  // One crossing at a time: a graph that is itself crossing, whole or by a
  // stage, is crossed from whole.
  if (rack_ == nullptr || previous->rack_ == nullptr || rack_ == previous->rack_ ||
      previous->source_ != nullptr || previous->stage_source_ != nullptr ||
      // Channels the rack does not run on are held back by the whole of its
      // delay, which one stage's crossing inside it cannot move.
      !bypass_align_.empty() || !previous->bypass_align_.empty() ||
      !same_after_the_rack(*previous) ||
      feq_chain_transfer_crossing(rack_.get(), previous->rack_.get()) == 0) {
    return false;
  }
  stage_source_ = previous;
  stage_hold_.store(previous, std::memory_order_release);
  return true;
}

void Graph::keep_arriving(const float* const* planar, uint32_t frames) noexcept {
  // The music as it arrives, for a level judged through another rack
  // (`level_prediction.h`), and its loudest sample: what a chain adds to
  // the peaks is remembered against it (`chain_level_memory.h`).
  if (raw_history_ == nullptr) {
    return;
  }
  raw_history_->record(planar, frames);
  float loudest = 0.0f;
  for (uint32_t channel = 0; channel < channels_; ++channel) {
    const float* buffer = planar[channel];
    if (buffer == nullptr) {
      continue;
    }
    for (uint32_t at = 0; at < frames; ++at) {
      loudest = std::max(loudest, std::fabs(buffer[at]));
    }
  }
  raw_history_->record_peak(loudest);
}

void Graph::tell_punch() noexcept {
  output_guard_->set_punch(punch_db_, punch_breathe_ ? OutputGuard::Return::kBreathe
                                                     : OutputGuard::Return::kTight);
}

void Graph::tell_songs() noexcept {
  output_guard_->follow_songs(songs_.get(), song_chain_);
}

void Graph::follow_songs(std::shared_ptr<SongLevelMemory> songs, uint32_t chain_tag) noexcept {
  songs_ = std::move(songs);
  song_chain_ = chain_tag;
  if (output_guard_) tell_songs();
}

void Graph::remember_level_in(std::shared_ptr<AutoLevelMemory> memory) noexcept {
  auto_level_ = std::move(memory);
  if (output_guard_) output_guard_->remember_level_in(auto_level_.get());
}

void Graph::hand_level_over(bool sound_changed, bool eq_changed,
                            uint32_t settling, bool unheard) noexcept {
  if (level_mailbox_ != nullptr && auto_preamp_) {
    output_guard_->hold(curve_level_db_, settling, sound_changed);
    level_pending_ = output_guard_->holding();
    first_look_pending_ = level_pending_;
    // Nothing of it is heard until its stage has filled: the level waits too.
    level_waits_ = level_pending_ && !eq_changed &&
                   feq_chain_crossing_unheard_frames(rack_.get()) > 0;
    // What is remembered of this chain is where its level starts, in the
    // same moment as its sound; anything else waits where it is for a look
    // at the music (`OutputGuard::hold`).
    if (level_pending_ && level_hinted_ && !level_waits_) {
      output_guard_->estimate(level_hint_db_,
                              unheard ? OutputGuard::Arrival::kUnheard
                                      : OutputGuard::Arrival::kWithTheEdit);
    }
    return;
  }
  // Nothing on its way: down by the curve's worst case, then back up as the
  // music shows how much of it was needed.
  output_guard_->release_hold();
  output_guard_->set_curve_level(curve_level_db_);
  if (eq_changed) {
    output_guard_->reassess(settling);
  }
}

void Graph::let_level_move() noexcept {
  if (output_guard_ == nullptr || level_mailbox_ == nullptr ||
      feq_chain_crossing_unheard_frames(rack_.get()) > 0) {
    return;
  }
  level_waits_ = false;
  // The best of what is known by now, at the pace of an edit: the sound is
  // changing in this same moment. The level that settles it, if it is here
  // already, is found on its way there and left to arrive. A first look is
  // not among them: it only ever lowers, at its own pace (`estimate`).
  float shift_db = 0.0f;
  if (level_mailbox_->take(level_generation_, shift_db)) {
    output_guard_->estimate(shift_db, OutputGuard::Arrival::kWithTheEdit);
  } else if (level_hinted_) {
    output_guard_->estimate(level_hint_db_, OutputGuard::Arrival::kWithTheEdit);
  }
}

void Graph::take_arrived_level() noexcept {
  if (level_waits_) {
    let_level_move();
    if (level_waits_) {
      return;
    }
  }
  float shift_db = 0.0f;
  if (output_guard_ == nullptr || level_mailbox_ == nullptr) {
    return;
  }
  if (!level_mailbox_->take(level_generation_, shift_db)) {
    // Not settled yet: a first look, taken once, moves the held level.
    if (first_look_pending_ &&
        level_mailbox_->take_first(level_generation_, shift_db)) {
      first_look_pending_ = false;
      output_guard_->estimate(shift_db);
    }
    return;
  }
  level_pending_ = false;
  first_look_pending_ = false;
  // The EQ has been playing since the handover, so only the stages' delay
  // is left to settle if the level has to be found the old way.
  output_guard_->settle(shift_db, latency_frames_ + sample_rate_ / 20);
}

void Graph::mix_crossing(float* const* planar, uint32_t frames) noexcept {
  const uint64_t fade_from = crossing_prime_;
  const uint64_t fade_until = crossing_prime_ + crossing_fade_;
  for (uint32_t channel = 0; channel < channels_; ++channel) {
    float* own = planar[channel];
    const float* before = source_planes_[channel];
    if (own == nullptr || before == nullptr) {
      continue;
    }
    for (uint32_t at = 0; at < frames; ++at) {
      const uint64_t position = crossing_elapsed_ + at;
      double weight = 1.0;
      if (position < fade_from) {
        weight = 0.0;
      } else if (position < fade_until) {
        weight = 0.5 - 0.5 * std::cos(kPi * static_cast<double>(position - fade_from) /
                                      static_cast<double>(crossing_fade_));
      }
      own[at] = static_cast<float>(static_cast<double>(before[at]) +
                                   weight * (static_cast<double>(own[at]) -
                                             static_cast<double>(before[at])));
    }
  }
  crossing_elapsed_ += frames;
  if (crossing_elapsed_ >= fade_until) {
    // After the last block that touched it, and with release: the watcher
    // may free it the moment it reads this.
    source_ = nullptr;
    crossing_hold_.store(nullptr, std::memory_order_release);
  }
}

void Graph::adopt_state(Graph* previous) noexcept {
  // The rack kept by an edit may still be crossing one of its stages, over
  // from a rack only the graph before names: this one names it from here on.
  if (previous != nullptr && rack_ != nullptr && rack_ == previous->rack_ &&
      previous->stage_source_ != nullptr) {
    stage_source_ = previous->stage_source_;
    stage_hold_.store(stage_source_, std::memory_order_release);
  }
  if (!transfer_state_ || previous == nullptr || sample_rate_ != previous->sample_rate_ ||
      channels_ != previous->channels_ || max_frames_ != previous->max_frames_) {
    return;
  }
  // A Library cut/seek is a source boundary, unlike a Windows stream flush.
  // Old filters, room tails and held output gain must not cross into it.
  if (source_report_.library != previous->source_report_.library ||
      source_report_.engine_owner != previous->source_report_.engine_owner ||
      source_report_.source != previous->source_report_.source ||
      source_report_.epoch != previous->source_report_.epoch) return;
  const bool one_stage = cross_one_stage(previous);
  // A restoration that cannot be carried (a cleaner switched on or off, a
  // Library noise profile) crosses over while the new one fills. One that
  // can — the same cleaner on both sides, as on every other switch of a
  // mic's tab — moves across whole in the transfer below, and nothing
  // restarts: there is no second model to run beside the first.
  if (!one_stage && rack_ != previous->rack_ &&
      (source_report_.warm_handover || previous->source_report_.warm_handover) &&
      !(rack_ != nullptr && previous->rack_ != nullptr &&
        feq_chain_carries_restoration(rack_.get(), previous->rack_.get()) != 0) &&
      start_crossing(previous)) return;
  // A graph that moves the sound in time crosses over instead of taking the
  // state: see `graph.h`. So does one replacing a graph still crossing over,
  // whatever its delay: what is heard there is not that graph's alone, and
  // taking its state would jump from what is heard to what it holds. And so
  // does the rack's own power, off having no rack to hand a state to.
  //
  // Stage by stage, not by the total: a switch that takes one stage's
  // look-ahead out and puts another's in can leave the sum where it was
  // (the De-esser's 2 ms for the guard's), and the state carried below is
  // each stage's own line, the length it had in the graph before.
  if (!one_stage && (latency_frames_ != previous->latency_frames_ ||
       !same_delays(parts_, previous->parts_) || previous->source_ != nullptr ||
       (rack_ == nullptr) != (previous->rack_ == nullptr)) &&
      start_crossing(previous)) {
    return;
  }
  const bool same_bands = same_stage(plain_, previous->plain_);
  const bool same_eq_phase =
      same_stage(linear_phase_, previous->linear_phase_) &&
      same_stage(eq_phase_, previous->eq_phase_) &&
      same_stage(curve_phase_, previous->curve_phase_);
  carry_stage(plain_, previous->plain_);
  carry_stage(linear_phase_, previous->linear_phase_);
  carry_stage(eq_phase_, previous->eq_phase_);
  carry_stage(curve_phase_, previous->curve_phase_);

  // The preamp slides with the bands rather than stepping under them.
  const double preamp_before = previous->current_preamp();
  if (preamp_before != preamp_linear_) {
    preamp_from_ = preamp_before;
    preamp_fade_total_ = std::max<uint32_t>(
        1u, static_cast<uint32_t>(std::lround(IirCascade::kFadeSeconds * sample_rate_)));
    preamp_fade_left_ = preamp_fade_total_;
  }

  if (output_guard_ && previous->output_guard_) {
    // The guard comes across whole, line and all, where it holds the sound
    // back as this graph's does. Where a crossing could not start and it
    // does not, only its level comes: its line is the wrong length.
    if (output_guard_->latency() == previous->output_guard_->latency()) {
      output_guard_.swap(previous->output_guard_);
    } else {
      output_guard_->take_level(*previous->output_guard_);
    }
    // The guard that came across carries the chain before's Punch, and
    // follows the chain before's song.
    tell_punch();
    tell_songs();
    const bool eq_changed =
        auto_preamp_ &&
        (!same_bands || !same_eq_phase ||
         preamp_linear_ != previous->preamp_linear_ ||
         curve_identity() != previous->curve_identity() ||
         impulse_identity_ != previous->impulse_identity_ ||
         impulse_.size() != previous->impulse_.size());
    // Another rack changes how loud the music reaches the guard as surely as
    // another EQ does: a preset whose rack keeps the delay is handed over
    // here, and used to keep the old rack's level with nothing held for the
    // new one's (2026-12-10: 3 to 5 dB off after a preset switch).
    const bool rack_changed = auto_preamp_ && rack_ != previous->rack_;
    hand_level_over(eq_changed || rack_changed, eq_changed,
                    std::max(latency_frames_, previous->latency_frames_) + sample_rate_ / 20 +
                        feq_chain_crossing_unheard_frames(rack_.get()));
  }
  if (impulse_identity_ != nullptr && impulse_identity_ == previous->impulse_identity_ &&
      impulse_.size() == previous->impulse_.size()) {
    impulse_kernel_.swap(previous->impulse_kernel_);
    impulse_.swap(previous->impulse_);
  }
  if (curves_ && previous->curves_) curves_->adopt(*previous->curves_);
  if (!one_stage && rack_ != nullptr && previous->rack_ != nullptr &&
      rack_ != previous->rack_) {
    feq_chain_transfer_state(rack_.get(), previous->rack_.get());
  }
  // The untouched channels' alignment is audio in flight like any other
  // delay line: a fresh one at a settings change would put its own length of
  // silence into every channel the rack does not run on. Only where the shape
  // and the delay match, and element-wise, because this runs on the handover.
  if (bypass_align_.size() == previous->bypass_align_.size()) {
    for (size_t at = 0; at < bypass_align_.size(); ++at) {
      std::vector<float>& line = bypass_align_lines_[at];
      const std::vector<float>& before = previous->bypass_align_lines_[at];
      if (line.size() != before.size()) {
        continue;
      }
      for (size_t frame = 0; frame < line.size(); ++frame) {
        line[frame] = before[frame];
      }
      bypass_align_[at].cursor = previous->bypass_align_[at].cursor;
    }
  }
}

bool Graph::rack_is_shared_with(const Graph& other) const noexcept {
  return rack_ != nullptr && rack_ == other.rack_;
}

bool Graph::is_passthrough() const noexcept { return passthrough_; }

void Graph::wake_workers() noexcept {
  // An APO has no host-owned post-period hook. Its caller invokes this only
  // after rendering the output: an armed atomic exchange and SetEvent, no
  // allocation, file access, inference, lock or wait. Each graph rings only
  // its own workers, including the old rack still heard during a crossover.
  //
  // Not asked whether the restoration's voice is ready: Dialogue runs a model
  // of its own, which that says nothing about, and unrung its worker slept
  // for good while the film came 90 ms late with nothing held. A rack that
  // runs no model has nothing to ring.
  if (rack_) feq_chain_wake_workers(rack_.get());
  if (source_ != nullptr && !source_shares_rack_) source_->wake_workers();
}

uint32_t Graph::latency_frames() const noexcept { return latency_frames_; }
double Graph::auto_preamp_gain_db() const noexcept {
  return output_guard_ ? output_guard_->gain_db() : 0.0;
}

const std::vector<std::string>& Graph::warnings() const noexcept {
  return warnings_;
}

const std::vector<std::string>& Graph::problems() const noexcept {
  return problems_;
}

const std::string& Graph::room_note() const noexcept { return room_note_; }

const std::string& Graph::room_state() const noexcept { return room_state_; }

}  // namespace fluideq_engine
