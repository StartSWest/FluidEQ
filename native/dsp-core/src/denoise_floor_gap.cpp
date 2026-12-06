/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** The hiss floor's gap reader; `kDenoiseFloorSteadySeconds` says why. */

#include <algorithm>
#include <cmath>

#include "denoise_internal.h"

namespace {

/**
 * A gap's tests (`kDenoiseFloorSteadySeconds`): within 3 dB of the floor,
 * and within a decibel of itself over the steady stretch. The lab's leads of
 * noise alone, white and brown, sat 0.3 to 1.2 dB from their floors. The
 * shape read from a gap is a running average with a quarter-second time
 * constant, so one frame's scatter does not become the limit.
 */
constexpr double kGapLevelDb = 3.0;
constexpr double kGapSteadyDb = 1.0;

/**
 * How much each gap band flickers from frame to frame: the mean over its bins
 * of how far this frame's raw power stands from the smoothed one, averaged
 * like the gap (`kDenoiseFloorGapRoughness`). Every frame, so a gap finds it
 * ready.
 */
void read_roughness(DenoiseFloorTracker& tracker,
                    const double* power,
                    const DenoiseFloorTiming& timing,
                    const DenoiseFloorShape& shape) {
  for (uint32_t band = 0; band < shape.gap_bands; band += 1) {
    const uint32_t first = shape.gap_first[band];
    const uint32_t end = shape.gap_first[band + 1];
    double sum = 0.0;
    for (uint32_t bin = first; bin < end; bin += 1) {
      const double smoothed = tracker.smoothed_power[bin];
      sum += smoothed > kDenoisePowerEpsilon ? std::fabs(power[bin] / smoothed - 1.0) : 0.0;
    }
    const double roughness = sum / static_cast<double>(end - first);
    tracker.gap_rough[band] += timing.gap_glide * (roughness - tracker.gap_rough[band]);
  }
}

bool reads_as_noise(const DenoiseFloorTracker& tracker, uint32_t band) {
  return tracker.gap_rough[band] >= kDenoiseFloorGapRoughness;
}

/**
 * Each gap band's level: the percentile of its bins' smoothed powers, dB.
 * A band that does not flicker like noise takes the level drawn between the
 * nearest bands that do, and flat beyond the outermost. False when no band
 * reads as noise: nothing to lift the limit to.
 */
bool read_gap_bands(DenoiseFloorTracker& tracker, const DenoiseFloorShape& shape) {
  for (uint32_t band = 0; band < shape.gap_bands; band += 1) {
    const uint32_t first = shape.gap_first[band];
    const uint32_t count = shape.gap_first[band + 1] - first;
    std::copy(tracker.smoothed_power.begin() + first,
              tracker.smoothed_power.begin() + first + count, tracker.gap_sort.begin());
    const auto at = tracker.gap_sort.begin() +
                    static_cast<std::ptrdiff_t>(kDenoiseFloorGapPercentile * (count - 1));
    std::nth_element(tracker.gap_sort.begin(), at,
                     tracker.gap_sort.begin() + count);
    tracker.gap_band_db[band] = denoise_power_to_db(*at) + kDenoiseFloorGapPercentileDb;
  }
  uint32_t previous = shape.gap_bands;
  for (uint32_t band = 0; band < shape.gap_bands; band += 1) {
    if (!reads_as_noise(tracker, band)) {
      continue;
    }
    const uint32_t from = previous == shape.gap_bands ? 0 : previous + 1;
    for (uint32_t held = from; held < band; held += 1) {
      const double t =
          previous == shape.gap_bands
              ? 1.0
              : (shape.gap_centre[held] - shape.gap_centre[previous]) /
                    (shape.gap_centre[band] - shape.gap_centre[previous]);
      const double below =
          previous == shape.gap_bands ? tracker.gap_band_db[band] : tracker.gap_band_db[previous];
      tracker.gap_band_db[held] = below + t * (tracker.gap_band_db[band] - below);
    }
    previous = band;
  }
  if (previous == shape.gap_bands) {
    return false;
  }
  for (uint32_t held = previous + 1; held < shape.gap_bands; held += 1) {
    tracker.gap_band_db[held] = tracker.gap_band_db[previous];
  }
  return true;
}

/**
 * The gap's level at `bin`, drawn in dB between the band centres and flat
 * beyond the first and last. `band` walks up with `bin`.
 */
double gap_level_db(const DenoiseFloorTracker& tracker,
                    const DenoiseFloorShape& shape,
                    uint32_t bin,
                    uint32_t& band) {
  const double at = shape.octave[bin];
  while (band + 1 < shape.gap_bands && shape.gap_centre[band + 1] <= at) {
    band += 1;
  }
  if (at <= shape.gap_centre[0] || band + 1 >= shape.gap_bands) {
    return tracker.gap_band_db[band];
  }
  const double t = (at - shape.gap_centre[band]) /
                   (shape.gap_centre[band + 1] - shape.gap_centre[band]);
  return tracker.gap_band_db[band] +
         t * (tracker.gap_band_db[band + 1] - tracker.gap_band_db[band]);
}

}  // namespace

/**
 * Whether this frame is part of a gap (`kDenoiseFloorSteadySeconds`), and if
 * so, the noise's level read in bands (`kDenoiseFloorGapBandOctaves`) and
 * averaged into `gap_power`.
 *
 * Compared with the published floor rather than the minimum: that is the
 * noise's mean once the bias is taken out, which is where a frame of noise
 * alone lands.
 */
void denoise_floor_read_gap(DenoiseFloorTracker& tracker,
                            const double* power,
                            uint32_t bins,
                            const DenoiseFloorTiming& timing,
                            const DenoiseFloorShape& shape) {
  read_roughness(tracker, power, timing, shape);
  double level = 0.0;
  double floor = 0.0;
  for (uint32_t bin = shape.steady_first; bin < bins; bin += 1) {
    level += tracker.smoothed_power[bin];
    floor += tracker.adaptive_power[bin];
  }
  const double level_db = denoise_power_to_db(level);
  tracker.level_db[tracker.level_slot] = level_db;
  tracker.level_slot = (tracker.level_slot + 1) % timing.steady_frames;
  tracker.level_count = std::min(timing.steady_frames, tracker.level_count + 1);
  tracker.gap_age = std::min(timing.confirmed_frames, tracker.gap_age + 1);
  if (tracker.gap_age >= timing.confirmed_frames) {
    tracker.gap_known = false;
  }
  if (tracker.level_count < timing.steady_frames ||
      std::fabs(level_db - denoise_power_to_db(floor)) > kGapLevelDb) {
    return;
  }
  const auto first = tracker.level_db.begin();
  const auto [lowest, highest] =
      std::minmax_element(first, first + timing.steady_frames);
  if (*highest - *lowest > kGapSteadyDb || shape.gap_bands == 0 ||
      !read_gap_bands(tracker, shape)) {
    return;
  }
  uint32_t band = 0;
  for (uint32_t bin = 0; bin < bins; bin += 1) {
    const double level_at = std::pow(10.0, gap_level_db(tracker, shape, bin, band) / 10.0);
    tracker.gap_power[bin] =
        tracker.gap_known
            ? tracker.gap_power[bin] +
                  timing.gap_glide * (level_at - tracker.gap_power[bin])
            : level_at;
  }
  tracker.gap_known = true;
  tracker.gap_age = 0;
}

/**
 * The gap bands, from the first bin above DC up to the highest anchor band.
 * A last band shorter than half the minimum joins the one below it.
 */
void denoise_floor_gap_bands_prepare(DenoiseFloorShape& shape,
                                     uint32_t bins,
                                     double bin_hz) {
  const uint32_t top = std::min(
      bins, static_cast<uint32_t>(std::ceil(kDenoiseFloorAnchorHighestHz / bin_hz)) + 1);
  const double widen = std::pow(2.0, kDenoiseFloorGapBandOctaves) - 1.0;
  shape.gap_first.clear();
  shape.gap_centre.clear();
  for (uint32_t first = 1; first < top;) {
    const uint32_t width = std::max(
        kDenoiseFloorGapBandBins,
        static_cast<uint32_t>(std::ceil(static_cast<double>(first) * widen)));
    const uint32_t end = std::min(top, first + width);
    if (end - first < kDenoiseFloorGapBandBins / 2 && !shape.gap_first.empty()) {
      break;
    }
    shape.gap_first.push_back(first);
    first = end;
  }
  shape.gap_bands = static_cast<uint32_t>(shape.gap_first.size());
  shape.gap_first.push_back(top);
  for (uint32_t band = 0; band < shape.gap_bands; band += 1) {
    const double middle =
        0.5 * static_cast<double>(shape.gap_first[band] + shape.gap_first[band + 1] - 1);
    shape.gap_centre.push_back(std::log2(middle * bin_hz));
  }
}
