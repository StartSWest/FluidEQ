/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What the checks of Auto normalize's level for an edit share: music with a
 * level worth judging, the two histories filled as the engine fills them,
 * chains with Auto normalize on, and a direct measurement of what a chain
 * makes of that music for a prediction to agree with. Shared by
 * `level_prediction_test.cpp` (a new EQ) and `level_whole_chain_test.cpp`
 * (a new rack), separate binaries because one file had passed 500 lines.
 */
#ifndef FLUIDEQ_ENGINE_TESTS_LEVEL_TEST_SUPPORT_H
#define FLUIDEQ_ENGINE_TESTS_LEVEL_TEST_SUPPORT_H

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <functional>
#include <string>
#include <vector>

#include "../src/input_history.h"
#include "../src/level_prediction.h"
#include "dsp_chain_fixture.h"
#include "fluideq/primitives.h"
#include "graph_test_support.h"

namespace fluideq_engine_test {

inline const std::function<bool()> kNeverStop = [] { return false; };

/**
 * A master whose loudest peaks stand over the output guard's ceiling (about
 * +2.4 dBFS against -1): the music a level has work to do on. A level is
 * what the peaks allow (`level_prediction.h`), so on music under the ceiling
 * no EQ and no rack moves it — `kUnderTheCeiling` is that music.
 */
inline constexpr double kHotMaster = 2.2;
inline constexpr double kUnderTheCeiling = 0.5;

/**
 * Something with a level worth judging: a kick every half second, a pad and
 * a hat, repeating exactly, so the loudest peak of any stretch longer than a
 * second is the same peak whichever stretch is taken.
 */
inline std::vector<float> music(uint32_t frames, double scale = kHotMaster) {
  std::vector<float> out(frames);
  uint32_t noise = 12345u;
  for (uint32_t at = 0; at < frames; ++at) {
    const double t = static_cast<double>(at) / kRate;
    const double beat = std::fmod(t, 0.5);
    const double kick = 0.3 * std::exp(-beat * 18.0) *
                        std::sin(2.0 * kPi * 58.0 * beat);
    const double pad = 0.15 * (std::sin(2.0 * kPi * 440.0 * t) +
                               0.6 * std::sin(2.0 * kPi * 660.0 * t));
    noise = noise * 1664525u + 1013904223u;
    const double hat_env = std::exp(-std::fmod(t, 0.25) * 60.0);
    const double hat = 0.06 * hat_env *
                       (static_cast<double>(noise >> 8) / 8388608.0 - 1.0);
    out[at] = static_cast<float>(scale * (kick + pad + hat));
  }
  return out;
}

/** `samples` into `history` in blocks of 480, the same on both channels. */
inline void record(fluideq_engine::InputHistory& history,
                   const std::vector<float>& samples, uint32_t block = 480) {
  for (uint32_t at = 0; at < samples.size(); at += block) {
    const float* planes[2] = {samples.data() + at, samples.data() + at};
    history.record(planes,
                   std::min<uint32_t>(block, static_cast<uint32_t>(samples.size()) - at));
  }
}

/** The lines every chain here ends with: Auto normalize on, from `preamp`. */
inline std::string auto_config(const std::string& filters, double preamp) {
  return filters + "Preamp: " + std::to_string(preamp) +
         " dB\n# FluidEQAutoPreamp: ON\n# FluidEQCurveStage: ON\n";
}

inline fluideq_engine::Chain auto_chain(const std::string& filters, double preamp) {
  return chain_from(auto_config(filters, preamp));
}

inline const char* const kBass6 = "Filter: ON LSC Fc 100 Hz Gain 6 dB Q 0.71\n";

/**
 * The loudest true peak `replay` — a chain as a replay runs it — makes of
 * `samples` past the replay's own warm-up, in dBFS: what a prediction should
 * agree with.
 */
inline double replayed_peak_db(const fluideq_engine::Chain& replay,
                               const std::vector<float>& samples) {
  fluideq_engine::Graph graph(replay, kRate, 2, 4096);
  std::vector<float> left = samples;
  std::vector<float> right = samples;
  for (uint32_t at = 0; at < left.size(); at += 4096) {
    float* planes[2] = {left.data() + at, right.data() + at};
    graph.process(planes, std::min<uint32_t>(4096, static_cast<uint32_t>(left.size()) - at));
  }
  const uint32_t skip = kRate / 2 + graph.latency_frames() + FEQ_TRUE_PEAK_LATENCY;
  FeqTruePeak detector{};
  feq_true_peak_init(&detector, 4);
  const double peak = feq_true_peak_block(
      &detector, left.data() + skip, static_cast<uint32_t>(left.size()) - skip);
  return 20.0 * std::log10(std::max(peak, 1e-12));
}

/** Through the EQ alone, as an edit's level is judged. */
inline double measured_peak_db(const fluideq_engine::Chain& chain,
                               const std::vector<float>& samples) {
  return replayed_peak_db(fluideq_engine::replay_chain_of(chain), samples);
}

/** The level the guard can hold a chain at whose loudest peak is `peak_db`. */
inline double allowed_db(double peak_db) { return std::min(0.0, -1.0 - peak_db); }

/**
 * A rack that does one thing to the level: its Maximizer's drive, kept under
 * the ceiling so nothing is limited. Off is None, as the app writes it.
 */
inline std::vector<double> rack(bool on, double drive_db) {
  std::vector<double> values = reference_values();
  values[kRackEnabled] = on ? 1 : 0;
  values[kExciterEnabled] = 0;
  values[kMaximizerEnabled] = 1;
  values[kMaximizerDriveDb] = drive_db;
  values[values.size() - kNormalizerModeFromEnd] = 0;
  return values;
}

/** A boost after the rack that puts this music's peaks well over the ceiling. */
inline const char* const kLoudEq = "Filter: ON PK Fc 440 Hz Gain 8 dB Q 1\n";

inline fluideq_engine::Chain chain_of(const std::vector<double>& values) {
  return chain_with(values, auto_config(kLoudEq, -8.2));
}

inline const fluideq_engine::LevelPredictor::Surroundings kPlain{};

/** `graph` playing `samples`, both histories filled as the engine fills them. */
inline void play(fluideq_engine::Graph& graph, fluideq_engine::InputHistory& history,
                 fluideq_engine::InputHistory& raw,
          const std::vector<float>& samples) {
  graph.set_history(&history);
  graph.set_raw_history(&raw);
  std::vector<std::vector<float>> played(2, samples);
  run_blocks(graph, played, 480);
}

}  // namespace fluideq_engine_test

#endif  // FLUIDEQ_ENGINE_TESTS_LEVEL_TEST_SUPPORT_H
