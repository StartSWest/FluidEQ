/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * How a level an edit is waiting for reaches the output guard (Ivan,
 * 2026-12-11: "more smooth volume changes while keeping level as same as
 * possible while tuning EQ or changing preset or tune"): one that arrives
 * after its edit is heard eases into place where it used to be a second
 * jump, the looks of a drag join into one ramp, each step's hold leaves the
 * level where the last look put it, and a level with nothing to go on is
 * still found as an edit's always was. Apart from `output_guard_test.cpp`,
 * which holds the guard's own leveling and had reached 450 lines.
 */

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <vector>

#include "../src/output_guard.h"
#include "graph_test_support.h"

using namespace fluideq_engine_test;
using fluideq_engine::OutputGuard;

namespace {

void run(OutputGuard& guard, std::vector<std::vector<float>>& audio) {
  for (uint32_t offset = 0; offset < audio[0].size(); offset += 480) {
    float* planes[] = {audio[0].data() + offset, audio[1].data() + offset};
    guard.process(planes,
                  std::min<uint32_t>(480, static_cast<uint32_t>(audio[0].size()) - offset),
                  true);
  }
}

/** The guard's gain after each 10 ms block of `seconds` of a quiet tone. */
std::vector<double> gains_over(OutputGuard& guard, double seconds, uint32_t from) {
  std::vector<double> gains;
  const auto blocks = static_cast<uint32_t>(seconds * 100.0);
  for (uint32_t block = 0; block < blocks; ++block) {
    std::vector<std::vector<float>> audio(2, tone(1000, 0.05, 480, from + block * 480));
    run(guard, audio);
    gains.push_back(guard.gain_db());
  }
  return gains;
}

// A level that arrives after its edit is already heard eases into place
// (Ivan, 2026-12-11: "more smooth volume changes"): taken in the 20 ms of an
// edit's own crossfade it was a second jump in volume, 0.3 s after a dial was
// let go and up to 5 dB a second after a preset was picked.
//
// The level here goes UP, and by more than is owed where it goes down: a
// level asked down within six decibels is not taken then at all
// (`level_owed_test.cpp`), so what still glides late is a rise, and the part
// of a drop over what may be owed.
void a_level_that_arrives_late_eases_in() {
  const auto settled_guard = [](OutputGuard& guard, double level) {
    guard.set_curve_level(level);
    std::vector<std::vector<float>> audio(2, tone(1000, 0.05, kRate, 0));
    run(guard, audio);
    guard.hold(level, kRate / 20, true);
  };
  const auto largest = [](const std::vector<double>& gains) {
    double step = 0;
    for (size_t at = 1; at < gains.size(); ++at) {
      step = std::max(step, std::abs(gains[at] - gains[at - 1]));
    }
    return step;
  };
  OutputGuard late(kRate, 2);
  settled_guard(late, -8);
  late.settle(6, kRate / 20);
  const std::vector<double> eased = gains_over(late, 1.0, kRate);
  // POSITIVE CONTROL: the same 6 dB as a level that comes with its edit goes
  // as fast as the limiter lets a gain back up.
  OutputGuard with_edit(kRate, 2);
  settled_guard(with_edit, -8);
  with_edit.estimate(6, OutputGuard::Arrival::kWithTheEdit);
  const std::vector<double> at_once = gains_over(with_edit, 1.0, kRate);
  std::printf("late level up: %.2f dB a block at most, %.2f dB at 0.1 s; with its edit %.2f dB a block, %.2f at 0.1 s\n",
              largest(eased), eased[9], largest(at_once), at_once[9]);
  // 12 dB a second on a raised cosine: 0.19 dB in its steepest 10 ms.
  CHECK(largest(eased) < 0.25);
  CHECK(eased[9] < -7.0);
  CHECK(std::abs(eased.back() + 2) < 0.1);
  CHECK(largest(at_once) > 2 * largest(eased));
  CHECK(at_once[9] > eased[9] + 1.0);
  CHECK(std::abs(at_once.back() + 2) < 0.1);
  // A drop of 14 dB: six are owed, and the eight over that ease in, where
  // the same drop with its edit is there three blocks on.
  OutputGuard down(kRate, 2);
  settled_guard(down, -1);
  down.settle(-14, kRate / 20);
  const std::vector<double> lowered = gains_over(down, 1.0, kRate);
  OutputGuard down_with_edit(kRate, 2);
  settled_guard(down_with_edit, -1);
  down_with_edit.estimate(-14, OutputGuard::Arrival::kWithTheEdit);
  const std::vector<double> dropped = gains_over(down_with_edit, 0.05, kRate);
  std::printf("late level down 14 dB: %.2f dB a block at most, %.2f dB at 1 s; with its edit %.2f at 30 ms\n",
              largest(lowered), lowered.back(), dropped[2]);
  CHECK(std::abs(dropped[2] + 15) < 0.1);
  CHECK(largest(lowered) < 0.25);
  CHECK(lowered[9] > -2.5);
  CHECK(std::abs(lowered.back() + 9) < 0.05);
  // A small one still takes a tenth of a second: the looks of a drag, a few
  // tenths of a decibel apart, join into one ramp.
  OutputGuard small(kRate, 2);
  settled_guard(small, -8);
  small.estimate(0.6);
  const std::vector<double> ramp = gains_over(small, 0.8, kRate);
  CHECK(ramp[1] < -7.8);
  // There once the limiter has let its gain back up that far.
  CHECK(std::abs(ramp.back() + 7.4) < 0.1);
}

// A sound gone back to is told its level twice: where it starts, in the same
// moment as its sound, and as its settled level a block or two later
// (`level_returns.h`). The second telling leaves the first's glide alone:
// started again at a later level's pace, the way back took half a second
// where it takes the edit's own 20 ms.
void a_level_told_twice_arrives_as_it_set_out() {
  OutputGuard guard(kRate, 2);
  guard.set_curve_level(-1);
  std::vector<std::vector<float>> audio(2, tone(1000, 0.05, kRate, 0));
  run(guard, audio);
  guard.hold(-1, kRate / 20, true);
  guard.estimate(-6, OutputGuard::Arrival::kWithTheEdit);
  const std::vector<double> first = gains_over(guard, 0.01, kRate);
  guard.settle(-6, kRate / 20);
  const std::vector<double> rest = gains_over(guard, 0.05, kRate + 480);
  std::printf("told twice: %.2f dB after the first block, %.2f dB two blocks on\n",
              first.back(), rest[1]);
  CHECK(!guard.holding());
  // Half way there after one block of the 20 ms, and there after three.
  CHECK(first.back() < -2.5 && first.back() > -6.0);
  CHECK(std::abs(rest[1] + 7) < 0.1);
  // POSITIVE CONTROL: the settled level alone, with no start told before
  // it, is a level arriving after its edit, and is not taken in those blocks.
  OutputGuard late(kRate, 2);
  late.set_curve_level(-1);
  std::vector<std::vector<float>> again(2, tone(1000, 0.05, kRate, 0));
  run(late, again);
  late.hold(-1, kRate / 20, true);
  late.settle(-6, kRate / 20);
  const std::vector<double> eased = gains_over(late, 0.06, kRate);
  CHECK(eased[2] > -2.0);
}

// The looks of a drag that turns a band DOWN: a level a few tenths of a
// decibel up, every 40 ms, under a curve whose worst case changes half a
// decibel a step (the Tone's Tilt). The level follows the looks as one ramp,
// and each step's hold leaves it where the last look put it: going by the
// curve's worst case again at every step, it dipped under the ramp at each
// one. (A drag that turns a band up asks the level down, which is owed until
// the hand is off the dial: `level_owed_test.cpp`.)
void a_drags_looks_join_into_a_ramp() {
  const auto drag = [](bool looks) {
    OutputGuard guard(kRate, 2);
    guard.set_curve_level(-8);
    std::vector<std::vector<float>> audio(2, tone(1000, 0.05, kRate, 0));
    run(guard, audio);
    std::vector<double> gains;
    for (int step = 1; step <= 20; ++step) {
      guard.hold(-8 - 0.5 * step, kRate / 20, true);
      if (looks) guard.estimate(0.3 * step);
      const std::vector<double> block =
          gains_over(guard, 0.04, kRate + static_cast<uint32_t>(step) * 1920);
      gains.insert(gains.end(), block.begin(), block.end());
    }
    // Long enough for the limiter to let its gain up to the last look.
    const std::vector<double> tail = gains_over(guard, 1.0, kRate * 2);
    gains.insert(gains.end(), tail.begin(), tail.end());
    return gains;
  };
  const std::vector<double> followed = drag(true);
  const std::vector<double> waiting = drag(false);
  double largest = 0;
  bool only_up = true;
  for (size_t at = 1; at < followed.size(); ++at) {
    largest = std::max(largest, std::abs(followed[at] - followed[at - 1]));
    only_up = only_up && followed[at] >= followed[at - 1] - 1e-6;
  }
  std::printf("a drag's looks: %.3f dB a block at most, ending at %.2f dB; with none %.2f dB\n",
              largest, followed.back(), waiting.back());
  // POSITIVE CONTROL: with no look arriving the level waits at the basis,
  // whatever the curve's worst case does: the looks are what moved it.
  CHECK(std::abs(waiting.back() + 8) < 0.05);
  CHECK(std::abs(followed.back() + 2) < 0.1);
  // 0.3 dB every 40 ms is 7.5 dB a second: 0.075 dB a block on a straight
  // line, and no block of the ramp takes twice that.
  CHECK(largest < 0.15);
  CHECK(only_up);
}

// A level with nothing to go on — silence, too little music — is found as
// an edit's always was: down by however much the curve's worst case grew,
// which a hold no longer takes on its own.
void a_level_with_nothing_to_go_on_takes_the_curves_worst_case() {
  OutputGuard guard(kRate, 2);
  guard.set_curve_level(-6);
  std::vector<std::vector<float>> audio(2, tone(1000, 0.05, kRate, 0));
  run(guard, audio);
  guard.hold(-9, kRate / 20, true);
  std::vector<std::vector<float>> waiting(2, tone(1000, 0.05, kRate / 10, kRate));
  run(guard, waiting);
  CHECK(std::abs(guard.gain_db() + 6) < 0.05);
  guard.settle(std::nan(""), kRate / 20);
  std::vector<std::vector<float>> found(2, tone(1000, 0.05, kRate / 20, kRate));
  run(guard, found);
  CHECK(!guard.holding());
  CHECK(std::abs(guard.gain_db() + 9) < 0.05);
  // POSITIVE CONTROL: a level that says "as it was" leaves it where it was.
  OutputGuard same(kRate, 2);
  same.set_curve_level(-6);
  std::vector<std::vector<float>> again(2, tone(1000, 0.05, kRate, 0));
  run(same, again);
  same.hold(-9, kRate / 20, true);
  same.settle(0.0, kRate / 20);
  std::vector<std::vector<float>> kept(2, tone(1000, 0.05, kRate / 20, kRate));
  run(same, kept);
  CHECK(std::abs(same.gain_db() + 6) < 0.05);
  // A quieter curve never lifts it.
  OutputGuard quieter(kRate, 2);
  quieter.set_curve_level(-6);
  std::vector<std::vector<float>> more(2, tone(1000, 0.05, kRate, 0));
  run(quieter, more);
  quieter.hold(-2, kRate / 20, true);
  quieter.settle(std::nan(""), kRate / 20);
  std::vector<std::vector<float>> still(2, tone(1000, 0.05, kRate / 20, kRate));
  run(quieter, still);
  CHECK(std::abs(quieter.gain_db() + 6) < 0.05);
}

}  // namespace

int main() {
  std::printf("fluideq engine level glide\n");
  a_level_that_arrives_late_eases_in();
  a_level_told_twice_arrives_as_it_set_out();
  a_drags_looks_join_into_a_ramp();
  a_level_with_nothing_to_go_on_takes_the_curves_worst_case();
  return report();
}
