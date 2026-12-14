/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A level asked DOWN after its edit is already heard is owed, not taken
 * (`OutputGuard::move_target`). Ivan, 2026-12-14, of a band raised: "it
 * immediately lowers the volume, not let me hear the results; if it distorts
 * let's hear it and then we fix it"; and of a preset with many filters: "the
 * volume suddenly lowering and rising like a bump". Measured through the
 * engine he had installed, None to a preset of fifteen filters: 1.9 dB down
 * 0.2 s after the pick (the curve alone, under no rack) and 4.3 dB up a
 * second later (its rack's Maximizer).
 *
 * Every case stands beside its control: the same level arriving with its
 * edit, which is still taken at once.
 */

#include <algorithm>
#include <array>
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

/** The guard's gain after each 10 ms block of `seconds` of a tone. */
std::vector<double> gains_over(OutputGuard& guard, double seconds, uint32_t from,
                               double amplitude = 0.05) {
  std::vector<double> gains;
  const auto blocks = static_cast<uint32_t>(std::lround(seconds * 100.0));
  for (uint32_t block = 0; block < blocks; ++block) {
    std::vector<std::vector<float>> audio(2, tone(1000, amplitude, 480, from + block * 480));
    run(guard, audio);
    gains.push_back(guard.gain_db());
  }
  return gains;
}

/** A guard a second into quiet music at `level` dB, an edit just heard. */
void edited(OutputGuard& guard, double level) {
  guard.set_curve_level(level);
  std::vector<std::vector<float>> audio(2, tone(1000, 0.05, kRate, 0));
  run(guard, audio);
  guard.hold(level, kRate / 20, true);
}

double largest_step(const std::vector<double>& gains) {
  double largest = 0;
  for (size_t at = 1; at < gains.size(); ++at) {
    largest = std::max(largest, std::abs(gains[at] - gains[at - 1]));
  }
  return largest;
}

// A band raised: the look says 4 dB down. The music plays on where it was
// for a second and a half, and then the 4 dB come off at 2 dB a second.
void a_level_asked_down_waits_and_then_comes_off_slowly() {
  OutputGuard guard(kRate, 2);
  edited(guard, -1);
  guard.estimate(-4);
  guard.settle(-4, kRate / 20);
  const std::vector<double> gains = gains_over(guard, 4.5, kRate);
  std::printf("asked 4 dB down: %.2f dB at 1.4 s, %.2f at 2.5 s, %.2f at 4.5 s; %.3f dB a block at most\n",
              gains[139], gains[249], gains.back(), largest_step(gains));
  CHECK(!guard.holding());
  CHECK(std::abs(gains[139] + 1) < 0.05);
  // A second into the 2 dB a second.
  CHECK(std::abs(gains[249] + 3) < 0.1);
  CHECK(std::abs(gains.back() + 5) < 0.05);
  // 2 dB a second is 0.02 dB a block.
  CHECK(largest_step(gains) < 0.03);
  // POSITIVE CONTROL: the same 4 dB coming with its edit — a preset
  // remembered, a way back — is all there three blocks on.
  OutputGuard with_edit(kRate, 2);
  edited(with_edit, -1);
  with_edit.estimate(-4, OutputGuard::Arrival::kWithTheEdit);
  const std::vector<double> at_once = gains_over(with_edit, 0.05, kRate);
  CHECK(std::abs(at_once[2] + 5) < 0.1);
}

// A preset picked from None, as the app writes it: the curve's own level
// (1.9 dB down, under no rack yet), the rack 0.3 s later and its level
// (4.3 dB up from there). One rise of 2.4 dB, and never a moment under where
// it started.
void a_drop_and_the_rise_after_it_are_one_move() {
  const auto pick = [](OutputGuard::Arrival arrival) {
    OutputGuard guard(kRate, 2);
    edited(guard, -8);
    guard.estimate(-1.9, arrival);
    std::vector<double> gains = gains_over(guard, 0.15, kRate);
    guard.settle(-1.9, kRate / 20);
    const std::vector<double> between = gains_over(guard, 0.15, kRate + 7200);
    gains.insert(gains.end(), between.begin(), between.end());
    guard.hold(-8, kRate / 20, true);
    const std::vector<double> waiting = gains_over(guard, 0.7, kRate + 14400);
    gains.insert(gains.end(), waiting.begin(), waiting.end());
    guard.estimate(4.3);
    guard.settle(4.3, kRate / 20);
    const std::vector<double> after = gains_over(guard, 1.5, kRate * 2);
    gains.insert(gains.end(), after.begin(), after.end());
    return gains;
  };
  const std::vector<double> owed = pick(OutputGuard::Arrival::kAfterTheEdit);
  const std::vector<double> taken = pick(OutputGuard::Arrival::kWithTheEdit);
  const double lowest = *std::min_element(owed.begin(), owed.end());
  const double control = *std::min_element(taken.begin(), taken.end());
  std::printf("a pick's two levels: never under %.2f dB, ending %.2f; taken at once it dipped to %.2f\n",
              lowest, owed.back(), control);
  CHECK(lowest > -8.05);
  CHECK(std::abs(owed.back() + 5.6) < 0.1);
  CHECK(largest_step(owed) < 0.25);
  // POSITIVE CONTROL: the first level taken as it arrived is the dip.
  CHECK(control < -9.8);
  CHECK(std::abs(taken.back() + 5.6) < 0.1);
}

// Six decibels are owed at most: over that it is the limiter that is heard.
// The rest of a larger drop goes as a late level always did.
void no_more_than_six_decibels_are_owed() {
  OutputGuard guard(kRate, 2);
  edited(guard, -1);
  guard.settle(-10, kRate / 20);
  const std::vector<double> gains = gains_over(guard, 4.8, kRate);
  std::printf("asked 10 dB down: %.2f dB at 0.6 s, %.2f at 1.4 s, %.2f at 4.8 s\n",
              gains[59], gains[139], gains.back());
  // 4 dB at 12 dB a second, then the wait, then 6 dB at 2 dB a second.
  CHECK(std::abs(gains[59] + 5) < 0.05);
  CHECK(std::abs(gains[139] + 5) < 0.05);
  CHECK(std::abs(gains.back() + 11) < 0.1);
  CHECK(largest_step(gains) < 0.25);
}

// While the dial is still being turned nothing comes off: each edit starts
// the wait again.
void an_edit_while_it_waits_keeps_it_waiting() {
  OutputGuard guard(kRate, 2);
  edited(guard, -1);
  guard.settle(-3, kRate / 20);
  std::vector<double> gains;
  for (uint32_t step = 0; step < 6; ++step) {
    const std::vector<double> block = gains_over(guard, 0.5, kRate + step * 24000);
    gains.insert(gains.end(), block.begin(), block.end());
    guard.hold(-1, kRate / 20, true);
    guard.settle(0, kRate / 20);
  }
  const std::vector<double> after = gains_over(guard, 1.4, kRate * 4);
  const std::vector<double> later = gains_over(guard, 1.7, kRate * 6);
  std::printf("edited every half second for three: %.2f dB; 1.4 s after the last %.2f, and %.2f at the end\n",
              gains.back(), after.back(), later.back());
  CHECK(std::abs(gains.back() + 1) < 0.05);
  CHECK(std::abs(after.back() + 1) < 0.05);
  CHECK(std::abs(later.back() + 4) < 0.1);
}

// The look fell short and the music itself shows the rest inside the wait:
// that is owed too, where a song getting louder on its own is taken at once.
void what_the_music_shows_inside_the_wait_is_owed_too() {
  const auto louder = [](bool edit) {
    OutputGuard guard(kRate, 2);
    guard.set_curve_level(-1);
    std::vector<std::vector<float>> audio(2, tone(1000, 0.05, kRate, 0));
    run(guard, audio);
    if (edit) {
      guard.hold(-1, kRate / 20, true);
      guard.settle(0, kRate / 20);
    }
    // Half a second 3 dB over the ceiling at this level, then quiet again.
    gains_over(guard, 0.5, kRate, 1.26);
    return gains_over(guard, 0.6, kRate + 24000);
  };
  const std::vector<double> owed = louder(true);
  const std::vector<double> taken = louder(false);
  std::printf("3 dB over, 0.6 s after it: %.2f dB inside an edit's wait, %.2f with no edit\n",
              owed.back(), taken.back());
  CHECK(std::abs(owed.back() + 1) < 0.15);
  // POSITIVE CONTROL: with no edit the level went down to fit it, and stays.
  CHECK(taken.back() < -3.5);
}

// A preset whose rack has another delay crosses over to a new graph, whose
// guard takes the level of the one it replaces: what is owed goes with it,
// or the crossing itself would be the drop.
void what_is_owed_crosses_over_with_the_level() {
  OutputGuard before(kRate, 2);
  edited(before, -8);
  before.settle(-2, kRate / 20);
  gains_over(before, 0.3, kRate);
  OutputGuard after(kRate, 2);
  after.set_curve_level(-8);
  after.take_level(before);
  const std::vector<double> gains = gains_over(after, 3.0, kRate + 14400);
  std::printf("crossed over owing 2 dB: %.2f dB at 0.2 s, %.2f at the end\n",
              gains[19], gains.back());
  CHECK(std::abs(gains[19] + 8) < 0.05);
  CHECK(std::abs(gains.back() + 10) < 0.05);
  CHECK(largest_step(gains) < 0.03);
}

// A band raised and put back while its 3 dB are still owed: the way back
// comes with its edit (`level_returns.h`), the level is where it was before
// the raise, and nothing is left owed. The music never moved.
void a_way_back_takes_what_was_owed_with_it() {
  OutputGuard guard(kRate, 2);
  edited(guard, -8);
  guard.settle(-3, kRate / 20);
  std::vector<double> gains = gains_over(guard, 0.5, kRate);
  guard.hold(-8, kRate / 20, true);
  guard.estimate(3, OutputGuard::Arrival::kWithTheEdit);
  guard.settle(3, kRate / 20);
  const std::vector<double> after = gains_over(guard, 4.0, kRate + 24000);
  gains.insert(gains.end(), after.begin(), after.end());
  const auto [lowest, highest] = std::minmax_element(gains.begin(), gains.end());
  std::printf("raised and put back: between %.2f and %.2f dB throughout\n", *lowest, *highest);
  CHECK(*lowest > -8.05 && *highest < -7.95);
  // POSITIVE CONTROL: left raised, the 3 dB do come off in that time.
  OutputGuard left(kRate, 2);
  edited(left, -8);
  left.settle(-3, kRate / 20);
  CHECK(std::abs(gains_over(left, 4.5, kRate).back() + 11) < 0.05);
}

// A preset on a busy machine: the curve's first look asks 2 dB down, and the
// level through its rack, 4 dB up from there, takes three seconds to work
// out. What is owed waits for it, however long the second and a half has
// been over: coming off meanwhile it was the bump again, only slower.
void what_is_owed_waits_for_a_level_still_on_its_way() {
  const auto pick = [](bool still_coming) {
    OutputGuard guard(kRate, 2);
    edited(guard, -8);
    guard.estimate(-2);
    // Settled at once, nothing more is on its way.
    if (!still_coming) guard.settle(-2, kRate / 20);
    std::vector<double> gains = gains_over(guard, 3.0, kRate);
    if (!still_coming) guard.hold(-8, kRate / 20, true);
    guard.estimate(4);
    guard.settle(4, kRate / 20);
    const std::vector<double> after = gains_over(guard, 1.5, kRate * 4);
    gains.insert(gains.end(), after.begin(), after.end());
    return gains;
  };
  const std::vector<double> waited = pick(true);
  const std::vector<double> settled = pick(false);
  const double lowest = *std::min_element(waited.begin(), waited.end());
  const double control = *std::min_element(settled.begin(), settled.end());
  std::printf("a level three seconds in coming: never under %.2f dB, ending %.2f; with nothing coming it had gone to %.2f\n",
              lowest, waited.back(), control);
  CHECK(lowest > -8.05);
  CHECK(std::abs(waited.back() + 4) < 0.1);
  // POSITIVE CONTROL: the same two decibels with no level on its way are
  // gone a second and a half after their wait.
  CHECK(control < -9.9);
}

// A level that never comes is not waited for for good: after half a minute
// what is owed comes off as if it had landed. A tone 2 dB over full scale,
// which leaves the level no room at -4 dB, so the guard's own climb stays
// out of it; while 3 dB are owed it plays 2 dB over the ceiling and the
// limiter's gain reads -3, and -4 once they are off.
void a_level_that_never_comes_is_not_waited_for_for_good() {
  OutputGuard guard(kRate, 2);
  edited(guard, -1);
  guard.estimate(-3);
  const std::vector<double> gains = gains_over(guard, 32.0, kRate, 1.26);
  std::printf("a level that never comes: %.2f dB at 29.9 s, %.2f at 32 s\n", gains[2989], gains.back());
  CHECK(guard.holding());
  CHECK(std::abs(gains[2989] + 3) < 0.1);
  CHECK(std::abs(gains.back() + 4) < 0.1);
}

// Inside the wait the guard's own climb comes off what is owed, never on
// top of it: a quiet tone leaves the level room, and from the fifth second
// the climb gives 0.15 dB a second back while the music stays where it is.
void the_climb_comes_off_what_is_owed() {
  OutputGuard guard(kRate, 2);
  edited(guard, -1);
  guard.estimate(-3);
  const std::vector<double> gains = gains_over(guard, 9.0, kRate);
  std::printf("the climb under 3 dB owed: %.2f dB at 9 s\n", gains.back());
  CHECK(std::abs(gains.back() + 1) < 0.05);
  CHECK(largest_step(gains) < 0.03);
}

// The half minute is each edit's own: an edit made after an earlier one's
// level never came is waited for afresh.
void a_new_edit_is_waited_for_afresh() {
  OutputGuard guard(kRate, 2);
  edited(guard, -8);
  // Thirty-one seconds with no level: the first edit's patience is over.
  const double before = gains_over(guard, 31.0, kRate).back();
  guard.hold(-8, kRate / 20, true);
  guard.estimate(-2);
  const std::vector<double> gains = gains_over(guard, 3.0, kRate * 32);
  std::printf("a second edit, its level three seconds in coming: %.2f dB, from %.2f\n",
              gains.back(), before);
  CHECK(guard.holding());
  CHECK(std::abs(gains.back() - before) < 0.05);
}

/** The loudest millisecond above 5 kHz in `samples[from, to)`, in dBFS. */
double top_db(const std::vector<float>& samples, size_t from, size_t to) {
  // Two Butterworth sections, filtered from the start so they have settled.
  const auto section = [](double q) {
    const double w = 2.0 * kPi * 5000.0 / kRate;
    const double alpha = std::sin(w) / (2.0 * q);
    const double a0 = 1.0 + alpha;
    return std::array<double, 5>{(1.0 + std::cos(w)) / 2.0 / a0, -(1.0 + std::cos(w)) / a0,
                                 (1.0 + std::cos(w)) / 2.0 / a0, -2.0 * std::cos(w) / a0,
                                 (1.0 - alpha) / a0};
  };
  std::vector<double> filtered(samples.begin(), samples.end());
  for (const double q : {0.5412, 1.3066}) {
    const std::array<double, 5> c = section(q);
    double x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (double& value : filtered) {
      const double y = c[0] * value + c[1] * x1 + c[2] * x2 - c[3] * y1 - c[4] * y2;
      x2 = x1;
      x1 = value;
      y2 = y1;
      y1 = y;
      value = y;
    }
  }
  double loudest = 1e-12;
  for (size_t at = from; at + 48 <= to; at += 24) {
    double sum = 0;
    for (size_t k = 0; k < 48; ++k) sum += filtered[at + k] * filtered[at + k];
    loudest = std::max(loudest, std::sqrt(sum / 48));
  }
  return 20.0 * std::log10(loudest);
}

// What is owed comes off in steps of a millisecond, each two thousandths of
// a decibel: nothing of it is heard as a step. A low tone, so anything above
// 5 kHz is the level moving and not the music.
void what_is_owed_comes_off_without_a_click() {
  OutputGuard guard(kRate, 2);
  guard.set_curve_level(-1);
  std::vector<std::vector<float>> audio(2, tone(55, 0.25, kRate * 5, 0));
  const std::vector<float> source = audio[0];
  std::vector<std::vector<float>> first(2, std::vector<float>(audio[0].begin(),
                                                              audio[0].begin() + kRate));
  run(guard, first);
  guard.hold(-1, kRate / 20, true);
  guard.settle(-4, kRate / 20);
  std::vector<std::vector<float>> rest(2, std::vector<float>(audio[0].begin() + kRate,
                                                             audio[0].end()));
  run(guard, rest);
  CHECK(std::abs(guard.gain_db() + 5) < 0.05);
  std::vector<float> out = first[0];
  out.insert(out.end(), rest[0].begin(), rest[0].end());
  const double steady = top_db(out, kRate / 2, kRate - kRate / 20);
  // The wait ends a second and a half after the edit, and 4 dB take two.
  const double easing = top_db(out, kRate * 5 / 2, kRate * 9 / 2);
  // POSITIVE CONTROL: the same 4 dB in one sample, on the same tone.
  std::vector<float> stepped(kRate * 5);
  const uint32_t delay = guard.latency();
  const double before = std::pow(10.0, -1.0 / 20.0), after = std::pow(10.0, -5.0 / 20.0);
  for (uint32_t at = delay; at < stepped.size(); ++at) {
    stepped[at] = static_cast<float>(source[at - delay] * (at < kRate * 3 ? before : after));
  }
  const double step = top_db(stepped, kRate * 5 / 2, kRate * 9 / 2);
  std::printf("owed coming off: steady %.1f dBFS above 5 kHz, while it comes off %.1f, a step %.1f\n",
              steady, easing, step);
  // Under what a 16-bit output can carry.
  CHECK(easing < -100.0);
  CHECK(step > -60.0);
}

}  // namespace

int main() {
  std::printf("fluideq engine level owed\n");
  a_level_asked_down_waits_and_then_comes_off_slowly();
  a_drop_and_the_rise_after_it_are_one_move();
  no_more_than_six_decibels_are_owed();
  an_edit_while_it_waits_keeps_it_waiting();
  what_the_music_shows_inside_the_wait_is_owed_too();
  what_is_owed_crosses_over_with_the_level();
  a_way_back_takes_what_was_owed_with_it();
  what_is_owed_waits_for_a_level_still_on_its_way();
  a_level_that_never_comes_is_not_waited_for_for_good();
  the_climb_comes_off_what_is_owed();
  a_new_edit_is_waited_for_afresh();
  what_is_owed_comes_off_without_a_click();
  return report();
}
