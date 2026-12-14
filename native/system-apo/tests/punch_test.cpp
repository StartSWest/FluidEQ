/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Punch (`OutputGuard::set_punch`): the level held some decibels over where
 * the peaks fit, for the final limiter to take off every peak.
 *
 * Its own binary: `output_guard_test.cpp` is at the 500-line limit, and these
 * ask a different question — not where the level settles, but what the
 * limiter does with the music once it is driven on purpose.
 */
#include <algorithm>
#include <cmath>
#include <string>

#include "../src/chain_signature.h"
#include "../src/output_guard.h"
#include "graph_test_support.h"

using namespace fluideq_engine_test;
using fluideq_engine::Graph;
using fluideq_engine::OutputGuard;

namespace {

using Audio = std::vector<std::vector<float>>;

void run(OutputGuard& guard, Audio& audio, uint32_t block = 480,
         bool enabled = true) {
  const auto frames = static_cast<uint32_t>(audio[0].size());
  for (uint32_t offset = 0; offset < frames; offset += block) {
    float* planes[] = {audio[0].data() + offset, audio[1].data() + offset};
    guard.process(planes, std::min(block, frames - offset), enabled);
  }
}

constexpr uint32_t kBeat = kRate / 2;
constexpr uint32_t kKick = kRate / 50;

/**
 * A bed with a kick on every half second: a 1 kHz tone at 0.25 that is 2.0
 * for 20 ms, +6 dBFS on its samples and a little over between them where it
 * starts and stops. Auto normalize settles -1 dBTP under that, 7 to 8 dB
 * down, and the bed plays at 0.25 less that level.
 */
/**
 * The second by which the level is at rest under a beat. The first loud
 * passage takes the level a step further down than it asked and gives that
 * back over the fifteen seconds after (`kLouderMarginDb` in
 * output_guard.cpp); until then that much of Punch is missing too, so what
 * Punch does is measured once it is over.
 */
constexpr uint32_t kAtRest = 20;

Audio beat(uint32_t seconds) {
  Audio audio(2, tone(1000, 0.25, kRate * seconds, 0));
  for (uint32_t offset = 0; offset < audio[0].size(); offset += kBeat) {
    for (uint32_t frame = offset; frame < offset + kKick; ++frame) {
      audio[0][frame] *= 8;
    }
  }
  audio[1] = audio[0];
  return audio;
}

Audio steady(float level, uint32_t frames) {
  return Audio(2, std::vector<float>(frames, level));
}

/** The bed's level over `from_ms` to `to_ms` after the kick at `second` ends. */
double bed_db(const Audio& out, const OutputGuard& guard, uint32_t second,
              uint32_t from_ms, uint32_t to_ms) {
  const uint32_t end = second * kRate + kKick + guard.latency();
  return rms_db(out[0], end + kRate / 1000 * from_ms, end + kRate / 1000 * to_ms);
}

/** The largest step between two samples of `out`, as a factor above 1. */
double steepest(const std::vector<float>& out, uint32_t from, uint32_t to) {
  double worst = 1.0;
  for (uint32_t at = from + 1; at < to; ++at) {
    const double a = out[at - 1];
    const double b = out[at];
    worst = std::max(worst, a > b ? a / b : b / a);
  }
  return worst;
}

/** One sample at Punch's pace, 18 dB a second, with room for float rounding. */
const double kPace = std::pow(10.0, 18.0 / kRate / 20.0) * (1.0 + 1e-6);

double true_peak(const std::vector<float>& out, uint32_t from) {
  FeqTruePeak detector{};
  feq_true_peak_init(&detector, 4);
  return feq_true_peak_block(&detector, out.data() + from,
                             static_cast<uint32_t>(out.size()) - from);
}

// The control every other check stands on: with no Punch asked for, whatever
// return is named, the guard puts out what it always has, sample for sample.
// And 6 dB of it does not — the same comparison, failing, is the proof this
// one can fail.
void no_punch_is_the_guard_as_it_was() {
  Audio plain = beat(4);
  Audio zero = plain;
  Audio six = plain;
  OutputGuard untouched(kRate, 2);
  OutputGuard asked(kRate, 2);
  OutputGuard driven(kRate, 2);
  asked.set_punch(0, OutputGuard::Return::kBreathe);
  driven.set_punch(6, OutputGuard::Return::kTight);
  run(untouched, plain, 127);
  run(asked, zero, 127);
  run(driven, six, 127);
  CHECK(plain == zero);
  CHECK(untouched.gain_db() == asked.gain_db());
  CHECK(plain != six);
}

// What it is for: the music between the hits plays that much louder, the
// hits stay under the same -1 dBTP, and the level under it all is the one
// Auto normalize would have found anyway.
void punch_lifts_the_body_and_holds_the_ceiling() {
  for (const uint32_t block : {127u, 480u}) {
    Audio plain = beat(kAtRest + 2);
    Audio punched = plain;
    OutputGuard control(kRate, 2);
    OutputGuard guard(kRate, 2);
    guard.set_punch(6, OutputGuard::Return::kTight);
    run(control, plain, block);
    run(guard, punched, block);
    const double before = bed_db(plain, control, kAtRest + 1, 380, 450);
    const double after = bed_db(punched, guard, kAtRest + 1, 380, 450);
    std::printf("block %u: bed %.2f dB, with 6 dB of Punch %.2f dB (%+.2f)\n",
                block, before, after, after - before);
    // Nearly all of the 6 dB: the limiter's 150 ms release is 0.4 dB short
    // of home 400 ms after a 6 dB hit.
    CHECK(after - before > 5.2);
    CHECK(after - before < 6.05);
    const double peak = true_peak(punched[0], kRate * 2);
    CHECK(peak < 0.8913 * 1.005);
    CHECK(peak > 0.85);
    CHECK(punched[0] == punched[1]);
    // The level itself, read once the limiter has let go: two seconds of bed
    // alone, which leaves room but not for the five seconds a climb waits.
    Audio rest(2, tone(1000, 0.25, kRate * 2, 0));
    Audio rest_control = rest;
    run(guard, rest, block);
    run(control, rest_control, block);
    const double level = control.gain_db();
    CHECK(level < -7.0 && level > -8.5);
    // The bed of the control is 0.25 at that level, as RMS.
    CHECK(std::abs(before - (-12.04 - 3.01 + level)) < 0.1);
    CHECK(std::abs(guard.gain_db() - (level + 6.0)) < 0.05);
  }
}

// The two returns, at 9 dB: Tight is most of the way home 150 ms after the
// hit, Breathe is on Windows' straight line, 19.2 dB a second from the end
// of the hit — 2.9 dB back by then, 5.8 dB at 300 ms.
void breathe_comes_back_in_a_straight_line_and_tight_at_once() {
  Audio plain = beat(kAtRest + 2);
  Audio tight = plain;
  Audio breathe = plain;
  OutputGuard control(kRate, 2);
  OutputGuard a(kRate, 2);
  OutputGuard b(kRate, 2);
  a.set_punch(9, OutputGuard::Return::kTight);
  b.set_punch(9, OutputGuard::Return::kBreathe);
  run(control, plain);
  run(a, tight);
  run(b, breathe);
  const double bed = bed_db(plain, control, kAtRest + 1, 120, 180);
  const double tight_early = bed_db(tight, a, kAtRest + 1, 120, 180) - bed;
  const double breathe_early = bed_db(breathe, b, kAtRest + 1, 120, 180) - bed;
  const double breathe_later = bed_db(breathe, b, kAtRest + 1, 270, 330) - bed;
  std::printf("150 ms after a 9 dB hit: Tight %+.2f dB, Breathe %+.2f dB; "
              "Breathe at 300 ms %+.2f dB\n",
              tight_early, breathe_early, breathe_later);
  // During the hit the bed is 9 dB under where Punch has it, which is where
  // it plays with no Punch at all: "+0" is not yet back, "+9" is home.
  CHECK(std::abs(breathe_early - 19.2 * 0.15) < 0.4);
  CHECK(std::abs(breathe_later - 19.2 * 0.30) < 0.4);
  CHECK(tight_early > breathe_early + 1.5);
  CHECK(true_peak(breathe[0], kRate * 2) < 0.8913 * 1.005);
}

// What the window is told is the level the music rides at. A tenth of a
// second after a 9 dB hit the limiter is still several decibels down, and
// reported with that the Preamp dial and the graph's output curve would
// jump on every kick. The control is no Punch, which reports the limiter's
// own gain as it always has: there the two are the same thing.
void the_reported_gain_is_the_level_not_the_dips() {
  Audio plain = beat(5);
  Audio punched = plain;
  OutputGuard control(kRate, 2);
  OutputGuard guard(kRate, 2);
  guard.set_punch(9, OutputGuard::Return::kBreathe);
  run(control, plain);
  run(guard, punched);
  // One more kick and a tenth of a second of the bed after it.
  Audio more = beat(1);
  more[0].resize(kRate / 10);
  more[1].resize(kRate / 10);
  Audio more_control = more;
  run(control, more_control);
  run(guard, more);
  const double level = control.gain_db();
  const uint32_t last = kRate / 10 - 1;
  const double heard =
      20.0 * std::log10(std::abs(more[0][last] / more_control[0][last]));
  std::printf("a tenth of a second after a 9 dB hit: heard %+.2f dB over the "
              "control, reported %+.2f dB over it\n",
              heard, guard.gain_db() - level);
  CHECK(heard < 4.0);
  CHECK(std::abs(guard.gain_db() - (level + 9.0)) < 0.05);
}

// A turn of the dial, Auto normalize going off under it and coming back on
// are all ramps at Punch's own pace: a step in gain is a step in the
// waveform. A steady level in, so every sample out is the gain itself.
void a_change_is_a_ramp_never_a_step() {
  OutputGuard guard(kRate, 2);
  Audio before = steady(0.1f, kRate / 2);
  run(guard, before);
  CHECK(guard.gain_db() == 0);

  guard.set_punch(9, OutputGuard::Return::kTight);
  Audio rising = steady(0.1f, kRate);
  run(guard, rising);
  const uint32_t lag = guard.latency();
  CHECK(steepest(rising[0], 0, kRate) <= kPace);
  CHECK(std::abs(20.0 * std::log10(rising[0][lag + kRate / 4] / 0.1) - 4.5) < 0.05);
  CHECK(std::abs(20.0 * std::log10(rising[0][kRate - 1] / 0.1) - 9.0) < 0.01);
  CHECK(std::abs(guard.gain_db() - 9.0) < 0.01);

  // Off: Punch goes with Auto normalize, at the same pace, and what is left
  // is the music exactly as it came in.
  Audio off = steady(0.1f, kRate);
  run(guard, off, 480, false);
  CHECK(steepest(off[0], 0, kRate) <= kPace);
  CHECK(off[0][kRate - 1] == 0.1f);
  CHECK(guard.gain_db() == 0);

  // And back on, on a guard that is being heard: in at its pace again.
  Audio on = steady(0.1f, kRate);
  run(guard, on);
  CHECK(steepest(on[0], 0, kRate) <= kPace);
  CHECK(std::abs(20.0 * std::log10(on[0][kRate - 1] / 0.1) - 9.0) < 0.01);
}

// Both paces are decibels a second, whatever the output's rate: a number
// that assumed 48 kHz would pass every check above and be heard only on
// somebody's 96 kHz DAC. Steady levels in, so every sample out is a gain.
void the_paces_are_the_same_at_every_rate() {
  for (const uint32_t rate : {44100u, 96000u, 192000u, 384000u}) {
    // Punch's own pace: 9 dB asked for, half of it a quarter second later.
    OutputGuard turned(rate, 2);
    Audio before = steady(0.1f, rate / 2);
    run(turned, before, rate / 100);
    turned.set_punch(9, OutputGuard::Return::kTight);
    Audio rising = steady(0.1f, rate);
    run(turned, rising, rate / 100);
    const double halfway =
        20.0 * std::log10(rising[0][turned.latency() + rate / 4] / 0.1);
    CHECK(std::abs(halfway - 4.5) < 0.05);
    CHECK(std::abs(20.0 * std::log10(rising[0][rate - 1] / 0.1) - 9.0) < 0.01);

    // Breathe's return: a bed at 0.25 that is 2.0 for 20 ms every half
    // second, and how far the bed is back 150 ms after the last of them.
    Audio plain = steady(0.25f, rate * (kAtRest + 2));
    for (uint32_t offset = 0; offset < plain[0].size(); offset += rate / 2) {
      std::fill_n(plain[0].begin() + offset, rate / 50, 2.0f);
    }
    plain[1] = plain[0];
    Audio punched = plain;
    OutputGuard control(rate, 2);
    OutputGuard guard(rate, 2);
    guard.set_punch(9, OutputGuard::Return::kBreathe);
    run(control, plain, rate / 100);
    run(guard, punched, rate / 100);
    const uint32_t at =
        rate * (kAtRest + 1) + rate / 2 + rate / 50 + rate * 3 / 20 + guard.latency();
    const double back = 20.0 * std::log10(punched[0][at] / plain[0][at]);
    std::printf("%u Hz: Punch halfway %+.2f dB, Breathe 150 ms on %+.2f dB\n",
                rate, halfway, back);
    CHECK(std::abs(back - 19.2 * 0.15) < 0.3);
  }
}

// Before a guard has put anything out there is nothing to ramp from: its
// first sample is already at its Punch, as it is already at its level. A
// graph crossing over takes Punch where the playing one has it.
void the_first_sample_out_is_already_punched() {
  OutputGuard fresh(kRate, 2);
  fresh.set_punch(6, OutputGuard::Return::kTight);
  Audio first = steady(0.1f, kRate / 10);
  run(fresh, first);
  const uint32_t lag = fresh.latency();
  CHECK(std::abs(20.0 * std::log10(first[0][lag] / 0.1) - 6.0) < 0.01);

  OutputGuard crossing(kRate, 2);
  crossing.take_level(fresh);
  crossing.set_punch(6, OutputGuard::Return::kTight);
  Audio next = steady(0.1f, kRate / 10);
  run(crossing, next);
  CHECK(std::abs(20.0 * std::log10(next[0][lag] / 0.1) - 6.0) < 0.01);
}

// The line the app writes, read by the real resolver, and what is not one.
void the_config_line_is_read() {
  const std::string head = "Preamp: -12 dB\n# FluidEQAutoPreamp: ON\n";
  auto chain = chain_from(head + "# FluidEQPunch: 6 BREATHE\n");
  CHECK(chain.auto_preamp && chain.punch_db == 6 && chain.punch_breathe);
  chain = chain_from(head + "# FluidEQPunch: 4.5 TIGHT\n");
  CHECK(chain.punch_db == 4.5 && !chain.punch_breathe);
  // No more than the format's 12 dB, and never under none.
  CHECK(chain_from(head + "# FluidEQPunch: 40 TIGHT\n").punch_db == 12);
  CHECK(chain_from(head + "# FluidEQPunch: -3 TIGHT\n").punch_db == 0);
  // Not the line: no return named, a word that is none, no number, a
  // comment that only mentions it. None of them is Punch.
  for (const char* line : {"# FluidEQPunch: 6\n", "# FluidEQPunch: 6 LOUD\n",
                           "# FluidEQPunch: nan TIGHT\n",
                           "# a note about FluidEQPunch: 6 TIGHT\n"}) {
    chain = chain_from(head + line);
    CHECK(chain.punch_db == 0 && !chain.punch_breathe);
  }
  CHECK(chain_from(head).punch_db == 0);
  // A different amount or return is a different chain to the watcher.
  const auto sign = [&](const char* line) {
    return fluideq_engine::signature_of(chain_from(head + line));
  };
  CHECK(sign("# FluidEQPunch: 6 TIGHT\n") != sign(""));
  CHECK(sign("# FluidEQPunch: 6 TIGHT\n") != sign("# FluidEQPunch: 6 BREATHE\n"));
  CHECK(sign("# FluidEQPunch: 6 TIGHT\n") != sign("# FluidEQPunch: 5 TIGHT\n"));
  CHECK(sign("# FluidEQPunch: 6 TIGHT\n") == sign("# FluidEQPunch: 6 TIGHT\n"));
}

// Through the graph, as the engine runs it: the line reaches the guard, and
// an edit that takes Punch away hands the same guard on, which lets it down
// at its pace rather than dropping 6 dB between two blocks.
void an_edit_reaches_the_guard_that_is_playing() {
  const std::string head = "Preamp: 0 dB\n# FluidEQAutoPreamp: ON\n";
  Graph graph(chain_from(head + "# FluidEQPunch: 6 TIGHT\n"), kRate, 2, 480);
  Audio first = steady(0.1f, kRate / 2);
  run_blocks(graph, first, 480);
  CHECK(std::abs(20.0 * std::log10(first[0][kRate / 2 - 1] / 0.1) - 6.0) < 0.01);

  Graph edited(chain_from(head), kRate, 2, 480);
  edited.request_state_transfer();
  edited.adopt_state(&graph);
  Audio after = steady(0.1f, kRate);
  run_blocks(edited, after, 480);
  CHECK(after[0][0] > 0.19f);
  CHECK(steepest(after[0], 0, kRate) <= kPace);
  CHECK(after[0][kRate - 1] == 0.1f);
}

}  // namespace

int main() {
  no_punch_is_the_guard_as_it_was();
  punch_lifts_the_body_and_holds_the_ceiling();
  breathe_comes_back_in_a_straight_line_and_tight_at_once();
  the_reported_gain_is_the_level_not_the_dips();
  a_change_is_a_ramp_never_a_step();
  the_paces_are_the_same_at_every_rate();
  the_first_sample_out_is_already_punched();
  the_config_line_is_read();
  an_edit_reaches_the_guard_that_is_playing();
  return report();
}
