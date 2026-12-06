/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** The hiss stage's floor tracker and shape; `denoise_floor.h` says why. */

#include "denoise_floor.h"

#include <algorithm>
#include <cmath>
#include <limits>

#include "denoise_internal.h"

namespace {

/**
 * How long the periodogram is smoothed for before its minimum is taken.
 *
 * Long enough to collapse the scatter of a noise bin, short enough that a
 * note ending still shows up as a dip. In seconds, so it keeps its meaning
 * when the hop moves.
 */
constexpr double kSmoothingSeconds = 0.05;

/**
 * How long the published floor takes to reach a new estimate.
 *
 * The subwindows leave a staircase; gliding makes the floor continuous, and
 * every step in the floor is a step in several hundred gains at once, which is
 * a click that reads as digital. Symmetric: too high eats programme, too low
 * leaks hiss, and neither is worth a dial.
 */
constexpr double kGlideSeconds = 0.12;

/** The smoother's time constants run before its minimum is read. */
constexpr double kSettleTimeConstants = 3.0;

/** A gap's shape is a running average over this (`denoise_floor_gap.cpp`). */
constexpr double kGapAverageSeconds = 0.25;

/** What a history slot holds before a subwindow has been stored in it. */
constexpr double kUnfilled = std::numeric_limits<double>::infinity();

/** The anchor bands' spacing. */
constexpr double kAnchorBandOctaves = 0.25;
/** A band this far under the one below it is an encoder's cut-off. */
constexpr double kCutoffStepDb = 20.0;

double approach_per_frame(double frames_per_second, double seconds) {
  if (frames_per_second <= 0.0 || seconds <= 0.0) {
    return 1.0;
  }
  return 1.0 - std::exp(-1.0 / (frames_per_second * seconds));
}

double minimum_of(const double* slots, uint32_t count) {
  double lowest = slots[0];
  for (uint32_t i = 1; i < count; i += 1) {
    lowest = std::min(lowest, slots[i]);
  }
  return lowest;
}

}  // namespace

DenoiseFloorTiming denoise_floor_timing(double sample_rate, uint32_t hop) {
  DenoiseFloorTiming timing;
  if (hop == 0 || sample_rate <= 0.0) {
    return timing;
  }
  timing.frames_per_second = sample_rate / static_cast<double>(hop);
  timing.subwindow_frames = std::max(
      1u, static_cast<uint32_t>(std::lround(timing.frames_per_second *
                                            kDenoiseFloorShortSeconds /
                                            kDenoiseFloorSubwindows)));
  timing.settle_frames = static_cast<uint32_t>(std::ceil(
      kSettleTimeConstants * timing.frames_per_second * kSmoothingSeconds));
  timing.steady_frames = std::min(
      kDenoiseFloorSteadyFramesMax,
      std::max(1u, static_cast<uint32_t>(std::lround(
                       timing.frames_per_second * kDenoiseFloorSteadySeconds))));
  timing.confirmed_frames = timing.subwindow_frames * kDenoiseFloorSubwindows *
                            (kDenoiseFloorLongSlots + 1);
  timing.power_approach =
      approach_per_frame(timing.frames_per_second, kSmoothingSeconds);
  timing.floor_glide = approach_per_frame(timing.frames_per_second, kGlideSeconds);
  timing.gap_glide =
      approach_per_frame(timing.frames_per_second, kGapAverageSeconds);
  return timing;
}

void denoise_floor_prepare(DenoiseFloorTracker& tracker, uint32_t bins) {
  tracker.smoothed_power.assign(bins, 0.0);
  tracker.subwindow_minimum.assign(bins, kUnfilled);
  // Infinity, not zero: a slot never written must not take part in the
  // minimum, and zero would win it and pin the floor at silence.
  tracker.subwindow_history.assign(
      static_cast<size_t>(bins) * kDenoiseFloorSubwindows, kUnfilled);
  tracker.history_minimum.assign(bins, kUnfilled);
  tracker.long_history.assign(static_cast<size_t>(bins) * kDenoiseFloorLongSlots,
                              std::numeric_limits<float>::infinity());
  tracker.long_minimum.assign(bins, std::numeric_limits<float>::infinity());
  tracker.adaptive_db.assign(bins, kDenoiseSilenceDb);
  tracker.adaptive_power.assign(bins, 0.0);
  tracker.gap_power.assign(bins, 0.0);
  // Per band, and there are never more bands than bins.
  tracker.gap_sort.assign(bins, 0.0);
  tracker.gap_band_db.assign(bins, kDenoiseSilenceDb);
  tracker.gap_rough.assign(bins, 0.0);
  denoise_floor_reset(tracker);
}

void denoise_floor_reset(DenoiseFloorTracker& tracker) {
  std::fill(tracker.smoothed_power.begin(), tracker.smoothed_power.end(), 0.0);
  std::fill(tracker.subwindow_minimum.begin(), tracker.subwindow_minimum.end(),
            kUnfilled);
  std::fill(tracker.subwindow_history.begin(), tracker.subwindow_history.end(),
            kUnfilled);
  std::fill(tracker.history_minimum.begin(), tracker.history_minimum.end(),
            kUnfilled);
  std::fill(tracker.long_history.begin(), tracker.long_history.end(),
            std::numeric_limits<float>::infinity());
  std::fill(tracker.long_minimum.begin(), tracker.long_minimum.end(),
            std::numeric_limits<float>::infinity());
  std::fill(tracker.adaptive_db.begin(), tracker.adaptive_db.end(), kDenoiseSilenceDb);
  std::fill(tracker.adaptive_power.begin(), tracker.adaptive_power.end(), 0.0);
  std::fill(tracker.gap_power.begin(), tracker.gap_power.end(), 0.0);
  std::fill(tracker.gap_rough.begin(), tracker.gap_rough.end(), 0.0);
  tracker.gap_known = false;
  tracker.gap_age = 0;
  tracker.level_slot = 0;
  tracker.level_count = 0;
  tracker.subwindow_age = 0;
  tracker.subwindow_slot = 0;
  tracker.long_slot = 0;
  tracker.warmup = 0;
  tracker.covered = 0;
  tracker.primed = false;
  tracker.floor_ready = false;
}

double denoise_floor_bias_db(double seconds) {
  /*
   * Measured, not derived: the minimum of the stage's own 50 ms-smoothed
   * periodogram of stationary Gaussian noise, against the noise's density,
   * at 44.1 kHz with a 2048-point window at 7/8 overlap. Over 0.25 s it sits
   * 3.1 dB under, over 1.5 s 4.8, over 6 s 5.8 and over 20 s 6.6 — half a
   * decibel more for each doubling, within 0.2 dB of this line from 0.25 s
   * to 30 s. The rates share the window's duration and so the statistics;
   * `denoise_floor_test.cpp` holds the floor of white noise to its level at
   * all eight.
   *
   * The constant this replaced was 3 dB at every length, so the floor sat
   * 1.8 dB under the hiss after a second and a half, and would have sat
   * almost 4 dB under it over the long tier.
   */
  const double clamped = std::min(30.0, std::max(0.125, seconds));
  return 4.37 + 0.53 * std::log2(clamped);
}

void denoise_floor_track(DenoiseFloorTracker& tracker,
                         const double* power,
                         uint32_t bins,
                         bool usable,
                         const DenoiseFloorTiming& timing,
                         const DenoiseFloorShape& shape) {
  if (!usable) {
    return;
  }
  // Seeded with the first usable frame rather than ramped from zero, which
  // left a whole look-back resting on the ramp.
  if (!tracker.primed) {
    std::copy(power, power + bins, tracker.smoothed_power.begin());
    tracker.primed = true;
  } else {
    for (uint32_t bin = 0; bin < bins; bin += 1) {
      tracker.smoothed_power[bin] +=
          timing.power_approach * (power[bin] - tracker.smoothed_power[bin]);
    }
  }
  if (tracker.warmup < timing.settle_frames) {
    tracker.warmup += 1;
    return;
  }

  for (uint32_t bin = 0; bin < bins; bin += 1) {
    const double tracked = tracker.smoothed_power[bin];
    if (tracker.subwindow_age == 0 || tracked < tracker.subwindow_minimum[bin]) {
      tracker.subwindow_minimum[bin] = tracked;
    }
  }
  tracker.covered = std::min(timing.confirmed_frames, tracker.covered + 1);

  /*
   * The minimum over the long tier, the closed short subwindows AND the one
   * still filling: the tiers give the look-back its length, the open one is
   * what lets the floor come down the moment the noise does. Nothing is
   * published until a first subwindow has closed, so the stage starts
   * transparent rather than from a few milliseconds of whatever opens the
   * track.
   */
  if (tracker.floor_ready) {
    const double bias = std::pow(
        10.0, denoise_floor_bias_db(static_cast<double>(tracker.covered) /
                                    timing.frames_per_second) /
                  10.0);
    for (uint32_t bin = 0; bin < bins; bin += 1) {
      const double lowest =
          std::min({static_cast<double>(tracker.long_minimum[bin]),
                    tracker.history_minimum[bin], tracker.subwindow_minimum[bin]});
      const double compensated = lowest * bias;
      const double target_db = denoise_power_to_db(compensated);
      double& level_db = tracker.adaptive_db[bin];
      level_db += timing.floor_glide * (target_db - level_db);
      tracker.adaptive_power[bin] =
          level_db > kDenoiseSilenceDb ? denoise_db_to_power(level_db) : 0.0;
    }
    denoise_floor_read_gap(tracker, power, bins, timing, shape);
  }

  tracker.subwindow_age += 1;
  if (tracker.subwindow_age < timing.subwindow_frames) {
    return;
  }
  // Close the subwindow: store its minimum, retire the oldest, take the
  // minimum across what remains.
  tracker.subwindow_age = 0;
  tracker.floor_ready = true;
  for (uint32_t bin = 0; bin < bins; bin += 1) {
    double* slots = &tracker.subwindow_history[static_cast<size_t>(bin) *
                                               kDenoiseFloorSubwindows];
    slots[tracker.subwindow_slot] = tracker.subwindow_minimum[bin];
    tracker.history_minimum[bin] = minimum_of(slots, kDenoiseFloorSubwindows);
  }
  tracker.subwindow_slot = (tracker.subwindow_slot + 1) % kDenoiseFloorSubwindows;
  if (tracker.subwindow_slot != 0) {
    return;
  }
  // A whole short look-back has closed: it becomes one long slot.
  for (uint32_t bin = 0; bin < bins; bin += 1) {
    float* slots = &tracker.long_history[static_cast<size_t>(bin) *
                                         kDenoiseFloorLongSlots];
    slots[tracker.long_slot] = static_cast<float>(tracker.history_minimum[bin]);
    float lowest = slots[0];
    for (uint32_t slot = 1; slot < kDenoiseFloorLongSlots; slot += 1) {
      lowest = std::min(lowest, slots[slot]);
    }
    tracker.long_minimum[bin] = lowest;
  }
  tracker.long_slot = (tracker.long_slot + 1) % kDenoiseFloorLongSlots;
}

void denoise_floor_shape_prepare(DenoiseFloorShape& shape,
                                 double sample_rate,
                                 uint32_t window) {
  const uint32_t bins = window / 2 + 1;
  const double bin_hz = sample_rate / static_cast<double>(window);
  shape.octave.assign(bins, 0.0);
  shape.slope_power.assign(bins, 0.0);
  for (uint32_t bin = 0; bin < bins; bin += 1) {
    shape.octave[bin] =
        std::log2(std::max(1u, bin) * bin_hz);
    shape.slope_power[bin] =
        denoise_db_to_power(-kDenoiseFloorShapeSlopeDb * shape.octave[bin]);
  }
  shape.steady_first = std::min(
      bins - 1,
      static_cast<uint32_t>(std::ceil(kDenoiseFloorSteadyHz / bin_hz)));
  denoise_floor_gap_bands_prepare(shape, bins, bin_hz);
  shape.bands = 0;
  const double half = std::pow(2.0, kAnchorBandOctaves / 2.0);
  for (double hz = kDenoiseFloorAnchorLowestHz;
       hz <= kDenoiseFloorAnchorHighestHz && shape.bands < kDenoiseFloorAnchorBands;
       hz *= std::pow(2.0, kAnchorBandOctaves)) {
    const uint32_t first =
        static_cast<uint32_t>(std::ceil(hz / half / bin_hz));
    const uint32_t last = std::min(
        bins - 1, static_cast<uint32_t>(std::floor(hz * half / bin_hz)));
    if (first > last) {
      break;
    }
    shape.first[shape.bands] = first;
    shape.last[shape.bands] = last;
    shape.hz[shape.bands] = hz;
    shape.bands += 1;
  }
}

bool denoise_floor_anchor(const DenoiseFloorShape& shape,
                          const double* band_db,
                          double& anchor_db,
                          double& anchor_octave) {
  bool found = false;
  for (uint32_t band = 0; band < shape.bands; band += 1) {
    if (band > 0 && band_db[band] < band_db[band - 1] - kCutoffStepDb) {
      break;
    }
    if (band_db[band] <= kDenoiseSilenceDb) {
      break;
    }
    if (!found || band_db[band] < anchor_db) {
      anchor_db = band_db[band];
      anchor_octave = std::log2(shape.hz[band]);
      found = true;
    }
  }
  return found;
}

double denoise_floor_cap_db(const DenoiseFloorShape& shape,
                            uint32_t bin,
                            double anchor_db,
                            double anchor_octave) {
  const double below = anchor_octave - shape.octave[bin];
  return below > 0.0 ? anchor_db + kDenoiseFloorShapeSlopeDb * below
                     : std::numeric_limits<double>::infinity();
}

double denoise_floor_anchor_scale(double anchor_db, double anchor_octave) {
  return denoise_db_to_power(anchor_db +
                             kDenoiseFloorShapeSlopeDb * anchor_octave);
}

double denoise_floor_cap_power(const DenoiseFloorShape& shape,
                               uint32_t bin,
                               double anchor_scale,
                               double anchor_octave) {
  // The same line as `denoise_floor_cap_db`, its power of ten split into
  // the anchor's part and the bin's.
  return shape.octave[bin] < anchor_octave
             ? anchor_scale * shape.slope_power[bin]
             : std::numeric_limits<double>::infinity();
}

double denoise_floor_limit_power(const DenoiseFloorTracker& tracker,
                                 uint32_t bin,
                                 double cap_power) {
  return tracker.gap_known ? std::max(cap_power, tracker.gap_power[bin])
                           : cap_power;
}
