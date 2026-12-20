/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What each chain an output has played does to the loudest peaks of the
 * music, kept so that a chain already heard starts at its level the moment
 * it is picked again (Ivan, 2026-12-10: "restore the previous volume if the
 * user loads the same preset again from None to last used").
 *
 * Kept as a DIFFERENCE, never as a level: how many decibels louder the
 * loudest peak leaves the whole chain — rack and EQ — than it arrived. A
 * remembered level would be the level of another moment of the song; the
 * difference is applied to the music playing now. Measured on one song it
 * moved by about 0.7 dB either way from start to end, and by 1.5 dB across
 * eight songs, so it is a place to start and no more: the level judged on
 * the music just heard (`level_prediction.h`) still follows and settles it.
 *
 * Watcher threads only — every lock of the output has one, hence the mutex —
 * and never the audio thread. Kept beside the output's leveling memory for
 * as long as audiodg.exe lives (`leveling_board.h`).
 */
#ifndef FLUIDEQ_ENGINE_CHAIN_LEVEL_MEMORY_H
#define FLUIDEQ_ENGINE_CHAIN_LEVEL_MEMORY_H

#include <algorithm>
#include <cstddef>
#include <mutex>
#include <optional>
#include <string>
#include <utility>
#include <vector>

namespace fluideq_engine {

class ChainLevelMemory {
 public:
  /**
   * `chain` (a signature of everything that shapes its sound) leaves the
   * music's loudest peak `gain_db` louder than it arrived.
   */
  void remember(const std::string& chain, double gain_db) {
    const std::lock_guard<std::mutex> guard(mutex_);
    const auto found = find(chain);
    if (found != kept_.end()) {
      kept_.erase(found);
    }
    kept_.emplace_back(chain, gain_db);
    // The chains somebody goes back and forth between are a handful; a drag
    // across a dial is a new chain at every step and must not grow this.
    if (kept_.size() > kMost) {
      kept_.erase(kept_.begin());
    }
  }

  /** What was last remembered of `chain`, if anything. */
  std::optional<double> recall(const std::string& chain) const {
    const std::lock_guard<std::mutex> guard(mutex_);
    const auto found = find(chain);
    if (found == kept_.end()) {
      return std::nullopt;
    }
    return found->second;
  }

 private:
  static constexpr size_t kMost = 32;
  using Kept = std::vector<std::pair<std::string, double>>;

  Kept::const_iterator find(const std::string& chain) const {
    return std::find_if(kept_.begin(), kept_.end(),
                        [&chain](const std::pair<std::string, double>& one) {
                          return one.first == chain;
                        });
  }

  mutable std::mutex mutex_;
  // Oldest first.
  Kept kept_;
};

}  // namespace fluideq_engine

#endif  // FLUIDEQ_ENGINE_CHAIN_LEVEL_MEMORY_H
