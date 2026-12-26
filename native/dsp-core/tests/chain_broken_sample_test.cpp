/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

// One sample that is not a number, and the rack after it. It used to stay in
// the first filter's history: the output played silence until the program
// that sent it opened its sound again.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <limits>
#include <memory>
#include <vector>

#include "fluideq/chain.h"
#include "dsp_test_support.h"

namespace {

using feq_test::check;
using feq_test::kPi;

constexpr double kRate = 48000.0;
constexpr uint32_t kBlock = 480;

struct Free {
  void operator()(FeqChain* chain) const { feq_chain_destroy(chain); }
};
using Chain = std::unique_ptr<FeqChain, Free>;

/** Every stage with a memory of its own, on. */
FeqChainSettings everything() {
  FeqChainSettings s{};
  feq_chain_settings_defaults(&s);
  s.enabled = 1;
  s.dialogue.enabled = 1;
  s.deesser.enabled = 1;
  s.exciter.enabled = 1;
  s.bass_forge.enabled = 1;
  s.eq.enabled = 1;
  s.knob_eq.enabled = 1;
  s.bass_punch.enabled = 1;
  s.compander.enabled = 1;
  s.dimension.enabled = 1;
  s.maximizer.enabled = 1;
  s.master.enabled = 1;
  s.master.loudness_maximize = 1;
  return s;
}

struct Player {
  Chain chain;
  uint64_t at = 0;
  std::vector<float> left = std::vector<float>(kBlock);
  std::vector<float> right = std::vector<float>(kBlock);

  explicit Player(const FeqChainSettings& settings)
      : chain(feq_chain_create(kRate, 2, kBlock)) {
    feq_chain_configure(chain.get(), &settings);
  }

  /** `seconds` of a quiet chord; the RMS that came out, and whether all of
   * it was numbers. `broken` goes in at the first block's middle. */
  double play(double seconds, bool& finite, const float* broken = nullptr,
              double level = 0.05) {
    double total = 0.0;
    size_t count = 0;
    for (size_t b = 0; b < static_cast<size_t>(seconds * 100.0); ++b) {
      for (uint32_t i = 0; i < kBlock; ++i, ++at) {
        const double t = static_cast<double>(at) / kRate;
        left[i] = static_cast<float>(level * (std::sin(2.0 * kPi * 220.0 * t) +
                                              std::sin(2.0 * kPi * 1000.0 * t)));
        right[i] = static_cast<float>(level * (std::sin(2.0 * kPi * 330.0 * t) +
                                               std::sin(2.0 * kPi * 1000.0 * t)));
      }
      if (b == 0 && broken != nullptr) left[kBlock / 2] = *broken;
      float* planes[2] = {left.data(), right.data()};
      feq_chain_process(chain.get(), planes, kBlock);
      for (uint32_t i = 0; i < kBlock; ++i) {
        finite = finite && std::isfinite(left[i]) && std::isfinite(right[i]);
        total += static_cast<double>(left[i]) * left[i];
        ++count;
      }
    }
    return std::sqrt(total / static_cast<double>(count));
  }
};

double db(double ratio) { return 20.0 * std::log10(ratio + 1e-12); }

void one_that_comes_in(const char* name, float broken) {
  bool finite = true;
  Player clean(everything());
  Player hurt(everything());
  clean.play(3.0, finite);
  hurt.play(3.0, finite);
  clean.play(0.01, finite);
  hurt.play(0.01, finite, &broken);
  const double expected = clean.play(1.0, finite);
  const double heard = hurt.play(1.0, finite);
  std::printf("  %s in: %.1f dB against %.1f without it\n", name, db(heard),
              db(expected));
  check(finite, "nothing but numbers leaves the rack");
  check(expected > 0.001, "control: the chord is heard");
  check(std::fabs(db(heard / expected)) < 0.5, "and it is heard after the bad sample");
}

/** A curve no ear survives, which overflows inside, then an ordinary one. */
void one_the_rack_makes(const char* name, FeqChainSettings plain) {
  // The Master's own makeup out of it: it is worked out over several seconds
  // of what has played, and a rack just started over has played less of it.
  plain.master.loudness_maximize = 0;
  FeqChainSettings wild = plain;
  wild.eq.band_count = FEQ_CHAIN_MAX_EQ_BANDS;
  for (uint32_t band = 0; band < FEQ_CHAIN_MAX_EQ_BANDS; ++band) {
    wild.eq.bands[band] = FeqChainEqBand{};
    wild.eq.bands[band].enabled = 1;
    wild.eq.bands[band].type = FEQ_FILTER_PK;
    wild.eq.bands[band].frequency = 1000.0;
    wild.eq.bands[band].gain_db = 24.0;
    wild.eq.bands[band].quality = 1.0;
  }
  bool finite = true;
  Player player(wild);
  player.play(2.0, finite);
  feq_chain_configure(player.chain.get(), &plain);
  // The bands ring down first, whatever the rack does.
  player.play(3.0, finite);
  const double heard = player.play(1.0, finite);
  Player control(plain);
  control.play(5.0, finite);
  const double expected = control.play(1.0, finite);
  std::printf("  after a curve that overflows, %s: %.1f dB against %.1f\n",
              name, db(heard), db(expected));
  check(finite, "nothing but numbers leaves the rack");
  check(expected > 0.001, "control: the chord is heard");
  check(std::fabs(db(heard / expected)) < 1.0, "the next curve plays");
}

/**
 * The same while the wild curve stays on: silence with a try in it now and
 * then, never one burst after another.
 */
void a_rack_that_cannot_play_rests() {
  FeqChainSettings wild = everything();
  wild.bass_punch.enabled = 0;
  wild.eq.band_count = FEQ_CHAIN_MAX_EQ_BANDS;
  for (uint32_t band = 0; band < FEQ_CHAIN_MAX_EQ_BANDS; ++band) {
    wild.eq.bands[band] = FeqChainEqBand{};
    wild.eq.bands[band].enabled = 1;
    wild.eq.bands[band].type = FEQ_FILTER_PK;
    wild.eq.bands[band].frequency = 1000.0;
    wild.eq.bands[band].gain_db = 24.0;
    wild.eq.bands[band].quality = 1.0;
  }
  bool finite = true;
  Player player(wild);
  player.play(3.0, finite);
  size_t loud = 0;
  for (size_t block = 0; block < 500; ++block) {
    if (player.play(0.01, finite) > 1e-6) ++loud;
  }
  std::printf("  a rack that cannot play: %zu of 500 blocks loud\n", loud);
  check(finite, "nothing but numbers leaves the rack");
  check(loud < 50, "it rests between two tries");
}

}  // namespace

int main() {
  std::printf("a broken sample\n");
  one_that_comes_in("NaN", std::numeric_limits<float>::quiet_NaN());
  one_that_comes_in("infinity", std::numeric_limits<float>::infinity());
  // Past any sound and still a number: a stage that lifts it makes it none.
  one_that_comes_in("a sample no sound is", 3.0e38f);
  one_the_rack_makes("Punch on", everything());
  FeqChainSettings without_punch = everything();
  without_punch.bass_punch.enabled = 0;
  one_the_rack_makes("Punch off", without_punch);
  FeqChainSettings with_dynamic = without_punch;
  with_dynamic.eq.band_count = 1;
  with_dynamic.eq.bands[0] = FeqChainEqBand{};
  with_dynamic.eq.bands[0].enabled = 1;
  with_dynamic.eq.bands[0].type = FEQ_FILTER_PK;
  with_dynamic.eq.bands[0].frequency = 220.0;
  with_dynamic.eq.bands[0].gain_db = 6.0;
  with_dynamic.eq.bands[0].quality = 1.0;
  with_dynamic.eq.bands[0].dynamic = 1;
  with_dynamic.eq.bands[0].threshold_db = -30.0;
  one_the_rack_makes("a dynamic band", with_dynamic);
  a_rack_that_cannot_play_rests();
  return feq_test::finish();
}
