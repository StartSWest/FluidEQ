/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Whether what is playing on a surround output is surround.
 *
 * An output set up as 5.1 or 7.1 hands the engine all of its channels
 * whatever plays: a stereo song fills two of them and leaves the rest at
 * nothing. Nothing in Core Audio says which it is — the tap has the output's
 * format, not the app's — so it is read from the sound. Without it a song on
 * such an output would never be spread round the room, which the Room does
 * for stereo alone, and the page would say 5.1 over it.
 *
 * Surround from the first sample any speaker past the front pair is given.
 * Stereo again only once the front pair has played alone for ten seconds of
 * sound: a film leaves its other speakers at nothing for a shot, and silence
 * counts for neither. It is a length of music listened to, counted in the
 * samples themselves as the leveling counts what it learns from, so a pause
 * neither uses it up nor ends it.
 */
#ifndef FLUIDEQ_MAC_ENGINE_SURROUND_SOUND_H
#define FLUIDEQ_MAC_ENGINE_SURROUND_SOUND_H

#include <atomic>
#include <cstdint>

namespace fluideq_mac {

/** -90 dBFS, the Windows effect's line between sound and an idle stream. */
constexpr float kSilenceFloor = 3.2e-5f;

/** Safe on the I/O thread: it stops at the first sample that is sound. */
inline bool has_sound(const float* samples, uint32_t frames) noexcept {
  for (uint32_t frame = 0; frame < frames; ++frame) {
    if (samples[frame] > kSilenceFloor || samples[frame] < -kSilenceFloor) {
      return true;
    }
  }
  return false;
}

class SurroundSound {
 public:
  static constexpr uint32_t kStereoSeconds = 10;

  /**
   * Control thread, while no audio runs: a new stretch, stereo until it is
   * not. `speakers` is how many the engine has, the front pair first.
   */
  void start(uint32_t sample_rate, uint32_t speakers) noexcept {
    speakers_ = speakers;
    stereo_after_ = static_cast<uint64_t>(sample_rate) * kStereoSeconds;
    front_alone_ = 0;
    surround_.store(false, std::memory_order_relaxed);
  }

  /** I/O thread, on every block as it arrives. True when the answer changed. */
  bool hear(const float* const* planar, uint32_t frames) noexcept {
    if (speakers_ <= 2) {
      return false;
    }
    const bool was = surround_.load(std::memory_order_relaxed);
    for (uint32_t channel = 2; channel < speakers_; ++channel) {
      if (has_sound(planar[channel], frames)) {
        front_alone_ = 0;
        surround_.store(true, std::memory_order_relaxed);
        return !was;
      }
    }
    if (!was ||
        !(has_sound(planar[0], frames) || has_sound(planar[1], frames))) {
      return false;
    }
    front_alone_ += frames;
    if (front_alone_ < stereo_after_) {
      return false;
    }
    front_alone_ = 0;
    surround_.store(false, std::memory_order_relaxed);
    return true;
  }

  /** Any thread. */
  bool playing() const noexcept {
    return surround_.load(std::memory_order_relaxed);
  }

 private:
  std::atomic<bool> surround_{false};
  uint32_t speakers_ = 0;
  uint64_t stereo_after_ = 0;
  uint64_t front_alone_ = 0;
};

}  // namespace fluideq_mac

#endif  // FLUIDEQ_MAC_ENGINE_SURROUND_SOUND_H
