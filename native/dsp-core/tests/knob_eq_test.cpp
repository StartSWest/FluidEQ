/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The knob EQ (`knob_eq.h`), held to what it says of its sound: the input
 * exactly while it has nothing to do, each range's gain where its knobs put
 * it at every rate an output runs at, and a texture that adds harmonics and
 * nothing of the sound it was given. How it starts and changes is
 * `knob_eq_change_test.cpp`.
 *
 * Every check that finds nothing stands beside one that must find
 * something: a null with no control passes on a stage that does nothing.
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

/** How a tone's own level changes through `settings`, dB. */
double change_db(double rate, const FeqKnobEqSettings& settings, double hz,
                 double dbfs = -18.0) {
  // Long enough for the lowest tone here to settle and be read.
  const std::vector<float> dry = tone(rate, hz, dbfs, 1.0);
  const Channels wet = render(rate, settings, {dry});
  return part_db(wet[0], rate, hz) - part_db(dry, rate, hz);
}

void exact_when_idle(double rate) {
  const Channels input{tone(rate, 1000.0, -12.0, 0.5),
                       tone(rate, 220.0, -18.0, 0.5)};
  FeqKnobEqSettings off = with_band(0, 6.0, 80.0, 0.2);
  off.enabled = 0;
  off.texture = 1.0;
  const Channels bypassed = render(rate, off, input);
  check(max_difference(bypassed[0], input[0]) == 0.0 &&
            max_difference(bypassed[1], input[1]) == 0.0,
        "switched off it is the input, bit for bit");
  const Channels flat = render(rate, neutral(), input);
  check(max_difference(flat[0], input[0]) == 0.0 &&
            max_difference(flat[1], input[1]) == 0.0,
        "on, flat and clean it is the input, bit for bit");
  const Channels lifted = render(rate, with_band(0, 6.0, 80.0, 0.2), input);
  check(max_difference(lifted[1], input[1]) > 0.01,
        "control: a lifted bass is not the input");
}

void gains_land(double rate) {
  // A bell at each range's frequency is the gain asked for, there.
  const double bass = change_db(rate, with_band(0, 6.0, 100.0, 1.0), 100.0);
  const double mid = change_db(rate, with_band(1, -6.0, 1000.0, 0.5), 1000.0);
  const double treble = change_db(rate, with_band(2, 6.0, 8000.0, 1.0), 8000.0);
  std::printf("  bells: bass %+.2f, mid %+.2f, treble %+.2f dB\n", bass, mid,
              treble);
  check(std::fabs(bass - 6.0) < 0.4, "a bass bell is its gain at its frequency");
  check(std::fabs(mid + 6.0) < 0.4, "a mid cut is its gain at its frequency");
  check(std::fabs(treble - 6.0) < 0.7,
        "a treble bell is its gain at its frequency, at this rate too");

  // A shelf lifts the whole end, and half of it at its corner.
  const double floor = change_db(rate, with_band(0, 6.0, 200.0, 0.0), 40.0);
  const double corner = change_db(rate, with_band(0, 6.0, 200.0, 0.0), 200.0);
  const double above = change_db(rate, with_band(0, 6.0, 200.0, 0.0), 3000.0);
  std::printf("  bass shelf: %+.2f under it, %+.2f at it, %+.2f far over\n",
              floor, corner, above);
  check(std::fabs(floor - 6.0) < 0.6, "a bass shelf lifts the whole bass");
  check(corner > 2.0 && corner < 4.5, "and half of it at its corner");
  check(std::fabs(above) < 0.3, "and leaves the rest alone");

  // The treble's shelf is the top end, and only that. Two octaves over its
  // corner where the rate has them.
  const FeqKnobEqSettings air = with_band(2, 6.0, 4000.0, 0.0);
  const double top = change_db(rate, air, std::min(16000.0, 0.4 * rate));
  const double under = change_db(rate, air, 300.0);
  std::printf("  treble shelf: %+.2f over it, %+.2f far under\n", top, under);
  check(top > 5.0 && top < 6.5, "a treble shelf lifts the top end");
  check(std::fabs(under) < 0.3, "and leaves the rest alone, treble");

  // Focus in the middle is width: an octave off, the wide bell is still up.
  const double wide = change_db(rate, with_band(1, 6.0, 1000.0, 0.0), 2000.0);
  const double narrow = change_db(rate, with_band(1, 6.0, 1000.0, 1.0), 2000.0);
  std::printf("  mid, an octave off: wide %+.2f, narrow %+.2f dB\n", wide,
              narrow);
  check(wide > narrow + 2.0, "Focus narrows the middle's bell");
}
void texture_adds_harmonics(double rate) {
  for (int voice = 0; voice < FEQ_KNOB_EQ_VOICES; ++voice) {
    const double hz = tone_of(voice);
    if (3.0 * hz > 0.45 * rate) {
      continue;
    }
    const std::vector<float> dry = tone(rate, hz, -12.0, 1.0);
    const Channels wet = render(rate, with_texture(voice, 1.0), {dry});
    const Channels clean = render(rate, with_texture(voice, 0.0), {dry});
    const double base = part_db(wet[0], rate, hz);
    const double second = part_db(wet[0], rate, 2.0 * hz) - base;
    const double third = part_db(wet[0], rate, 3.0 * hz) - base;
    const double moved = base - part_db(dry, rate, hz);
    std::printf("  voice %d: 2nd %.1f, 3rd %.1f dB under, tone moved %+.3f\n",
                voice, second, third, moved);
    const bool triode = voice == FEQ_KNOB_EQ_VALVE ||
                        voice == FEQ_KNOB_EQ_IRON || voice == FEQ_KNOB_EQ_SILK;
    // A loud tone inside the voice's own band, at the full turn, which is an
    // effect: Silk's reach (`knob_eq_bend.h`) takes its second to about
    // -14 dB at the highest rates, where nothing rounds it off.
    const double loudest = std::max(second, third);
    check(loudest > -70.0 && loudest < -12.0,
          "its harmonics are there, and under the tone");
    if (triode) {
      check(second > third, "a triode's second harmonic leads");
    } else {
      check(third > second + 20.0, "a symmetric bend adds odd harmonics only");
    }
    // A bend takes a little off a loud tone; never as much as a decibel.
    check(std::fabs(moved) < 1.0, "and the tone itself stays within a decibel");
    // The knob is how much: at half, half of it, 6 dB under.
    const Channels half = render(rate, with_texture(voice, 0.5), {dry});
    const double lead_hz = (second > third ? 2.0 : 3.0) * hz;
    const double halved =
        part_db(wet[0], rate, lead_hz) - part_db(half[0], rate, lead_hz);
    check(std::fabs(halved - 6.02) < 0.3, "half the texture is half of it");
    // Half is the most a tuning turns it (the sound chat's brief).
    check(part_db(half[0], rate, lead_hz) - part_db(half[0], rate, hz) < -18.0,
          "at a tuning's most, still a colour of the tone");
    // Control: with Texture at none there is nothing there to find.
    check(part_db(clean[0], rate, 2.0 * hz) < -120.0 &&
              part_db(clean[0], rate, 3.0 * hz) < -120.0,
          "control: no texture, no harmonics");

    // A quiet sound is below every bend: it comes out as it went in.
    const std::vector<float> quiet = tone(rate, hz, -60.0, 0.5);
    const Channels through = render(rate, with_texture(voice, 1.0), {quiet});
    check(std::fabs(part_db(through[0], rate, hz) -
                    part_db(quiet, rate, hz)) < 0.01,
          "a quiet sound passes unchanged");
  }
}
void leaves_no_offset(double rate) {
  for (const int voice :
       {FEQ_KNOB_EQ_VALVE, FEQ_KNOB_EQ_IRON, FEQ_KNOB_EQ_SILK}) {
    const std::vector<float> dry = tone(rate, tone_of(voice), -6.0, 1.0);
    const Channels wet = render(rate, with_texture(voice, 1.0), {dry});
    // Control: the bend is at work, so there was an offset to take off.
    check(max_difference(wet[0], dry) > 1e-4,
          "control: the texture is at work on this tone");
    double sum = 0.0;
    const size_t from = wet[0].size() / 2;
    for (size_t i = from; i < wet[0].size(); ++i) {
      sum += wet[0][i];
    }
    const double mean = sum / static_cast<double>(wet[0].size() - from);
    check(std::fabs(mean) < 1e-4, "a bend that is not the same both ways "
                                  "leaves no standing offset");
  }
}

void keeps_its_level(double rate) {
  feq_test::Noise noise{20261211u};
  std::vector<float> dry(static_cast<size_t>(rate));
  // About -18 dBFS: where levelled music plays.
  for (float& sample : dry) {
    sample = static_cast<float>(noise.next() * 0.22);
  }
  for (int voice = 0; voice < FEQ_KNOB_EQ_VOICES; ++voice) {
    const Channels wet = render(rate, with_texture(voice, 1.0), {dry});
    const double moved = rms_db(wet[0]) - rms_db(dry);
    std::printf("  voice %d at full: level moved %+.3f dB\n", voice, moved);
    check(std::fabs(moved) < 0.5, "a texture colours, it does not turn it up");
  }
}

/**
 * The same turn is heard about as much in every voice. Silk was not heard at
 * any amount a tuning uses, and Transistor hardly: on this noise, at 0.3,
 * they added 11.8 and 11.1 dB less than Valve before each voice had a reach.
 * Pink noise at about -18 dBFS stands in for music: what each voice is given
 * falls off upward as a mix's spectrum does.
 */
void same_turn_heard_alike(double rate) {
  feq_test::Noise noise{20261213u};
  // Paul Kellet's pink filter over white noise.
  double b[7] = {};
  std::vector<float> dry(static_cast<size_t>(2.0 * rate));
  for (float& sample : dry) {
    const double white = noise.next();
    b[0] = 0.99886 * b[0] + white * 0.0555179;
    b[1] = 0.99332 * b[1] + white * 0.0750759;
    b[2] = 0.96900 * b[2] + white * 0.1538520;
    b[3] = 0.86650 * b[3] + white * 0.3104856;
    b[4] = 0.55000 * b[4] + white * 0.5329522;
    b[5] = -0.7616 * b[5] - white * 0.0168980;
    const double pink = b[0] + b[1] + b[2] + b[3] + b[4] + b[5] + b[6] +
                        white * 0.5362;
    b[6] = white * 0.115926;
    sample = static_cast<float>(pink);
  }
  const double scale = 0.126 / std::pow(10.0, rms_db(dry) / 20.0);
  for (float& sample : dry) {
    sample = static_cast<float>(sample * scale);
  }
  double added[FEQ_KNOB_EQ_VOICES] = {};
  for (int voice = 0; voice < FEQ_KNOB_EQ_VOICES; ++voice) {
    const Channels wet = render(rate, with_texture(voice, 0.3), {dry});
    std::vector<float> made(dry.size());
    for (size_t i = 0; i < dry.size(); ++i) {
      made[i] = wet[0][i] - dry[i];
    }
    added[voice] = rms_db(made) - rms_db(dry);
    std::printf("  voice %d at 0.3: adds %.1f dB\n", voice, added[voice]);
  }
  // Control: the measure finds a texture at work.
  check(added[FEQ_KNOB_EQ_VALVE] > -60.0, "control: Valve adds something here");
  for (int voice = 0; voice < FEQ_KNOB_EQ_VOICES; ++voice) {
    check(std::fabs(added[voice] - added[FEQ_KNOB_EQ_VALVE]) < 9.0,
          "every voice is heard about as much as Valve at the same turn");
  }
}

void spares_the_lfe(double rate) {
  const std::vector<float> dry = tone(rate, 80.0, -6.0, 0.5);
  FeqKnobEqSettings coloured = with_band(0, 4.0, 80.0, 0.3);
  coloured.voice = FEQ_KNOB_EQ_IRON;
  coloured.texture = 1.0;
  FeqKnobEqSettings plain = coloured;
  plain.texture = 0.0;
  const Channels wet = render(rate, coloured, {dry, dry}, 1);
  const Channels eq_only = render(rate, plain, {dry, dry});
  check(max_difference(wet[1], eq_only[1]) == 0.0,
        "the subwoofer's channel is equalised and not textured");
  check(max_difference(wet[0], eq_only[0]) > 1e-4,
        "control: the channel beside it is textured");
}
/**
 * Isolated, it is what it changes and nothing else: put back on the sound
 * it was given, that is the stage's own output.
 */
void isolate_is_what_it_changes(double rate) {
  const std::vector<float> dry = tone(rate, 1000.0, -12.0, 0.5);
  FeqKnobEqSettings shaped = with_band(1, 6.0, 1000.0, 0.5);
  shaped.voice = FEQ_KNOB_EQ_TAPE;
  shaped.texture = 0.8;
  FeqKnobEqSettings isolated = shaped;
  isolated.isolate = 1;
  const Channels whole = render(rate, shaped, {dry});
  const Channels part = render(rate, isolated, {dry});
  double worst = 0.0;
  for (size_t i = 0; i < dry.size(); ++i) {
    worst = std::max(
        worst, std::fabs(static_cast<double>(part[0][i]) + dry[i] - whole[0][i]));
  }
  std::printf("  isolated plus the input against the whole: %.2e apart\n",
              worst);
  check(worst < 1e-6, "Isolate is the stage's output less its input");
  check(max_difference(part[0], whole[0]) > 0.1,
        "control: isolated is not the whole sound");
  // Twice the tone is the tone again on top of itself: a clean bell that
  // doubles it, isolated, is the tone it added, at the tone's own level.
  FeqKnobEqSettings doubled = with_band(1, 20.0 * std::log10(2.0), 1000.0, 0.5);
  doubled.isolate = 1;
  const Channels added = render(rate, doubled, {dry});
  check(std::fabs(part_db(added[0], rate, 1000.0) -
                  part_db(dry, rate, 1000.0)) < 0.1,
        "a boost that doubles a tone, isolated, is that tone");
  // And a cut, isolated, is what it took away: the tone the other way up.
  FeqKnobEqSettings halved = with_band(1, -20.0 * std::log10(2.0), 1000.0, 0.5);
  halved.isolate = 1;
  const Channels taken = render(rate, halved, {dry});
  check(std::fabs(part_db(taken[0], rate, 1000.0) -
                  (part_db(dry, rate, 1000.0) - 6.02)) < 0.1,
        "a cut that halves a tone, isolated, is the half it took");

  // Flat and clean it changes nothing, so nothing is heard.
  FeqKnobEqSettings nothing = neutral();
  nothing.isolate = 1;
  const Channels silent = render(rate, nothing, {dry});
  bool is_silent = true;
  for (const float sample : silent[0]) {
    is_silent = is_silent && sample == 0.0f;
  }
  check(is_silent, "isolated, a flat and clean stage is silence");

  // And off, Isolate is nothing: the input, bit for bit.
  FeqKnobEqSettings off = isolated;
  off.enabled = 0;
  const Channels bypassed = render(rate, off, {dry});
  check(max_difference(bypassed[0], dry) == 0.0,
        "switched off, Isolate does nothing");
}

}  // namespace

int main() {
  // Every rate a shared-mode output runs at (`engine-native.md`).
  for (const double rate : {44100.0, 48000.0, 88200.0, 96000.0, 176400.0,
                            192000.0, 352800.0, 384000.0}) {
    std::printf("rate %.1f kHz\n", rate / 1000.0);
    exact_when_idle(rate);
    gains_land(rate);
    texture_adds_harmonics(rate);
    leaves_no_offset(rate);
    keeps_its_level(rate);
    same_turn_heard_alike(rate);
    spares_the_lfe(rate);
    isolate_is_what_it_changes(rate);
  }
  return feq_test::finish();
}
