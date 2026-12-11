/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The knob EQ inside the rack. `knob_eq_test.cpp` holds the stage to its
 * own claims; this holds the rack to running it: a rack with the stage on
 * plays its gain, a rack with it off is the rack it always was, and an edit
 * handed from one rack to the next crosses over as the stage alone does.
 * A stage that is built, read off the line and never called would pass
 * every other test there is.
 */

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <memory>
#include <vector>

#include "dsp_test_support.h"
#include "fluideq/chain.h"

namespace {

using feq_test::check;
using feq_test::kRate;
using Chain = std::unique_ptr<FeqChain, decltype(&feq_chain_destroy)>;

constexpr double kPi = 3.14159265358979323846;
constexpr uint32_t kBlock = 480;
constexpr double kHz = 97.0;

struct Pair {
  std::vector<float> left;
  std::vector<float> right;
};

Pair tone(double seconds, double dbfs) {
  const double amplitude = std::pow(10.0, dbfs / 20.0);
  Pair pair;
  pair.left.resize(static_cast<size_t>(kRate * seconds));
  for (size_t i = 0; i < pair.left.size(); ++i) {
    pair.left[i] = static_cast<float>(
        amplitude * std::sin(2.0 * kPi * kHz * static_cast<double>(i) / kRate));
  }
  pair.right = pair.left;
  return pair;
}

FeqChainSettings rack(double bass_db, bool knob_eq_on) {
  FeqChainSettings settings{};
  feq_chain_settings_defaults(&settings);
  settings.enabled = 1;
  settings.knob_eq.enabled = knob_eq_on ? 1 : 0;
  // A bell at the tone, so the gain asked for is the gain there.
  settings.knob_eq.bands[0] = {bass_db, kHz, 1.0};
  return settings;
}

/**
 * A rack as its owner readies one: configured, run over one block of
 * silence so what it built is adopted, and put back to the start of a
 * stream. A rack that has not played a block is refused at a handover.
 */
Chain make(const FeqChainSettings& settings) {
  Chain chain(feq_chain_create(kRate, 2, kBlock), feq_chain_destroy);
  feq_chain_configure(chain.get(), &settings);
  std::vector<float> silence(static_cast<size_t>(kBlock) * 2);
  float* planes[2] = {silence.data(), silence.data() + kBlock};
  feq_chain_process(chain.get(), planes, kBlock);
  feq_chain_reset(chain.get(), FEQ_CHAIN_RESET_STREAM_START);
  return chain;
}

void play(FeqChain* chain, Pair& sound, size_t from, size_t to) {
  for (size_t at = from; at + kBlock <= to; at += kBlock) {
    float* planes[2] = {sound.left.data() + at, sound.right.data() + at};
    feq_chain_process(chain, planes, kBlock);
  }
}

/** The level over the last half, dB. */
double level_db(const std::vector<float>& samples) {
  double sum = 0.0;
  const size_t from = samples.size() / 2;
  for (size_t i = from; i < samples.size(); ++i) {
    sum += static_cast<double>(samples[i]) * samples[i];
  }
  return 10.0 *
         std::log10(std::max(sum / static_cast<double>(samples.size() - from),
                             1e-20));
}

double max_step(const std::vector<float>& samples, size_t from, size_t to) {
  double worst = 0.0;
  for (size_t i = std::max<size_t>(from, 1); i < to; ++i) {
    worst = std::max(
        worst, std::fabs(static_cast<double>(samples[i]) - samples[i - 1]));
  }
  return worst;
}

void the_rack_plays_it() {
  const Pair dry = tone(2.0, -24.0);
  Pair lifted = dry;
  Chain on = make(rack(6.0, true));
  play(on.get(), lifted, 0, lifted.left.size());
  Pair bypassed = dry;
  Chain off = make(rack(6.0, false));
  play(off.get(), bypassed, 0, bypassed.left.size());

  const double gain = level_db(lifted.left) - level_db(dry.left);
  const double none = level_db(bypassed.left) - level_db(dry.left);
  std::printf("  a +6 dB bass knob through the rack: %+.3f dB on, %+.3f dB "
              "off\n",
              gain, none);
  check(std::fabs(gain - 6.0) < 0.2, "a rack with the knob EQ on plays its gain");
  check(std::fabs(none) < 0.01,
        "control: the same rack with it off leaves the tone's level alone");
  check(level_db(lifted.right) - level_db(dry.right) > 5.8,
        "on both channels");
}

void an_edit_crosses_over() {
  const Pair dry = tone(1.0, -24.0);
  const size_t total = (dry.left.size() / kBlock) * kBlock;
  // The block edge nearest a crest, in the middle of the second.
  size_t boundary = (total / 2 / kBlock) * kBlock;
  double best = 0.0;
  for (size_t at = boundary; at < boundary + 24 * kBlock; at += kBlock) {
    if (std::fabs(dry.left[at]) > best) {
      best = std::fabs(dry.left[at]);
      boundary = at;
    }
  }
  const FeqChainSettings up = rack(12.0, true);
  const FeqChainSettings down = rack(-12.0, true);

  // As the engine edits a playing rack: a rack built for the edit takes
  // over from the one that was playing.
  Pair handed = dry;
  Chain first = make(up);
  play(first.get(), handed, 0, boundary);
  Chain second = make(down);
  check(feq_chain_transfer_state(second.get(), first.get()) != 0,
        "the rack hands its state over");
  play(second.get(), handed, boundary, total);

  // The same edit with nothing carried: a rack that starts cold.
  Pair cold = dry;
  Chain before = make(up);
  play(before.get(), cold, 0, boundary);
  Chain after = make(down);
  play(after.get(), cold, boundary, total);

  const size_t window = static_cast<size_t>(kRate * 0.04);
  const uint32_t delay = feq_chain_latency_frames(second.get());
  const double steady = max_step(handed.left, boundary / 2, boundary);
  const double crossing =
      max_step(handed.left, boundary, boundary + delay + window);
  const double cut = max_step(cold.left, boundary, boundary + delay + window);
  std::printf("  a +12 to -12 dB edit through the rack: steps of %.5f steady, "
              "%.5f handed over, %.5f cold\n",
              steady, crossing, cut);
  check(crossing <= steady * 1.25, "an edit of the knob EQ never steps");
  check(cut > steady * 3.0, "control: the same edit on a cold rack does");
  // And it arrives: by the end the tone is 12 dB under where it came in.
  const std::vector<float> tail(handed.left.begin() +
                                    static_cast<long>(total - kBlock * 10),
                                handed.left.begin() + static_cast<long>(total));
  const std::vector<float> source(dry.left.begin() +
                                      static_cast<long>(total - kBlock * 10),
                                  dry.left.begin() + static_cast<long>(total));
  const double moved = level_db(tail) - level_db(source);
  std::printf("  and ends %+.3f dB from the source\n", moved);
  check(std::fabs(moved + 12.0) < 0.3, "and ends at the new gain");
}

}  // namespace

int main() {
  std::printf("the knob EQ in the rack\n");
  the_rack_plays_it();
  an_edit_crosses_over();
  return feq_test::finish();
}
