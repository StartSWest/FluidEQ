/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What the floor and click tests measure with, at any rate: a stage run over a
 * signal, band power from a short-time spectrum, and how peaked that spectrum
 * is. `denoise_test_support.h` is written for 48 kHz alone.
 */
#ifndef FLUIDEQ_DENOISE_RATE_SUPPORT_H
#define FLUIDEQ_DENOISE_RATE_SUPPORT_H

#include "fluideq/convolver.h"
#include "fluideq/denoise.h"

#include <algorithm>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <vector>

namespace feq_denoise_rate_test {

constexpr double kPi = 3.14159265358979323846;
constexpr uint32_t kBlock = 512;

/** Every shared-mode rate a device runs at. */
constexpr double kRates[] = {44100.0,  48000.0,  88200.0,  96000.0,
                             176400.0, 192000.0, 352800.0, 384000.0};

/** Uniform in [-1, 1): variance one third. Seeded, so every run is the same. */
struct Uniform {
  uint32_t state;
  explicit Uniform(uint32_t seed) : state(seed) {}
  double next() {
    state = state * 1664525u + 1013904223u;
    return (static_cast<double>(state >> 8) / 8388608.0) - 1.0;
  }
};

inline FeqDenoiseSettings hiss_only(double amount, double floor_db) {
  FeqDenoiseSettings settings{};
  feq_denoise_settings_defaults(&settings);
  settings.enabled = 1;
  settings.hum.enabled = 0;
  settings.click.enabled = 0;
  settings.voice.enabled = 0;
  settings.hiss.enabled = 1;
  settings.hiss.amount = amount;
  settings.hiss.floor_db = floor_db;
  // The Hiss preset's: the app always sends its own, never these defaults.
  settings.hiss.sensitivity_db = 0.0;
  settings.hiss.smoothing = 0.94;
  settings.profile_source = FEQ_DENOISE_PROFILE_ADAPTIVE;
  return settings;
}

inline FeqDenoiseSettings clicks_only(double max_repair_samples) {
  FeqDenoiseSettings settings = hiss_only(0.0, 0.0);
  settings.hiss.enabled = 0;
  settings.click.enabled = 1;
  settings.click.sensitivity = 0.5;
  settings.click.max_repair_samples = max_repair_samples;
  return settings;
}

struct Run {
  std::vector<float> output;
  FeqDenoiseReport report{};
  uint32_t latency = 0;
};

/** Both channels fed `input`, handed `profile` if any; the left one returned. */
inline Run run_at(double rate,
                  const FeqDenoiseSettings& settings,
                  const std::vector<float>& input,
                  const FeqNoiseProfile* profile = nullptr) {
  FeqDenoise* denoise = feq_denoise_create(rate, 2, kBlock);
  feq_denoise_configure(denoise, &settings);
  if (profile != nullptr) {
    feq_denoise_set_profile(denoise, profile);
  }
  std::vector<float> left = input;
  std::vector<float> right = input;
  // The last block partial when the length is not a multiple: 44.1 kHz
  // seconds never are, and a tail left unprocessed reads as a change.
  for (size_t at = 0; at < input.size(); at += kBlock) {
    const uint32_t frames = static_cast<uint32_t>(std::min<size_t>(kBlock, input.size() - at));
    float* channels[2] = {left.data() + at, right.data() + at};
    feq_denoise_process(denoise, channels, frames);
  }
  Run result;
  feq_denoise_report(denoise, &result.report);
  result.latency = feq_denoise_latency_frames(denoise);
  feq_denoise_destroy(denoise);
  result.output = std::move(left);
  return result;
}

/** The transform size for a rate: 85 ms, a power of two. */
inline uint32_t analysis_size(double rate) {
  uint32_t size = 256;
  while (static_cast<double>(size) < rate * 0.085) {
    size *= 2;
  }
  return size;
}

/**
 * Each frame's Hann-windowed power in [low, high), half-overlapped, from
 * `from` for `seconds`. Frame-major; `bins_out` is the bins per frame.
 */
inline std::vector<double> band_frames(const std::vector<float>& signal,
                                       double rate,
                                       double low,
                                       double high,
                                       size_t from,
                                       double seconds,
                                       uint32_t& bins_out) {
  const uint32_t size = analysis_size(rate);
  const uint32_t first = static_cast<uint32_t>(std::ceil(low * size / rate));
  const uint32_t last = std::min(size / 2, static_cast<uint32_t>(std::floor(high * size / rate)));
  bins_out = last >= first ? last - first + 1 : 0;
  const size_t end = std::min(signal.size(), from + static_cast<size_t>(seconds * rate));
  std::vector<double> powers;
  std::vector<double> real(size);
  std::vector<double> imaginary(size);
  for (size_t at = from; at + size <= end; at += size / 2) {
    for (uint32_t i = 0; i < size; i += 1) {
      const double window = 0.5 - 0.5 * std::cos(2.0 * kPi * i / size);
      real[i] = window * signal[at + i];
      imaginary[i] = 0.0;
    }
    feq_fft_in_place(real.data(), imaginary.data(), size, 0);
    for (uint32_t bin = first; bin <= last && bins_out > 0; bin += 1) {
      powers.push_back(real[bin] * real[bin] + imaginary[bin] * imaginary[bin]);
    }
  }
  return powers;
}

/** Mean power in [low, high), in dB. */
inline double band_db(const std::vector<float>& signal,
                      double rate,
                      double low,
                      double high,
                      size_t from,
                      double seconds) {
  uint32_t bins = 0;
  const std::vector<double> powers = band_frames(signal, rate, low, high, from, seconds, bins);
  double sum = 0.0;
  for (const double power : powers) {
    sum += power;
  }
  return powers.empty() ? -240.0
                        : 10.0 * std::log10(sum / static_cast<double>(powers.size()) + 1e-300);
}

/**
 * How far the 99.9th percentile of the bin powers in [low, high) stands over
 * their median, in dB. Musical noise is exactly that tail: isolated bins left
 * standing while their neighbours went down. Noise alone measures about 10 dB
 * (an exponential's 99.9th percentile over its median is ln 1000 / ln 2).
 */
inline double peakiness_db(const std::vector<float>& signal,
                           double rate,
                           double low,
                           double high,
                           size_t from,
                           double seconds) {
  uint32_t bins = 0;
  std::vector<double> powers = band_frames(signal, rate, low, high, from, seconds, bins);
  if (powers.size() < 1000) {
    return 0.0;
  }
  const size_t middle = powers.size() / 2;
  const size_t tail = powers.size() - powers.size() / 1000;
  std::nth_element(powers.begin(), powers.begin() + static_cast<std::ptrdiff_t>(middle), powers.end());
  const double median = powers[middle];
  std::nth_element(powers.begin(), powers.begin() + static_cast<std::ptrdiff_t>(tail), powers.end());
  return 10.0 * std::log10(powers[tail] / (median + 1e-300));
}

}  // namespace feq_denoise_rate_test

#endif /* FLUIDEQ_DENOISE_RATE_SUPPORT_H */
