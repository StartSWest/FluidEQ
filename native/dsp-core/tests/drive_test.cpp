/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The drive on its own (`drive.h`), at the rate it runs at inside the EQ's
 * round trip: none adds nothing at all, the dial's taper, a dial turned up
 * glides in and one turned to none glides out to rest, and a new set never
 * lands as a spike. `drive_chain_test` holds it inside the rack.
 */

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <vector>

#include "dsp_test_support.h"
#include "fluideq/drive.h"

namespace {

using feq_test::check;

constexpr double kRate = 192000.0;
constexpr double kPi = 3.14159265358979323846;

double tone(size_t at) {
  return 0.5 * std::sin(2.0 * kPi * 300.0 * static_cast<double>(at) / kRate);
}

/** Runs `count` samples and returns what was added, from sample `from`. */
std::vector<double> run(const FeqDriveSet& set, FeqDrivePath& path,
                        size_t from, size_t count) {
  std::vector<double> added(count);
  for (size_t at = 0; at < count; ++at) {
    added[at] = feq_drive_added(&set, &path, tone(from + at));
  }
  return added;
}

double rms(const std::vector<double>& samples, size_t from, size_t to) {
  double sum = 0.0;
  for (size_t at = from; at < to; ++at) sum += samples[at] * samples[at];
  return std::sqrt(sum / static_cast<double>(to - from));
}

void none_adds_nothing() {
  std::printf("a dial at none adds nothing at all\n");
  FeqDriveSet set{};
  feq_drive_set_band(&set, 0.0, FEQ_FILTER_PK, 300.0, 1.0, kRate);
  FeqDrivePath path{};
  const auto added = run(set, path, 0, 19200);
  check(std::all_of(added.begin(), added.end(),
                    [](double one) { return one == 0.0; }),
        "every sample exactly none");
  check(feq_drive_audible(&set, &path) == 0, "and it says so");
  // Control: the same band at a turn adds something.
  feq_drive_set_band(&set, 0.3, FEQ_FILTER_PK, 300.0, 1.0, kRate);
  const auto turned = run(set, path, 0, 19200);
  check(rms(turned, 9600, 19200) > 1e-4, "control: at a turn it adds");
}

void the_taper_is_even() {
  std::printf("the dial pushes from -40 dB to +6, every step alike\n");
  check(std::fabs(feq_drive_push_db(0.0) + 40.0) < 1e-12 &&
            std::fabs(feq_drive_push_db(1.0) - 6.0) < 1e-12,
        "-40 dB at none, +6 at the full turn");
  check(std::fabs(feq_drive_push_db(0.54) + 6.2) < 0.1,
        "about -6 at 54%, where it was voiced");
  double last = -1e9;
  bool rising = true;
  for (int step = 1; step <= 100; ++step) {
    const double push = feq_drive_push_db(step / 100.0);
    rising = rising && push > last;
    last = push;
  }
  check(rising, "every step pushes harder than the one before");
  check(feq_drive_push_db(-1.0) == feq_drive_push_db(0.0) &&
            feq_drive_push_db(2.0) == feq_drive_push_db(1.0) &&
            feq_drive_push_db(std::nan("")) == feq_drive_push_db(0.0),
        "outside its range, or not a number, it is held to its ends");
}

void a_turn_glides_in_and_out() {
  std::printf("a dial turned up glides in, turned down glides out\n");
  const size_t ms = static_cast<size_t>(kRate / 1000.0);
  FeqDriveSet off{};
  feq_drive_set_band(&off, 0.0, FEQ_FILTER_PK, 300.0, 1.0, kRate);
  FeqDriveSet on{};
  feq_drive_set_band(&on, 0.8, FEQ_FILTER_PK, 300.0, 1.0, kRate);

  // The whole of it, steady, and the same steady path's first millisecond
  // once it has nothing left to glide: the control that the window sees an
  // instant arrival.
  FeqDrivePath steady{};
  const auto settled = run(on, steady, 0, 400 * ms);
  const double whole = rms(settled, 300 * ms, 400 * ms);
  const auto again = run(on, steady, 400 * ms, ms);
  const double control = rms(again, 0, ms) / whole;

  FeqDrivePath path{};
  run(off, path, 0, 10 * ms);
  const auto arriving = run(on, path, 10 * ms, 200 * ms);
  const double first = rms(arriving, 0, ms) / whole;
  const double later = rms(arriving, 100 * ms, 200 * ms) / whole;
  std::printf("  first ms %.3f of its whole (steady %.3f), after 100 ms "
              "%.3f\n",
              first, control, later);
  check(control > 0.7, "control: a steady path's millisecond is all of it");
  check(first < 0.05, "turned up, it comes in over the glide");
  check(std::fabs(later - 1.0) < 0.1, "and is all there within 100 ms");

  const auto leaving = run(off, path, 210 * ms, 200 * ms);
  const double going = rms(leaving, 0, 2 * ms) / whole;
  const double fading = rms(leaving, 20 * ms, 30 * ms) / whole;
  std::printf("  turned to none: %.3f of its whole in the first 2 ms, %.3f "
              "20 ms on, then %.3g\n",
              going, fading, rms(leaving, 150 * ms, 200 * ms));
  check(going > 0.7, "turned to none, it does not stop on a sample");
  check(fading > 0.02 && fading < 0.4, "it eases out over the glide");
  check(rms(leaving, 150 * ms, 200 * ms) == 0.0 &&
            feq_drive_audible(&off, &path) == 0,
        "and is silent, at rest, once it has");
}

void a_new_set_is_seated() {
  std::printf("a new set takes over without a spike\n");
  const size_t ms = static_cast<size_t>(kRate / 1000.0);
  FeqDriveSet soft{};
  feq_drive_set_band(&soft, 0.2, FEQ_FILTER_PK, 300.0, 1.0, kRate);
  FeqDriveSet hard{};
  feq_drive_set_band(&hard, 0.9, FEQ_FILTER_PK, 300.0, 1.0, kRate);
  FeqDrivePath path{};
  const auto before = run(soft, path, 0, 300 * ms);
  feq_drive_seat(&hard, &path);
  const auto after = run(hard, path, 300 * ms, 300 * ms);
  double steady = 0.0;
  for (size_t at = 200 * ms; at < 300 * ms; ++at) {
    steady = std::max(steady, std::fabs(after[at]));
  }
  double at_turn = 0.0;
  for (size_t at = 0; at < 4; ++at) {
    at_turn = std::max(at_turn, std::fabs(after[at]));
  }
  std::printf("  largest at the turn %.4f, steady at the new dial %.4f "
              "(before %.4f)\n",
              at_turn, steady, std::fabs(before.back()));
  check(at_turn < steady * 1.1, "nothing at the turn louder than the new dial");
}

}  // namespace

int main() {
  none_adds_nothing();
  the_taper_is_even();
  a_turn_glides_in_and_out();
  a_new_set_is_seated();
  return feq_test::finish();
}
