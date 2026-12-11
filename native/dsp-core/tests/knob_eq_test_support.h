/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What the knob EQ's two tests share: a stage played in device-sized blocks,
 * a tone, how much of a frequency is in a sound, and the settings they start
 * from. In a header because each test is a program of its own.
 */

#ifndef FLUIDEQ_KNOB_EQ_TEST_SUPPORT_H
#define FLUIDEQ_KNOB_EQ_TEST_SUPPORT_H

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <vector>

#include "fluideq/knob_eq.h"

namespace feq_knob_eq_test {

constexpr double kPi = 3.14159265358979323846;
constexpr uint32_t kBlock = 480;

using Channels = std::vector<std::vector<float>>;

/** `input` through `stage`, in device-sized blocks, from frame `from`. */
inline void play(FeqKnobEq* stage, Channels& sound, size_t from,
                 size_t to) {
  for (size_t at = from; at < to; at += kBlock) {
    const auto frames = static_cast<uint32_t>(std::min<size_t>(kBlock, to - at));
    std::vector<float*> pointers;
    for (auto& channel : sound) {
      pointers.push_back(channel.data() + at);
    }
    feq_knob_eq_process(stage, pointers.data(), frames);
  }
}

inline Channels render(double rate, const FeqKnobEqSettings& settings,
                       const Channels& input, int lfe = -1) {
  FeqKnobEq* stage =
      feq_knob_eq_create(rate, static_cast<uint32_t>(input.size()));
  feq_knob_eq_configure(stage, &settings);
  feq_knob_eq_set_lfe(stage, lfe);
  Channels out = input;
  play(stage, out, 0, out[0].size());
  feq_knob_eq_destroy(stage);
  return out;
}

inline std::vector<float> tone(double rate, double hz, double dbfs,
                               double seconds) {
  const double amplitude = std::pow(10.0, dbfs / 20.0);
  std::vector<float> samples(static_cast<size_t>(rate * seconds));
  for (size_t i = 0; i < samples.size(); ++i) {
    samples[i] = static_cast<float>(
        amplitude * std::sin(2.0 * kPi * hz * static_cast<double>(i) / rate));
  }
  return samples;
}

/**
 * How much of `hz` is in the last half of `samples`, dBFS of a full-scale
 * sine. Under a Hann window, so a tone three orders of magnitude louder an
 * octave away does not leak into the reading.
 */
inline double part_db(const std::vector<float>& samples, double rate,
                      double hz) {
  const size_t from = samples.size() / 2;
  const size_t count = samples.size() - from;
  double real = 0.0;
  double imaginary = 0.0;
  double weight = 0.0;
  for (size_t i = 0; i < count; ++i) {
    const double window =
        0.5 - 0.5 * std::cos(2.0 * kPi * static_cast<double>(i) /
                             static_cast<double>(count - 1));
    const double phase =
        2.0 * kPi * hz * static_cast<double>(from + i) / rate;
    const double sample = samples[from + i];
    real += window * sample * std::cos(phase);
    imaginary += window * sample * std::sin(phase);
    weight += window;
  }
  const double size = 2.0 * std::hypot(real, imaginary) / weight;
  return 20.0 * std::log10(std::max(size, 1e-12));
}

inline double rms_db(const std::vector<float>& samples) {
  double sum = 0.0;
  const size_t from = samples.size() / 2;
  for (size_t i = from; i < samples.size(); ++i) {
    sum += static_cast<double>(samples[i]) * samples[i];
  }
  return 10.0 *
         std::log10(std::max(sum / static_cast<double>(samples.size() - from),
                             1e-20));
}

inline double max_difference(const std::vector<float>& a,
                             const std::vector<float>& b) {
  double worst = 0.0;
  for (size_t i = 0; i < a.size(); ++i) {
    worst = std::max(worst, std::fabs(static_cast<double>(a[i]) - b[i]));
  }
  return worst;
}

/** The largest step between two samples in a stretch. */
inline double max_step(const std::vector<float>& samples, size_t from,
                       size_t to) {
  double worst = 0.0;
  for (size_t i = std::max<size_t>(from, 1); i < to; ++i) {
    worst = std::max(
        worst, std::fabs(static_cast<double>(samples[i]) - samples[i - 1]));
  }
  return worst;
}

/** On, every range flat, no texture. */
inline FeqKnobEqSettings neutral() {
  FeqKnobEqSettings s{};
  feq_knob_eq_settings_defaults(&s);
  s.enabled = 1;
  return s;
}

inline FeqKnobEqSettings with_band(int range, double gain_db, double hz,
                                   double focus) {
  FeqKnobEqSettings s = neutral();
  s.bands[range] = {gain_db, hz, focus};
  return s;
}

inline FeqKnobEqSettings with_texture(int voice, double amount) {
  FeqKnobEqSettings s = neutral();
  s.voice = voice;
  s.texture = amount;
  return s;
}

/** A voice's own test tone: inside the band it bends. */
inline double tone_of(int voice) {
  if (voice == FEQ_KNOB_EQ_IRON) {
    return 80.0;
  }
  return voice == FEQ_KNOB_EQ_SILK ? 4000.0 : 1000.0;
}

}  // namespace feq_knob_eq_test

#endif  // FLUIDEQ_KNOB_EQ_TEST_SUPPORT_H
