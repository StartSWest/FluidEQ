/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The knob EQ (`knob_eq.h`), held to how it starts and changes: a texture
 * that opens, and one that is changed, as clean as it is once settled, and
 * an edit that never steps, handed from one stage to the next or made on a
 * stage that goes on playing. What it sounds like is `knob_eq_test.cpp`.
 *
 * Every check that finds nothing stands beside one that must find
 * something: the same edit spliced with nothing between the two steps.
 */

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <vector>

#include "dsp_test_support.h"
#include "fluideq/knob_eq.h"
#include "knob_eq_test_support.h"

namespace {

using feq_test::check;
using namespace feq_knob_eq_test;

/** The most the stage adds to what it was given, over a stretch. */
double most_added(const std::vector<float>& wet, const std::vector<float>& dry,
                  size_t from, size_t to) {
  double worst = 0.0;
  for (size_t i = from; i < to; ++i) {
    worst = std::max(worst, std::fabs(static_cast<double>(wet[i]) - dry[i]));
  }
  return worst;
}

/**
 * The first sample of a texture is as clean as the thousandth, on a stage
 * that has never played and across a change of texture: what is added
 * anywhere is of the size of what is added once it has settled. A tone that
 * opens on its crest, and a handover on a crest, where one sample is next to
 * the one before it: the curve's mean between two samples is a difference
 * over that step, and a memory that is not this curve's is at its loudest
 * there.
 */
void starts_and_changes_clean(double rate) {
  const size_t total = static_cast<size_t>(rate);
  // A tone that opens on its crest, so its first sample is not rest.
  const auto crested = [&](double hz) {
    std::vector<float> samples(total);
    for (size_t i = 0; i < total; ++i) {
      samples[i] = static_cast<float>(
          0.25 * std::cos(2.0 * kPi * hz * static_cast<double>(i) / rate));
    }
    return samples;
  };
  for (int voice = 0; voice < FEQ_KNOB_EQ_VOICES; ++voice) {
    // Inside the band this voice bends: a tone outside it adds next to
    // nothing once settled, and its opening edge, which is every frequency
    // at once, would be measured against that.
    const std::vector<float> dry = crested(tone_of(voice) * 0.997);
    const Channels wet = render(rate, with_texture(voice, 1.0), {dry});
    const double settled = most_added(wet[0], dry, total / 2, total);
    const double opening = most_added(wet[0], dry, 0, total / 2);
    std::printf("  voice %d: adds %.5f settled, %.5f while it opens\n", voice,
                settled, opening);
    check(settled > 1e-5, "control: the texture adds something");
    // A bend that is not the same both ways also leaves an offset, taken
    // off over its first hundredths of a second: twice the settled size.
    check(opening <= settled * 4.0, "a texture opens without a click");

    // And after a reset, which is how every new passage starts: the
    // channel's memory is put back to rest, where each curve must start.
    FeqKnobEq* stage = feq_knob_eq_create(rate, 1);
    const FeqKnobEqSettings on = with_texture(voice, 1.0);
    feq_knob_eq_configure(stage, &on);
    Channels again{dry};
    play(stage, again, 0, total / 2);
    feq_knob_eq_reset(stage);
    again[0] = dry;
    play(stage, again, 0, total);
    check(most_added(again[0], dry, 0, total / 2) <= settled * 4.0,
          "nor is there one after a reset");
    feq_knob_eq_destroy(stage);
  }

  // The block edge nearest a crest, in the middle half of the second.
  const std::vector<float> dry = crested(997.0);
  size_t boundary = (total / 4 / kBlock) * kBlock;
  double best = 0.0;
  for (size_t at = boundary; at < 3 * total / 4; at += kBlock) {
    if (std::fabs(dry[at]) > best) {
      best = std::fabs(dry[at]);
      boundary = at;
    }
  }
  check(best > 0.24, "control: the handover stands on a crest");
  // From each texture to the next, as the engine hands an edit over.
  for (int voice = 0; voice < FEQ_KNOB_EQ_VOICES; ++voice) {
    const int next = (voice + 1) % FEQ_KNOB_EQ_VOICES;
    const FeqKnobEqSettings before = with_texture(voice, 1.0);
    const FeqKnobEqSettings after = with_texture(next, 1.0);
    FeqKnobEq* first = feq_knob_eq_create(rate, 1);
    feq_knob_eq_configure(first, &before);
    Channels wet{dry};
    play(first, wet, 0, boundary);
    FeqKnobEq* second = feq_knob_eq_create(rate, 1);
    feq_knob_eq_configure(second, &after);
    feq_knob_eq_transfer(second, first);
    play(second, wet, boundary, total);
    const Channels old_alone = render(rate, before, {dry});
    const Channels new_alone = render(rate, after, {dry});
    const double either =
        std::max(most_added(old_alone[0], dry, total / 2, total),
                 most_added(new_alone[0], dry, total / 2, total));
    const double crossing = most_added(wet[0], dry, boundary, total);
    std::printf("  voice %d to %d: adds %.5f crossing, %.5f either side\n",
                voice, next, crossing, either);
    check(crossing <= either * 4.0, "a change of texture has no click");
    feq_knob_eq_destroy(first);
    feq_knob_eq_destroy(second);

    // And on a stage that goes on playing through the change.
    FeqKnobEq* live = feq_knob_eq_create(rate, 1);
    feq_knob_eq_configure(live, &before);
    Channels turned{dry};
    play(live, turned, 0, boundary);
    feq_knob_eq_configure(live, &after);
    play(live, turned, boundary, total);
    const double turning = most_added(turned[0], dry, boundary, total);
    check(turning <= either * 4.0,
          "nor has one made on a stage that is playing");
    feq_knob_eq_destroy(live);
  }
}
void a_change_never_steps(double rate) {
  // A low tone, loud, with the boundary where it stands highest: a jump
  // there is as large as a jump can be. 97 Hz, so that no rate here puts
  // every block edge on the same point of the wave.
  const double hz = 97.0;
  const size_t total = static_cast<size_t>(rate * 0.8);
  const std::vector<float> dry = tone(rate, hz, -12.0, 0.8);
  const size_t middle = (total / 2 / kBlock) * kBlock;
  size_t boundary = middle;
  // To the block edge nearest a crest.
  double best = 0.0;
  for (size_t at = middle; at < middle + 24 * kBlock; at += kBlock) {
    if (std::fabs(dry[at]) > best) {
      best = std::fabs(dry[at]);
      boundary = at;
    }
  }
  check(best > 0.2, "control: the boundary stands near a crest");
  const FeqKnobEqSettings up = with_band(0, 12.0, 200.0, 0.0);
  const FeqKnobEqSettings down = with_band(0, -12.0, 200.0, 0.0);

  // As the engine hands over: a stage built for the edit takes over from
  // the one that was playing.
  FeqKnobEq* first = feq_knob_eq_create(rate, 1);
  feq_knob_eq_configure(first, &up);
  Channels handed{dry};
  play(first, handed, 0, boundary);
  FeqKnobEq* second = feq_knob_eq_create(rate, 1);
  feq_knob_eq_configure(second, &down);
  feq_knob_eq_transfer(second, first);
  play(second, handed, boundary, total);

  // The control: the same two settings, spliced with nothing between them.
  Channels spliced{dry};
  FeqKnobEq* before = feq_knob_eq_create(rate, 1);
  feq_knob_eq_configure(before, &up);
  play(before, spliced, 0, boundary);
  FeqKnobEq* after = feq_knob_eq_create(rate, 1);
  feq_knob_eq_configure(after, &down);
  play(after, spliced, boundary, total);

  const size_t window = static_cast<size_t>(rate * 0.04);
  const double steady = max_step(handed[0], boundary / 2, boundary);
  const double faded = max_step(handed[0], boundary, boundary + window);
  const double cut = max_step(spliced[0], boundary, boundary + window);
  std::printf("  a +12 to -12 dB edit: steps of %.5f steady, %.5f handed "
              "over, %.5f spliced\n",
              steady, faded, cut);
  // The crossing has a slope of its own, on top of the tone's: a quarter
  // more than the steady tone's largest step is the most the two can make.
  check(faded <= steady * 1.25, "a turned knob never steps");
  check(cut > steady * 3.0, "control: the same edit spliced does");

  // And an edit that changes nothing here changes nothing at all.
  Channels through{dry};
  FeqKnobEq* whole = feq_knob_eq_create(rate, 1);
  feq_knob_eq_configure(whole, &up);
  play(whole, through, 0, total);
  Channels same{dry};
  FeqKnobEq* one = feq_knob_eq_create(rate, 1);
  feq_knob_eq_configure(one, &up);
  play(one, same, 0, boundary);
  FeqKnobEq* other = feq_knob_eq_create(rate, 1);
  feq_knob_eq_configure(other, &up);
  feq_knob_eq_transfer(other, one);
  play(other, same, boundary, total);
  check(max_difference(same[0], through[0]) == 0.0,
        "a handover with the same settings is the same sound, bit for bit");

  // Switched off, it plays out into the dry sound and then is the dry sound.
  FeqKnobEqSettings off = up;
  off.enabled = 0;
  Channels closing{dry};
  FeqKnobEq* live = feq_knob_eq_create(rate, 1);
  feq_knob_eq_configure(live, &up);
  play(live, closing, 0, boundary);
  feq_knob_eq_configure(live, &off);
  play(live, closing, boundary, total);
  check(max_step(closing[0], boundary, boundary + window) <= steady * 1.25,
        "switching it off never steps");
  bool is_dry = true;
  for (size_t i = boundary + window; i < total; ++i) {
    is_dry = is_dry && closing[0][i] == dry[i];
  }
  check(is_dry, "and once it has played out it is the input, bit for bit");

  for (FeqKnobEq* stage : {first, second, before, after, whole, one, other,
                           live}) {
    feq_knob_eq_destroy(stage);
  }
}
/**
 * Isolate switched on is an edit like any other: handed over, it crosses in
 * and does not step, though the sound it crosses to is another sound.
 */
void isolate_crosses_over(double rate) {
  const double hz = 97.0;
  const size_t total = static_cast<size_t>(rate * 0.8);
  const std::vector<float> dry = tone(rate, hz, -12.0, 0.8);
  const size_t middle = (total / 2 / kBlock) * kBlock;
  size_t boundary = middle;
  double best = 0.0;
  for (size_t at = middle; at < middle + 24 * kBlock; at += kBlock) {
    if (std::fabs(dry[at]) > best) {
      best = std::fabs(dry[at]);
      boundary = at;
    }
  }
  const FeqKnobEqSettings whole = with_band(0, 12.0, 200.0, 0.0);
  FeqKnobEqSettings isolated = whole;
  isolated.isolate = 1;

  FeqKnobEq* first = feq_knob_eq_create(rate, 1);
  feq_knob_eq_configure(first, &whole);
  Channels handed{dry};
  play(first, handed, 0, boundary);
  FeqKnobEq* second = feq_knob_eq_create(rate, 1);
  feq_knob_eq_configure(second, &isolated);
  feq_knob_eq_transfer(second, first);
  play(second, handed, boundary, total);

  // The control: the same switch with nothing carried and nothing crossed.
  Channels spliced{dry};
  FeqKnobEq* before = feq_knob_eq_create(rate, 1);
  feq_knob_eq_configure(before, &whole);
  play(before, spliced, 0, boundary);
  FeqKnobEq* after = feq_knob_eq_create(rate, 1);
  feq_knob_eq_configure(after, &isolated);
  play(after, spliced, boundary, total);

  const size_t window = static_cast<size_t>(rate * 0.04);
  const double steady = max_step(handed[0], boundary / 2, boundary);
  const double crossing = max_step(handed[0], boundary, boundary + window);
  const double cut = max_step(spliced[0], boundary, boundary + window);
  std::printf("  Isolate switched on: steps of %.5f steady, %.5f handed over, "
              "%.5f spliced\n",
              steady, crossing, cut);
  check(crossing <= steady * 1.25, "switching Isolate on never steps");
  check(cut > steady * 3.0, "control: the same switch spliced does");
  // And it has arrived: the end is the isolated sound, not the whole one.
  const Channels alone = render(rate, isolated, {dry});
  const Channels full = render(rate, whole, {dry});
  double apart = 0.0;
  double from_whole = 0.0;
  for (size_t i = total - kBlock; i < total; ++i) {
    apart = std::max(
        apart, std::fabs(static_cast<double>(handed[0][i]) - alone[0][i]));
    from_whole = std::max(
        from_whole, std::fabs(static_cast<double>(handed[0][i]) - full[0][i]));
  }
  check(apart < 1e-4, "and ends as the isolated sound");
  check(from_whole > 0.05, "control: which is not the whole sound");

  for (FeqKnobEq* stage : {first, second, before, after}) {
    feq_knob_eq_destroy(stage);
  }
}

}  // namespace

int main() {
  // Every rate a shared-mode output runs at (`engine-native.md`).
  for (const double rate : {44100.0, 48000.0, 88200.0, 96000.0, 176400.0,
                            192000.0, 352800.0, 384000.0}) {
    std::printf("rate %.1f kHz\n", rate / 1000.0);
    starts_and_changes_clean(rate);
    a_change_never_steps(rate);
    isolate_crosses_over(rate);
  }
  return feq_test::finish();
}
