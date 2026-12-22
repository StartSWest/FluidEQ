/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

// Dialogue (`dialogue.h`) against film-like scenes at the eight shared-mode
// rates, each case beside the control that would fail it: the stage off, or
// the dial that does the work at zero.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <utility>
#include <vector>

#include "fluideq/chain.h"
#include "fluideq/dialogue.h"
#include "fluideq/loudness.h"
#include "dsp_test_support.h"

namespace {

using feq_test::check;
using feq_test::kPi;

constexpr double kRates[] = {44100.0, 48000.0, 88200.0, 96000.0,
                             176400.0, 192000.0, 352800.0, 384000.0};

struct Planes {
  std::vector<std::vector<float>> ch;
  size_t frames() const { return ch[0].size(); }
};

Planes silence(size_t channels, size_t frames) {
  Planes p;
  p.ch.assign(channels, std::vector<float>(frames, 0.0f));
  return p;
}

/**
 * A voice: a 140 Hz buzz with its harmonics to 3.5 kHz shaped by three
 * formants, in syllables (180 ms on, 70 ms between, a 600 ms gap every
 * eighth) — the centre's band moves at the rate of speech, as a voice's does.
 */
double voice_at(double t) {
  const double syllable = std::fmod(t, 2.0);
  const double in_word = std::fmod(syllable, 0.25);
  double envelope = in_word < 0.18 ? std::sin(kPi * in_word / 0.18) : 0.0;
  if (syllable > 1.4) envelope = 0.0;
  const double f0 = 140.0 * (1.0 + 0.03 * std::sin(2.0 * kPi * 0.7 * t));
  double sum = 0.0;
  for (int h = 1; f0 * h < 3500.0; ++h) {
    const double f = f0 * h;
    const double formants = std::exp(-std::pow((f - 500.0) / 250.0, 2)) +
                            0.7 * std::exp(-std::pow((f - 1500.0) / 400.0, 2)) +
                            0.5 * std::exp(-std::pow((f - 2500.0) / 500.0, 2)) +
                            0.08;
    sum += formants * std::sin(2.0 * kPi * f0 * h * t + 0.37 * h);
  }
  return 0.06 * envelope * sum;
}

/** Wide music: a held chord different at each ear, and pink noise. */
struct Bed {
  feq_test::Pink left;
  feq_test::Pink right{feq_test::Noise{97531u}, 0.0, 0.0, 0.0};
  double at(double t, int ear) {
    const double phase = ear == 0 ? 0.0 : 1.9;
    const double chord = std::sin(2.0 * kPi * 220.0 * t + phase) +
                         std::sin(2.0 * kPi * 277.2 * t + 2.0 * phase) +
                         std::sin(2.0 * kPi * 329.6 * t + 3.0 * phase);
    return 0.012 * chord + 0.01 * (ear == 0 ? left.next() : right.next());
  }
};

/** A blast: a boom and a broadband burst, centred and wide, falling away. */
struct Blast {
  feq_test::Pink noise{feq_test::Noise{1234567u}, 0.0, 0.0, 0.0};
  feq_test::Pink other{feq_test::Noise{7654321u}, 0.0, 0.0, 0.0};
  double at(double t, int ear) {
    if (t < 0.0 || t > 2.0) return 0.0;
    const double fall = std::exp(-1.5 * t) * std::min(1.0, t / 0.005);
    const double boom = std::sin(2.0 * kPi * 45.0 * t);
    const double burst = 0.5 * noise.next() + 0.5 * (ear == 0 ? other.next() : -other.next());
    return 0.45 * fall * (0.6 * boom + burst);
  }
};

FeqDialogueSettings on(double clarity, double guard) {
  FeqDialogueSettings s{};
  feq_dialogue_settings_defaults(&s);
  s.enabled = 1;
  s.clarity = clarity;
  s.guard = guard;
  return s;
}

/** Through the stage a 10 ms block at a time; the stage is left for reports. */
FeqDialogue* run(Planes& p, double rate, const FeqDialogueSettings& s,
                 int centre = -1, int lfe = -1) {
  const auto block = static_cast<uint32_t>(std::lround(rate * 0.01));
  FeqDialogue* d =
      feq_dialogue_create(rate, static_cast<uint32_t>(p.ch.size()), block);
  feq_dialogue_configure(d, &s);
  feq_dialogue_set_centre(d, centre);
  feq_dialogue_set_lfe(d, lfe);
  std::vector<float*> planes(p.ch.size());
  for (size_t at = 0; at + block <= p.frames(); at += block) {
    for (size_t c = 0; c < p.ch.size(); ++c) planes[c] = p.ch[c].data() + at;
    feq_dialogue_process(d, planes.data(), block);
  }
  return d;
}

/** K-weighted mean square of channels, over [from, to) seconds, dB. */
double level_db(const Planes& p, double rate, double from, double to,
                const std::vector<size_t>& channels) {
  const FeqBiquadCoefficients s = feq_k_weighting_shelf(rate);
  const FeqBiquadCoefficients h = feq_k_weighting_highpass(rate);
  double total = 0.0;
  size_t count = 0;
  for (size_t c : channels) {
    double s1 = 0, s2 = 0, h1 = 0, h2 = 0;
    const size_t a = static_cast<size_t>(from * rate);
    const size_t b = std::min(p.frames(), static_cast<size_t>(to * rate));
    for (size_t i = 0; i < b; ++i) {
      const double x = p.ch[c][i];
      const double y = s.b0 * x + s1;
      s1 = s.b1 * x - s.a1 * y + s2;
      s2 = s.b2 * x - s.a2 * y;
      const double z = h.b0 * y + h1;
      h1 = h.b1 * y - h.a1 * z + h2;
      h2 = h.b2 * y - h.a2 * z;
      if (i >= a) {
        total += z * z;
        ++count;
      }
    }
  }
  return 10.0 * std::log10(total / static_cast<double>(count) + 1e-24);
}

/** The side's mean square over [from, to) seconds, dB. */
double side_db(const Planes& p, double rate, double from, double to) {
  double total = 0.0;
  const size_t a = static_cast<size_t>(from * rate);
  const size_t b = static_cast<size_t>(to * rate);
  for (size_t i = a; i < b; ++i) {
    const double side = 0.5 * (p.ch[0][i] - p.ch[1][i]);
    total += side * side;
  }
  return 10.0 * std::log10(total / static_cast<double>(b - a) + 1e-24);
}

void off_is_the_input(double rate) {
  const auto frames = static_cast<size_t>(rate * 4.0);
  Planes in = silence(2, frames);
  Bed bed;
  for (size_t i = 0; i < frames; ++i) {
    const double t = i / rate;
    in.ch[0][i] = static_cast<float>(voice_at(t) + bed.at(t, 0));
    in.ch[1][i] = static_cast<float>(voice_at(t) + bed.at(t, 1));
  }
  Planes out = in;
  FeqDialogueSettings s = on(1.0, 1.0);
  s.enabled = 0;
  feq_dialogue_destroy(run(out, rate, s));
  check(out.ch == in.ch, "off: the input to the bit");
}

/** A voice, then a blast with nobody speaking: held near the voice. */
void a_blast_is_held(double rate) {
  const auto frames = static_cast<size_t>(rate * 12.0);
  Planes in = silence(2, frames);
  Blast blast;
  for (size_t i = 0; i < frames; ++i) {
    const double t = i / rate;
    const double v = t < 8.0 ? voice_at(t) : 0.0;
    in.ch[0][i] = static_cast<float>(v + blast.at(t - 9.0, 0));
    in.ch[1][i] = static_cast<float>(v + blast.at(t - 9.0, 1));
  }
  Planes held = in;
  FeqDialogue* d = run(held, rate, on(0.6, 0.8));
  FeqDialogueReport report{};
  feq_dialogue_block_report(d, &report);
  feq_dialogue_destroy(d);
  const double voice = level_db(in, rate, 2.0, 8.0, {0, 1});
  const double blast_in = level_db(in, rate, 9.0, 10.0, {0, 1});
  const double blast_out = level_db(held, rate, 9.0, 10.0, {0, 1});
  const double voice_out = level_db(held, rate, 2.0, 8.0, {0, 1});
  std::printf("  %.0f Hz: voice %.1f dB, blast %.1f -> %.1f dB, anchor %.1f\n",
              rate, voice, blast_in, blast_out, report.anchor_db);
  check(blast_in - voice > 13.0, "control: the blast stands 13 dB over the voice");
  check(blast_out - voice < 9.0, "the blast is held within 9 dB of the voice");
  check(std::fabs(voice_out - voice) < 2.0, "the voice before it keeps its level");
  check(report.anchor_db > -60.0, "the voice's level was learnt");
}

/** Wide music under a voice steps back while the voice speaks. */
void the_rest_makes_room(double rate) {
  const auto frames = static_cast<size_t>(rate * 10.0);
  Planes in = silence(2, frames);
  Bed bed;
  for (size_t i = 0; i < frames; ++i) {
    const double t = i / rate;
    in.ch[0][i] = static_cast<float>(voice_at(t) + bed.at(t, 0));
    in.ch[1][i] = static_cast<float>(voice_at(t) + bed.at(t, 1));
  }
  Planes clear = in;
  Planes none = in;
  feq_dialogue_destroy(run(clear, rate, on(1.0, 0.0)));
  feq_dialogue_destroy(run(none, rate, on(0.0, 0.0)));
  const double before = side_db(in, rate, 4.0, 5.4);
  const double room = before - side_db(clear, rate, 4.0, 5.4);
  const double control = before - side_db(none, rate, 4.0, 5.4);
  std::printf("  %.0f Hz: the side steps back %.2f dB (Clarity 0: %.2f)\n",
              rate, room, control);
  check(room > 4.0, "Clarity 1: the side steps back over 4 dB while a voice speaks");
  check(std::fabs(control) < 0.2, "control: Clarity 0 leaves it");
}

/** 5.1: the voice in the centre, a blast in the fronts and the LFE. */
void surround_keeps_the_centre(double rate) {
  const auto frames = static_cast<size_t>(rate * 12.0);
  Planes in = silence(6, frames);
  Blast blast;
  for (size_t i = 0; i < frames; ++i) {
    const double t = i / rate;
    in.ch[2][i] = static_cast<float>(voice_at(t));
    const double b0 = blast.at(t - 9.0, 0), b1 = blast.at(t - 9.0, 1);
    in.ch[0][i] = static_cast<float>(b0);
    in.ch[1][i] = static_cast<float>(b1);
    in.ch[3][i] = static_cast<float>(0.7 * (b0 + b1));
    in.ch[4][i] = static_cast<float>(0.5 * b0);
    in.ch[5][i] = static_cast<float>(0.5 * b1);
  }
  Planes out = in;
  feq_dialogue_destroy(run(out, rate, on(0.6, 0.8), 2, 3));
  const double lfe_in = level_db(in, rate, 9.0, 10.0, {3});
  const double lfe_out = level_db(out, rate, 9.0, 10.0, {3});
  const double fronts_in = level_db(in, rate, 9.0, 10.0, {0, 1});
  const double fronts_out = level_db(out, rate, 9.0, 10.0, {0, 1});
  const double voice_in = level_db(in, rate, 9.0, 10.0, {2});
  const double voice_out = level_db(out, rate, 9.0, 10.0, {2});
  std::printf("  %.0f Hz: fronts -%.1f dB, LFE -%.1f dB, centre's voice -%.1f dB\n",
              rate, fronts_in - fronts_out, lfe_in - lfe_out, voice_in - voice_out);
  check(fronts_in - fronts_out > 6.0, "the blast in the fronts is held");
  check(std::fabs((lfe_in - lfe_out) - (fronts_in - fronts_out)) < 0.5,
        "the LFE is held with them: one decision");
  check(std::fabs(voice_in - voice_out) < 0.1, "the voice in the centre is not");
}

/**
 * A stereo film on a 5.1 output: Windows puts it in the two fronts and the
 * centre stays silent. Read as surround it had no voice to find, and the
 * whole film was turned down against a guess with the blast still 13 dB over
 * the voice.
 */
void stereo_on_a_surround_output(double rate, size_t channels) {
  const auto frames = static_cast<size_t>(rate * 12.0);
  Planes in = silence(channels, frames);
  Blast blast;
  for (size_t i = 0; i < frames; ++i) {
    const double t = i / rate;
    const double v = t < 8.0 ? voice_at(t) : 0.0;
    in.ch[0][i] = static_cast<float>(v + blast.at(t - 9.0, 0));
    in.ch[1][i] = static_cast<float>(v + blast.at(t - 9.0, 1));
  }
  Planes stereo = silence(2, frames);
  stereo.ch[0] = in.ch[0];
  stereo.ch[1] = in.ch[1];
  feq_dialogue_destroy(run(stereo, rate, on(0.6, 0.8)));
  Planes out = in;
  FeqDialogue* d = run(out, rate, on(0.6, 0.8), 2, 3);
  FeqDialogueReport report{};
  feq_dialogue_block_report(d, &report);
  feq_dialogue_destroy(d);
  const double voice = level_db(in, rate, 4.0, 8.0, {0, 1});
  const double voice_out = level_db(out, rate, 4.0, 8.0, {0, 1});
  const double blast_in = level_db(in, rate, 9.0, 10.0, {0, 1});
  const double blast_out = level_db(out, rate, 9.0, 10.0, {0, 1});
  const double blast_stereo = level_db(stereo, rate, 9.0, 10.0, {0, 1});
  const double voice_stereo = level_db(stereo, rate, 4.0, 8.0, {0, 1});
  std::printf("  %.0f Hz: stereo on %zu channels, voice %.1f -> %.1f dB (stereo output %.1f), "
              "blast %.1f -> %.1f dB (%.1f)\n",
              rate, channels, voice, voice_out, voice_stereo, blast_in, blast_out, blast_stereo);
  check(std::fabs(voice_out - voice_stereo) < 0.5 && std::fabs(blast_out - blast_stereo) < 0.5,
        "stereo on 5.1: as it sounds on a stereo output");
  check(blast_in - voice > 13.0, "control: the blast stands 13 dB over the voice");
  check(blast_out - voice_out < 9.0, "stereo on 5.1: the blast is held as on a stereo output");
  check(std::fabs(voice_out - voice) < 2.0, "stereo on 5.1: the voice keeps its level");
  check(report.anchor_db > -60.0, "stereo on 5.1: the voice's level was learnt");
}

/**
 * A film mixed for 5.1 with its music in the fronts close under the voice in
 * the centre: the voice is still heard, and its level learnt.
 */
void surround_music_hides_no_voice(double rate) {
  const auto frames = static_cast<size_t>(rate * 9.0);
  Planes in = silence(6, frames);
  Bed bed;
  double voice_power = 0.0, bed_power = 0.0;
  for (size_t i = 0; i < frames; ++i) {
    const double t = i / rate;
    in.ch[2][i] = static_cast<float>(voice_at(t));
    in.ch[0][i] = static_cast<float>(bed.at(t, 0));
    in.ch[1][i] = static_cast<float>(bed.at(t, 1));
    voice_power += in.ch[2][i] * in.ch[2][i];
    bed_power += in.ch[0][i] * in.ch[0][i];
  }
  // 3 dB under the voice in each front, whatever the bed's own level is.
  const auto gain = static_cast<float>(std::sqrt(0.5 * voice_power / bed_power));
  for (size_t i = 0; i < frames; ++i) {
    in.ch[0][i] *= gain;
    in.ch[1][i] *= gain;
  }
  Planes out = in;
  FeqDialogue* d = run(out, rate, on(0.6, 0.8), 2, 3);
  FeqDialogueReport report{};
  feq_dialogue_block_report(d, &report);
  feq_dialogue_destroy(d);
  std::printf("  %.0f Hz: 5.1 music 3 dB under the voice, voice at most %.2f, anchor %.1f dB\n",
              rate, report.voice, report.anchor_db);
  check(report.voice > 0.6f, "5.1: a voice over music in the fronts is heard");
  check(report.anchor_db > -60.0f, "5.1: and its level learnt");
}

/**
 * What plays changes on the same open output: a 5.1 film, a stereo one, the
 * film again. Where the voice is moves with it, with no click - the stage
 * never steps further than the same change of gain in a stereo film does -
 * and nothing pumps: a held tone in the fronts goes through both moves as it
 * was.
 */
void the_content_changes_while_playing() {
  const double rate = 48000.0;
  const auto frames = static_cast<size_t>(rate * 24.0);
  Planes in = silence(6, frames);
  for (size_t i = 0; i < frames; ++i) {
    const double t = i / rate;
    const auto held = static_cast<float>(0.02 * std::sin(2.0 * kPi * 330.0 * t));
    const bool film = t < 8.0 || t >= 18.0;
    const auto voice = static_cast<float>(voice_at(t));
    in.ch[0][i] = held + (film ? 0.0f : voice);
    in.ch[1][i] = -held + (film ? 0.0f : voice);
    in.ch[2][i] = film ? voice : 0.0f;
  }
  // Guard alone, and a mix quiet enough beside its voice to ask nothing of
  // it: whatever the tone does is the move's doing.
  Planes out = in;
  FeqDialogue* d = run(out, rate, on(0.0, 0.3), 2, 3);
  FeqDialogueReport report{};
  feq_dialogue_block_report(d, &report);
  feq_dialogue_destroy(d);
  double worst = 0.0;
  for (size_t c = 0; c < 6; ++c) {
    for (size_t i = 1; i < frames; ++i) {
      const double came = std::fabs(double{in.ch[c][i]} - in.ch[c][i - 1]);
      const double left = std::fabs(double{out.ch[c][i]} - out.ch[c][i - 1]);
      worst = std::max(worst, left - came);
    }
  }
  double moved = 0.0;
  for (double from = 1.0; from < 23.0; from += 0.5) {
    moved = std::max(moved, std::fabs(side_db(out, rate, from, from + 0.5) -
                                      side_db(in, rate, from, from + 0.5)));
  }
  std::printf("  the content changes: largest step added %.5f, the held side moves %.2f dB\n",
              worst, moved);
  check(worst < 0.002, "5.1 to stereo and back: no click");
  check(moved < 0.5, "5.1 to stereo and back: what is held does not pump");
  check(report.anchor_db > -60.0, "and the voice's level is still known");

  // Control: the same film with its blast in is held on both sides of the
  // move, so what was measured above is a stage at work and not one asleep.
  Planes loud = in;
  Blast first, second;
  for (size_t i = 0; i < frames; ++i) {
    const double t = i / rate;
    loud.ch[0][i] += static_cast<float>(first.at(t - 5.0, 0) + second.at(t - 15.0, 0));
    loud.ch[1][i] += static_cast<float>(first.at(t - 5.0, 1) + second.at(t - 15.0, 1));
  }
  Planes held = loud;
  feq_dialogue_destroy(run(held, rate, on(0.6, 0.8), 2, 3));
  const double film = level_db(loud, rate, 5.0, 6.0, {0, 1}) -
                      level_db(held, rate, 5.0, 6.0, {0, 1});
  const double stereo = level_db(loud, rate, 15.0, 16.0, {0, 1}) -
                        level_db(held, rate, 15.0, 16.0, {0, 1});
  std::printf("  the blast is held %.1f dB in the film, %.1f dB in the stereo one\n", film, stereo);
  check(film > 5.0, "control: the blast in the film is held");
  check(stereo > 5.0, "and so is the one in the stereo film after it");
}

/** Isolate plays the voice part alone: the same at each ear, the band's. */
void isolate_is_the_voice() {
  const double rate = 48000.0;
  const auto frames = static_cast<size_t>(rate * 4.0);
  Planes in = silence(2, frames);
  Bed bed;
  for (size_t i = 0; i < frames; ++i) {
    const double t = i / rate;
    in.ch[0][i] = static_cast<float>(voice_at(t) + bed.at(t, 0));
    in.ch[1][i] = static_cast<float>(voice_at(t) + bed.at(t, 1));
  }
  Planes out = in;
  FeqDialogueSettings s = on(0.0, 0.0);
  s.isolate = 1;
  feq_dialogue_destroy(run(out, rate, s));
  check(out.ch[0] == out.ch[1], "isolate: the centre's part, the same at each ear");
  check(side_db(out, rate, 1.0, 4.0) < -200.0, "isolate: no side at all");
}

/** A seek keeps the voice's level; a new programme forgets it. */
void reset_keeps_or_forgets() {
  const double rate = 48000.0;
  const auto frames = static_cast<size_t>(rate * 6.0);
  Planes in = silence(2, frames);
  for (size_t i = 0; i < frames; ++i) {
    in.ch[0][i] = in.ch[1][i] = static_cast<float>(voice_at(i / rate));
  }
  FeqDialogue* d = run(in, rate, on(0.6, 0.8));
  FeqDialogueReport learnt{}, kept{}, forgotten{};
  feq_dialogue_block_report(d, &learnt);
  feq_dialogue_reset(d, 0);
  feq_dialogue_block_report(d, &kept);
  feq_dialogue_reset(d, 1);
  feq_dialogue_block_report(d, &forgotten);
  feq_dialogue_destroy(d);
  check(learnt.anchor_db > -60.0, "a voice alone teaches its level");
  check(kept.anchor_db == learnt.anchor_db, "a seek keeps it");
  check(forgotten.anchor_db < -100.0, "a new programme forgets it");
}

/**
 * A quiet film, then an album on the same open stream: the film's voice is no
 * measure of the album, and held it 15 dB down for as long as it played.
 */
void a_film_is_forgotten() {
  // Minutes of sound: a rate that holds the voice's band and costs a third.
  const double rate = 16000.0;
  const uint32_t block = 160;
  const FeqDialogueSettings s = on(0.6, 0.8);
  FeqDialogue* d = feq_dialogue_create(rate, 2, block);
  feq_dialogue_configure(d, &s);
  double t = 0.0;
  Bed bed;
  std::vector<float> left(block), right(block);
  float* planes[2] = {left.data(), right.data()};
  FeqDialogueReport report{};
  // The deepest hold over `seconds` of the film's voice, or of the album.
  const auto play = [&](double seconds, bool film) {
    float deepest = 0.0f;
    for (size_t at = 0; at < static_cast<size_t>(seconds * 100.0); ++at) {
      for (uint32_t i = 0; i < block; ++i, t += 1.0 / rate) {
        // Wound back every 20 s: its vibrato is written for the seconds the
        // other cases play, and minutes in, it is no voice any more.
        const double voice =
            film ? 0.1 * voice_at(std::fmod(t, 20.0)) : 0.0;
        left[i] = static_cast<float>(voice + (film ? 0.0 : 6.0 * bed.at(t, 0)));
        right[i] = static_cast<float>(voice + (film ? 0.0 : 6.0 * bed.at(t, 1)));
      }
      feq_dialogue_process(d, planes, block);
      feq_dialogue_block_report(d, &report);
      deepest = std::min(deepest, report.rest_db);
    }
    return deepest;
  };
  play(20.0, true);
  const float learnt = report.anchor_db;
  play(10.0, false);
  const float after = play(5.0, false);
  // A scene without a word, however long, is still that film.
  play(85.0, false);
  const float scene = play(5.0, false);
  play(80.0, false);
  const float album = play(5.0, false);
  play(3.0, true);
  const float back = report.anchor_db;
  play(1.0, false);
  const float held = play(1.0, false);
  feq_dialogue_destroy(d);
  std::printf("  an album after a quiet film: held %.1f dB, %.1f after a minute "
              "and a half, %.1f after three; %.1f once the film is back\n",
              after, scene, album, held);
  check(learnt > -60.0, "the quiet film's voice is learnt");
  check(after < -12.0, "control: the album after it is held at the film's level");
  check(std::fabs(scene - after) < 0.5, "and a wordless scene is held as before");
  check(album > -6.5, "with no voice for minutes only the guess holds it");
  check(std::fabs(back - learnt) < 3.0, "the film's voice was not lost");
  check(held < -12.0, "and holds again as soon as it is back");
}

/** A handover mid-film plays on as if nothing happened. */
void transfer_carries_on() {
  const double rate = 48000.0;
  const auto frames = static_cast<size_t>(rate * 12.0);
  const uint32_t block = 480;
  Planes in = silence(2, frames);
  Blast blast;
  for (size_t i = 0; i < frames; ++i) {
    const double t = i / rate;
    in.ch[0][i] = static_cast<float>(voice_at(t) + blast.at(t - 9.0, 0));
    in.ch[1][i] = static_cast<float>(voice_at(t) + blast.at(t - 9.0, 1));
  }
  Planes whole = in;
  feq_dialogue_destroy(run(whole, rate, on(0.6, 0.8)));
  Planes handed = in;
  const FeqDialogueSettings s = on(0.6, 0.8);
  FeqDialogue* first = feq_dialogue_create(rate, 2, block);
  feq_dialogue_configure(first, &s);
  FeqDialogue* second = feq_dialogue_create(rate, 2, block);
  feq_dialogue_configure(second, &s);
  const size_t switch_at = static_cast<size_t>(rate * 9.2) / block * block;
  for (size_t at = 0; at + block <= frames; at += block) {
    if (at == switch_at) feq_dialogue_transfer(second, first);
    float* planes[2] = {handed.ch[0].data() + at, handed.ch[1].data() + at};
    feq_dialogue_process(at < switch_at ? first : second, planes, block);
  }
  feq_dialogue_destroy(first);
  feq_dialogue_destroy(second);
  check(handed.ch == whole.ch, "a handover mid-blast is the stage uninterrupted");
}

/**
 * The rack runs the stage: with Dialogue on the blast after a voice is held,
 * off it is not, and the rack's own latency is the stage's none. A stage
 * read off the line and never called would pass every case above.
 */
void the_rack_runs_it() {
  const double rate = 48000.0;
  const uint32_t block = 480;
  const auto frames = static_cast<size_t>(rate * 12.0);
  Planes in = silence(2, frames);
  Blast blast;
  for (size_t i = 0; i < frames; ++i) {
    const double t = i / rate;
    const double v = t < 8.0 ? voice_at(t) : 0.0;
    in.ch[0][i] = static_cast<float>(v + blast.at(t - 9.0, 0));
    in.ch[1][i] = static_cast<float>(v + blast.at(t - 9.0, 1));
  }
  const auto through = [&](bool on) {
    FeqChainSettings settings{};
    feq_chain_settings_defaults(&settings);
    settings.enabled = 1;
    settings.dialogue.enabled = on ? 1 : 0;
    FeqChain* chain = feq_chain_create(rate, 2, block);
    feq_chain_configure(chain, &settings);
    Planes out = in;
    for (size_t at = 0; at + block <= frames; at += block) {
      float* planes[2] = {out.ch[0].data() + at, out.ch[1].data() + at};
      feq_chain_process(chain, planes, block);
    }
    const uint32_t latency = feq_chain_latency_frames(chain);
    feq_chain_destroy(chain);
    return std::make_pair(out, latency);
  };
  const auto [held, held_latency] = through(true);
  const auto [plain, plain_latency] = through(false);
  const double voice = level_db(in, rate, 2.0, 8.0, {0, 1});
  const double blast_held = level_db(held, rate, 9.0, 10.0, {0, 1}) - voice;
  const double blast_plain = level_db(plain, rate, 9.0, 10.0, {0, 1}) - voice;
  std::printf("  the rack: blast %.1f dB over the voice with Dialogue, %.1f without\n",
              blast_held, blast_plain);
  check(blast_plain > 13.0, "control: the rack without it leaves the blast");
  check(blast_held < blast_plain - 5.0, "the rack with it holds the blast");
  check(held_latency == plain_latency, "its own split adds no delay to the rack");
}

}  // namespace

int main() {
  std::printf("dialogue\n");
  for (const double rate : kRates) {
    off_is_the_input(rate);
    a_blast_is_held(rate);
    the_rest_makes_room(rate);
    surround_keeps_the_centre(rate);
    stereo_on_a_surround_output(rate, 6);
    if (rate == 48000.0) stereo_on_a_surround_output(rate, 8);
    surround_music_hides_no_voice(rate);
  }
  the_content_changes_while_playing();
  isolate_is_the_voice();
  reset_keeps_or_forgets();
  a_film_is_forgotten();
  transfer_carries_on();
  the_rack_runs_it();
  return feq_test::finish();
}
