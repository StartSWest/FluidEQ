/* FluidEQ — GPL-3.0-or-later */
#ifndef FLUIDEQ_HOST_CHAIN_EXCHANGE_H
#define FLUIDEQ_HOST_CHAIN_EXCHANGE_H

#include "fluideq/chain.h"
#include <atomic>
#include <cmath>
#include <cstdint>
#include <vector>

namespace feq_host {
static_assert(std::atomic<void*>::is_always_lock_free &&
              std::atomic<double>::is_always_lock_free &&
              std::atomic<uint64_t>::is_always_lock_free,
              "Host handover must be lock-free on the audio thread");

/**
 * Control builds; audio alone adopts and mutates. Retired chains are freed
 * under device_mutex, after telemetry has released its borrowed report.
 *
 * THE CROSSOVER, for an edit that moves the sound in time. A stage switched
 * off is out of the rack and holds nothing back (Ivan, 2026-12-16), so
 * switching one changes the rack's delay, and a rack that delays the sound
 * by another amount cannot take the playing one's place sample for sample:
 * its first sample out is some other moment of the music. Such a rack takes
 * nothing from the one before. That one plays on, fed the same input, while
 * the new one fills from silence, and once the new one's whole delay and
 * kSettleSeconds have passed the sound crosses to it over kFadeSeconds: two
 * versions of the music a few milliseconds apart overlap for 30 ms, where
 * they would have met in one sample. It is the engine's own crossing
 * (`Graph::start_crossing`), with its two times. An edit that keeps every
 * stage's delay carries the state across as it always did. The rack's own
 * power is crossed whatever the delay: off, there is no state to carry.
 *
 * A rack still filling when the next edit lands is passed over, never heard,
 * and the one playing is crossed from again, so a held key never plays more
 * than two racks. An edit that lands in the 30 ms of the fade waits for it.
 *
 * ONE STAGE. A single filter switched is not two racks: the new one takes all
 * of the state of the one playing, and only that stage is played by both, from
 * inside the new one, until it has crossed (`feq_chain_transfer_crossing`).
 * The rack before is then `behind` the one playing, kept with it for as long
 * as that lasts. An edit that lands meanwhile is crossed to whole; one that
 * lands in the stage's own fade waits for it.
 */
class ChainExchange {
 public:
  struct Adoption { FeqChain* chain; bool changed; bool fresh; };
  static constexpr double kSettleSeconds = 0.04;
  static constexpr double kFadeSeconds = 0.03;
  ~ChainExchange() { clear_stopped(); }
  ChainExchange() = default;
  ChainExchange(const ChainExchange&) = delete;
  ChainExchange& operator=(const ChainExchange&) = delete;

  /**
   * Control, with the device stopped: where the rack being crossed from
   * plays while the new one fills. Without it an edit that moves the delay
   * is handed over as one that does not, which is a jump.
   */
  void prepare_crossing(uint32_t channels, uint32_t max_frames,
                        uint32_t sample_rate) {
    crossing_lines_.assign(channels, std::vector<float>(max_frames, 0.0f));
    crossing_planes_.assign(channels, nullptr);
    for (uint32_t channel = 0; channel < channels; ++channel) {
      crossing_planes_[channel] = crossing_lines_[channel].data();
    }
    crossing_block_ = max_frames;
    settle_frames_ = static_cast<uint32_t>(std::lround(kSettleSeconds * sample_rate));
    fade_frames_ = static_cast<uint32_t>(std::lround(kFadeSeconds * sample_rate));
    if (fade_frames_ == 0) fade_frames_ = 1;
  }

  void publish(FeqChain* chain, bool preserve) {
    if (!preserve) ++source_generation_;
    auto* next = new Slot{chain, source_generation_};
    destroy(pending_.exchange(next, std::memory_order_acq_rel));
  }

  Adoption adopt() noexcept {
    const Adoption unchanged{active_ == nullptr ? nullptr : active_->chain,
                             false, false};
    // One retirement slot bounds retained memory without ever waiting on
    // the callback. Telemetry is rung when adoption leaves work for it.
    release_crossed();
    if (retired_.load(std::memory_order_acquire) != nullptr ||
        crossed_ != nullptr) {
      return unchanged;
    }
    // Both racks are being heard: the edit waits out the fade.
    if (crossing_ != nullptr && crossing_elapsed_ >= crossing_prime_) {
      return unchanged;
    }
    if (crossing_ == nullptr && active_ != nullptr && active_->behind != nullptr &&
        feq_chain_crossing_unheard_frames(active_->chain) == 0) {
      return unchanged;
    }
    Slot* next = pending_.exchange(nullptr, std::memory_order_acq_rel);
    if (next == nullptr) {
      return unchanged;
    }
    // Mid-crossing the rack being heard is the one crossed from; the one
    // that was filling is passed over.
    Slot* const unheard = crossing_ != nullptr ? active_ : nullptr;
    Slot* const playing = crossing_ != nullptr ? crossing_ : active_;
    crossing_ = nullptr;
    const bool same_source = playing != nullptr &&
        next->source_generation == playing->source_generation;
    active_ = next;
    published_.store(next->chain, std::memory_order_release);
    if (same_source && crossing_block_ > 0 && unheard == nullptr &&
        feq_chain_transfer_crossing(next->chain, playing->chain) != 0) {
      next->behind = playing;
      return {next->chain, true, false};
    }
    if (same_source && crossing_block_ > 0 &&
        (unheard != nullptr || playing->behind != nullptr ||
         !carries_state(next->chain, playing->chain))) {
      crossing_ = playing;
      crossing_elapsed_ = 0;
      crossing_prime_ = static_cast<uint64_t>(feq_chain_latency_frames(next->chain)) +
                        settle_frames_;
      // It renders on beside the new rack: its adaptive gains let go, and
      // only the new rack writes what the window reads from here on.
      feq_chain_retire_leveling(playing->chain, next->chain);
      feq_chain_set_meters(playing->chain, nullptr);
      retired_.store(unheard, std::memory_order_release);
      return {next->chain, true, true};
    }
    const bool transferred = same_source && unheard == nullptr &&
        feq_chain_transfer_state(next->chain, playing->chain) != 0;
    if (playing != nullptr) playing->also = unheard;
    retired_.store(playing, std::memory_order_release);
    return {next->chain, true, !transferred};
  }

  /**
   * Audio: the block through the rack that is playing, and through the one
   * being crossed from while there is one. True when a crossing ended in
   * this block, which leaves a rack for control to free.
   */
  bool process(float* const* planar, uint32_t frames) noexcept {
    FeqChain* const chain = active_ == nullptr ? nullptr : active_->chain;
    if (crossing_ == nullptr) {
      feq_chain_process(chain, planar, frames);
      return active_ != nullptr && active_->behind != nullptr &&
                     feq_chain_crossing(chain) == 0
                 ? let_go_of_behind()
                 : false;
    }
    if (frames > crossing_block_) {
      // A block there is no room to play the old rack into: over at once.
      feq_chain_process(chain, planar, frames);
      return end_crossing();
    }
    const uint32_t channels = static_cast<uint32_t>(crossing_planes_.size());
    for (uint32_t channel = 0; channel < channels; ++channel) {
      float* const line = crossing_planes_[channel];
      const float* const in = planar[channel];
      for (uint32_t at = 0; at < frames; ++at) line[at] = in[at];
    }
    feq_chain_process(crossing_->chain, crossing_planes_.data(), frames);
    feq_chain_process(chain, planar, frames);
    const uint64_t fade_from = crossing_prime_;
    const uint64_t fade_until = crossing_prime_ + fade_frames_;
    for (uint32_t channel = 0; channel < channels; ++channel) {
      float* const own = planar[channel];
      const float* const before = crossing_planes_[channel];
      for (uint32_t at = 0; at < frames; ++at) {
        const uint64_t position = crossing_elapsed_ + at;
        double weight = 1.0;
        if (position < fade_from) {
          weight = 0.0;
        } else if (position < fade_until) {
          weight = 0.5 - 0.5 * std::cos(3.14159265358979323846 *
                                        static_cast<double>(position - fade_from) /
                                        static_cast<double>(fade_frames_));
        }
        own[at] = static_cast<float>(static_cast<double>(before[at]) +
                                     weight * (static_cast<double>(own[at]) -
                                               static_cast<double>(before[at])));
      }
    }
    crossing_elapsed_ += frames;
    return crossing_elapsed_ >= fade_until ? end_crossing() : false;
  }

  /** Audio: the route stopped running the rack, so nothing is crossed to. */
  bool drop_crossing() noexcept {
    if (crossing_ != nullptr) return end_crossing();
    if (active_ == nullptr || active_->behind == nullptr) return false;
    feq_chain_end_crossing(active_->chain);
    return let_go_of_behind();
  }
  /** Audio: whether a rack is still being crossed from, whole or by a stage. */
  bool crossing() const noexcept {
    return crossing_ != nullptr ||
           (active_ != nullptr && active_->behind != nullptr);
  }

  void reclaim() { destroy(retired_.exchange(nullptr, std::memory_order_acq_rel)); }
  FeqChain* published() const noexcept {
    return published_.load(std::memory_order_acquire);
  }
  // The backend is closed/joined before these control operations.
  void replace_stopped(FeqChain* chain) {
    clear_stopped();
    active_ = new Slot{chain, source_generation_};
    published_.store(chain, std::memory_order_release);
  }
  void clear_stopped() {
    destroy(pending_.exchange(nullptr, std::memory_order_acq_rel));
    reclaim();
    destroy(crossing_);
    crossing_ = nullptr;
    destroy(crossed_);
    crossed_ = nullptr;
    destroy(active_);
    active_ = nullptr;
    published_.store(nullptr, std::memory_order_release);
  }

 private:
  /**
   * `also`: a second rack retired in the same adoption, freed with it.
   * `behind`: the rack one stage of this one is still being crossed from, and
   * freed with it if it goes first. Never more than one deep: a rack with one
   * behind is only ever crossed from whole.
   */
  struct Slot {
    FeqChain* chain;
    uint64_t source_generation;
    Slot* also = nullptr;
    Slot* behind = nullptr;
  };
  static void destroy(Slot* slot) {
    while (slot != nullptr) {
      Slot* const also = slot->also;
      destroy(slot->behind);
      feq_chain_destroy(slot->chain);
      delete slot;
      slot = also;
    }
  }
  static bool carries_state(const FeqChain* one, const FeqChain* other) noexcept {
    if (feq_chain_is_on(one) != feq_chain_is_on(other)) return false;
    FeqChainLatencyParts first{};
    FeqChainLatencyParts second{};
    feq_chain_latency_parts(one, &first);
    feq_chain_latency_parts(other, &second);
    return feq_chain_latency_parts_equal(&first, &second) != 0;
  }
  /** The rack crossed from has played its last block: it is control's to free. */
  bool end_crossing() noexcept {
    crossed_ = crossing_;
    crossing_ = nullptr;
    release_crossed();
    return true;
  }
  /** The stage has crossed: the rack it came from is control's to free. */
  bool let_go_of_behind() noexcept {
    crossed_ = active_->behind;
    active_->behind = nullptr;
    release_crossed();
    return true;
  }
  /** Into the retirement slot once control has emptied it; kept here until. */
  void release_crossed() noexcept {
    if (crossed_ != nullptr &&
        retired_.load(std::memory_order_acquire) == nullptr) {
      retired_.store(crossed_, std::memory_order_release);
      crossed_ = nullptr;
    }
  }
  Slot* active_ = nullptr;
  // Audio owner only: the rack still playing under a crossing, where the
  // crossing is, and a rack that finished one and waits for the slot.
  Slot* crossing_ = nullptr;
  Slot* crossed_ = nullptr;
  uint64_t crossing_elapsed_ = 0;
  uint64_t crossing_prime_ = 0;
  // Control, with the device stopped (`prepare_crossing`).
  std::vector<std::vector<float>> crossing_lines_;
  std::vector<float*> crossing_planes_;
  uint32_t crossing_block_ = 0;
  uint32_t settle_frames_ = 0;
  uint32_t fade_frames_ = 1;
  std::atomic<Slot*> pending_{nullptr};
  std::atomic<Slot*> retired_{nullptr};
  std::atomic<FeqChain*> published_{nullptr};
  uint64_t source_generation_ = 0; // Control owner, under device_mutex.
};

/** Coherent gains delivered without touching audio-owned ramps. Atomic
 * members keep interrupted publication race-free. Audio makes one bounded
 * attempt, otherwise keeping the previous block's gain. */
class TrackGainMailbox {
 public:
  void publish(double input, double master, bool snap) noexcept {
    sequence_.fetch_add(1);
    input_.store(input);
    master_.store(master);
    snap_.store(snap);
    sequence_.fetch_add(1);
  }
  void apply(FeqChain* chain, bool fresh) noexcept {
    fresh_ = fresh_ || fresh;
    fresh = fresh_;
    if (fresh && has_applied_) {
      // A publisher interrupted between its two gains must not leave a
      // freshly adopted chain at unity for one block. Keep the last coherent
      // pair until the new publication can be accepted whole.
      feq_chain_set_track_level_gains(chain, last_input_, last_master_, 1);
    }
    const uint64_t before = sequence_.load();
    if (before == 0 || (before & 1u) != 0 || (!fresh && before == applied_)) return;
    const double input = input_.load();
    const double master = master_.load();
    const bool snap = snap_.load();
    if (before != sequence_.load()) return;
    feq_chain_set_track_level_gains(chain, input, master, fresh || snap ? 1 : 0);
    applied_ = before;
    last_input_ = input;
    last_master_ = master;
    has_applied_ = true;
    fresh_ = false;
  }
  void reset_stopped() noexcept { applied_ = 0; fresh_ = true; }
 private:
  std::atomic<uint64_t> sequence_{0};
  std::atomic<double> input_{0};
  std::atomic<double> master_{0};
  std::atomic<bool> snap_{false};
  uint64_t applied_ = 0; // Audio owner only.
  bool fresh_ = true;
  bool has_applied_ = false;
  double last_input_ = 0;
  double last_master_ = 0;
};

} // namespace feq_host
#endif
