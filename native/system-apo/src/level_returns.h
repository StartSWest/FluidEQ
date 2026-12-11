/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * How far Auto normalize's level moved between two sounds, kept so that
 * going back moves it the same distance the other way (Ivan, 2026-12-11:
 * "keeping level as same as possible while tuning EQ or changing preset or
 * tune").
 *
 * Every level is judged afresh on the last ten seconds of music
 * (`level_prediction.h`), and the ten seconds a sound is left on are not the
 * ten it was put on with. So a draft and what was there before it, a preset
 * and the one before, a song's own sound and the listener's, came back a
 * little off each time round: through Ivan's headset chain a Tone toggled
 * on and off again four seconds later left a hip-hop record 2 dB quieter
 * than it had been (the level went 2.2 dB down for the Bass and 0.2 back
 * up), and between two presets each pick moved the level 1 to 3 dB further
 * than it ended, corrected a second later. A sound gone back to within a
 * minute of music is no new question: the answer is the distance already
 * measured, taken at once, in the same moment as the sound.
 *
 * Kept as one offset a sound, in a frame every measured move extends, so
 * three sounds gone round in any order agree with each other. The distance
 * is between what was heard then; what the guard has done to the level
 * since (a louder passage, its slow climb) stays in the level it is applied
 * to. After `fresh` frames of music a move is measured again, because the
 * music it was measured on is no longer the music playing; and a new song
 * forgets them all (`forget`).
 *
 * Watcher thread only.
 */
#ifndef FLUIDEQ_ENGINE_LEVEL_RETURNS_H
#define FLUIDEQ_ENGINE_LEVEL_RETURNS_H

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <optional>
#include <string>
#include <vector>

namespace fluideq_engine {

/** How much music a measured move is good for. */
constexpr double kLevelReturnSeconds = 60.0;

class LevelReturns {
 public:
  explicit LevelReturns(uint64_t fresh_frames) : fresh_(fresh_frames) {}

  /**
   * `to` was settled `shift_db` from `from` — each a signature of everything
   * that shapes a sound — when the output had heard `heard` frames.
   */
  void settled(const std::string& from, const std::string& to, double shift_db,
               uint64_t heard) {
    const auto base = find(from);
    // Nothing fresh to measure from: a frame of its own, starting here.
    if (base == kept_.end() || !fresh(*base, heard)) {
      kept_.clear();
    }
    const double offset = kept_.empty() ? 0.0 : find(from)->offset;
    keep(from, offset, heard);
    if (to != from) {
      keep(to, offset + shift_db, heard);
    }
  }

  /**
   * How far `to` stands from `from`, where both were measured within the
   * last `fresh` frames before `heard`.
   */
  std::optional<double> between(const std::string& from, const std::string& to,
                                uint64_t heard) const {
    const auto one = find(from);
    const auto other = find(to);
    if (one == kept_.end() || other == kept_.end() || !fresh(*one, heard) ||
        !fresh(*other, heard)) {
      return std::nullopt;
    }
    return other->offset - one->offset;
  }

  /** Another song: nothing measured on the last one says anything of it. */
  void forget() noexcept { kept_.clear(); }

 private:
  struct Kept {
    std::string sound;
    double offset = 0.0;
    uint64_t heard = 0;
  };
  // The sounds somebody goes back and forth between are a handful.
  static constexpr size_t kMost = 16;

  std::vector<Kept>::const_iterator find(const std::string& sound) const {
    return std::find_if(kept_.begin(), kept_.end(),
                        [&sound](const Kept& one) { return one.sound == sound; });
  }
  bool fresh(const Kept& one, uint64_t heard) const noexcept {
    return heard >= one.heard && heard - one.heard <= fresh_;
  }
  void keep(const std::string& sound, double offset, uint64_t heard) {
    const auto found = find(sound);
    if (found != kept_.end()) {
      kept_.erase(found);
    }
    kept_.push_back(Kept{sound, offset, heard});
    if (kept_.size() > kMost) {
      kept_.erase(kept_.begin());
    }
  }

  uint64_t fresh_;
  // Oldest first.
  std::vector<Kept> kept_;
};

}  // namespace fluideq_engine

#endif  // FLUIDEQ_ENGINE_LEVEL_RETURNS_H
