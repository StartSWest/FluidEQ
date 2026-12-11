/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What the files of `LevelPredictor` share and nobody else needs: a replay,
 * and the few numbers a level is judged by. `level_prediction.cpp` holds the
 * ten seconds and the whole chain; `level_quick_look.cpp` an edit's first
 * look, apart because the one file had passed 500 lines.
 *
 * In a namespace with a name: a type in an anonymous one is named after the
 * source file's path by MSVC, and the engine has to build the same from any
 * folder (`repro_test.cpp`).
 */
#ifndef FLUIDEQ_ENGINE_LEVEL_PREDICTION_INTERNAL_H
#define FLUIDEQ_ENGINE_LEVEL_PREDICTION_INTERNAL_H

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <memory>
#include <string>
#include <vector>

#include "fluideq/primitives.h"
#include "fluideq_engine/config.h"
#include "fluideq_engine/graph.h"
#include "level_prediction.h"

namespace fluideq_engine {

namespace level_prediction_internal {

/**
 * Nothing under this is music to judge a level on — the output guard's own
 * floor: it leaves the level alone below -65 dBFS (`output_guard.cpp`).
 */
inline constexpr double kSilenceDb = -65.0;

/**
 * A replay starts cold, every filter with no history, so its first moments
 * say what the EQ does to music starting out of nothing. Half a second past
 * the replay's own delay, the bass shelves have settled.
 */
inline constexpr double kWarmUpSeconds = 0.5;

/** The least music, after the warm-up, worth judging a level on. */
inline constexpr double kLeastSeconds = 1.0;

/**
 * Whether the peaks the output guard measured on `chain` are the peaks its
 * replay would give: a guard to measure them, and every layer in minimum
 * phase, as the replay runs them (the header).
 */
inline bool plays_as_replayed(const Chain& chain) {
  return chain.output_guard && chain.minimum_eq_phase &&
         chain.minimum_curve_phase;
}

inline double to_db(double linear) {
  return 20.0 * std::log10(std::max(linear, 1e-12));
}

/** The output guard's ceiling, in dBTP (`output_guard.cpp`). */
inline constexpr double kCeilingDb = -1.0;

/**
 * The level the guard can hold a chain at whose loudest peak is `peak_db`:
 * as far under 0 dB as the peak is over the ceiling, and 0 dB for a peak
 * under it (the header: the level is what the peaks allow).
 */
inline double allowed_db(double peak_db) {
  return std::min(0.0, kCeilingDb - peak_db);
}

}  // namespace level_prediction_internal

struct LevelPredictor::Replay {
  std::string signature;
  std::unique_ptr<Graph> graph;
  std::vector<FeqTruePeak> detectors;
  /** The first frame of the history this replay has not been given. */
  uint64_t rendered_to = 0;
  /** The first frame whose peak counts, once the cold start has settled. */
  uint64_t valid_from = 0;
  /** The loudest true peak of each chunk, a ring indexed by chunk number. */
  std::vector<float> peaks;
  /** The chunk the newest frame fell in, and frames left before the next. */
  uint64_t chunk = 0;
  uint32_t chunk_left = 0;
};

}  // namespace fluideq_engine

#endif  // FLUIDEQ_ENGINE_LEVEL_PREDICTION_INTERNAL_H
