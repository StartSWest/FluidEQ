/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A switch that keeps every stage's delay, heard as a host hands it over.
 *
 * The engine builds a new rack for every switch and hands it the old one's
 * state (`feq_chain_transfer_state`), and a stage whose setting changed there
 * used to step: the mono maker moved the whole EQ from left and right onto
 * mid and side, the Maximizer applied a new drive to every sample at once and
 * dropped its reduction the block it was switched off, Bass Forge's addition
 * and its level normaliser let go in one sample, and Dimension's all-pass
 * network came on empty and landed its delayed taps as steps well after its
 * fade. Dynamics glided nothing at all until engine 1.43: its gains let go in
 * one sample when it went off, and its make-up arrived in one. Measured 2026-09-25 under four low tones, as the loudest millisecond
 * above 5 kHz around the switch against the loudest either rack puts there
 * while steady: -42, -47, -57, -55 and -57 dBFS, where the steady racks sit
 * near -85.
 *
 * Every case has a control: the same two racks' steady outputs spliced at the
 * same sample, which is what an unsmoothed switch sounds like. A case whose
 * splice would not click proves nothing, so each control must.
 */

#include "fluideq/chain.h"
#include "dsp_test_support.h"

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <memory>
#include <vector>

namespace {

using feq_test::check;
using feq_test::kPi;

constexpr double kRate = 48000.0;
constexpr uint32_t kBlock = 480;
constexpr uint32_t kBefore = 48000;  // a second of the first rack
constexpr uint32_t kAfter = 28800;   // 600 ms of the second
/** How far over the steady racks a switch may reach above 5 kHz, in dB. */
constexpr double kAllowedDb = 6.0;
/** How far over them the unsmoothed splice has to reach for a case to count. */
constexpr double kControlDb = 20.0;

using Rack = std::unique_ptr<FeqChain, decltype(&feq_chain_destroy)>;

/** As the engine builds one: configured, one silent block, back to its start. */
Rack prepare(const FeqChainSettings& settings) {
  Rack rack(feq_chain_create(kRate, 2, kBlock), &feq_chain_destroy);
  feq_chain_configure(rack.get(), &settings);
  std::vector<float> silence(kBlock * 2, 0.0f);
  float* planes[2] = {silence.data(), silence.data() + kBlock};
  feq_chain_process(rack.get(), planes, kBlock);
  feq_chain_reset(rack.get(), FEQ_CHAIN_RESET_STREAM_START);
  return rack;
}

/**
 * Four low tones, the two sides a little apart so the width stages have a
 * side to work on. Selector checks that REMOVE Mid can request a centred
 * 441.7 Hz component; ones that remove Side keep the spread programme.
 * Nothing above 1.2 kHz, so what lands above 5 kHz is what
 * the racks make and what the switch makes.
 */
void signal(uint32_t from, std::vector<float>& left, std::vector<float>& right,
            bool centred_mid) {
  for (uint32_t at = 0; at < kBlock; ++at) {
    const double t = static_cast<double>(from + at) / kRate;
    left[at] = static_cast<float>(
        0.25 * std::sin(2 * kPi * 55.0 * t) + 0.12 * std::sin(2 * kPi * 180.3 * t) +
        0.06 * std::sin(2 * kPi * 441.7 * t) + 0.02 * std::sin(2 * kPi * 1103.0 * t));
    right[at] = static_cast<float>(
        0.23 * std::sin(2 * kPi * 55.0 * t + 0.3) + 0.12 * std::sin(2 * kPi * 180.3 * t + 0.9) +
        0.05 * std::sin(2 * kPi * 441.7 * t + (centred_mid ? 0 : 1.7)) +
        0.025 * std::sin(2 * kPi * 1103.0 * t + 2.2));
  }
}

/** The rack's left channel over [from, from + frames). */
void run(FeqChain* rack, uint32_t from, uint32_t frames, std::vector<float>& out,
         bool centred_mid) {
  std::vector<float> left(kBlock), right(kBlock);
  for (uint32_t done = 0; done < frames; done += kBlock) {
    signal(from + done, left, right, centred_mid);
    float* planes[2] = {left.data(), right.data()};
    feq_chain_process(rack, planes, kBlock);
    out.insert(out.end(), left.begin(), left.end());
  }
}

struct Biquad {
  double b0, b1, b2, a1, a2, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  double step(double x) {
    const double y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  }
};

Biquad highpass(double q) {
  const double w = 2 * kPi * 5000.0 / kRate;
  const double c = std::cos(w);
  const double alpha = std::sin(w) / (2 * q);
  const double a0 = 1 + alpha;
  return {(1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0, -2 * c / a0, (1 - alpha) / a0};
}

/** The loudest millisecond above 5 kHz in [from, to), as an RMS. */
double loudest_top(const std::vector<float>& out, size_t from, size_t to) {
  Biquad one = highpass(0.5412);
  Biquad two = highpass(1.3066);
  std::vector<double> top(out.size());
  for (size_t at = 0; at < out.size(); ++at) {
    top[at] = two.step(one.step(static_cast<double>(out[at])));
  }
  double loudest = 0;
  for (size_t at = from; at + 48 <= to && at + 48 <= top.size(); at += 24) {
    double sum = 0;
    for (size_t k = 0; k < 48; ++k) sum += top[at + k] * top[at + k];
    loudest = std::max(loudest, std::sqrt(sum / 48));
  }
  return loudest;
}

/** The switch against the steady racks either side of it, in dB. */
double over_steady(const std::vector<float>& out) {
  const double before = loudest_top(out, 24000, kBefore - 960);
  const double after = loudest_top(out, kBefore + 14400, out.size());
  const double seam = loudest_top(out, kBefore - 240, kBefore + 14400);
  return 20 * std::log10(std::max(seam, 1e-12) / std::max({before, after, 1e-9}));
}

void switched(const char* name, const FeqChainSettings& from,
              const FeqChainSettings& to, bool centred_mid = false) {
  auto running = prepare(from);
  std::vector<float> handed;
  run(running.get(), 0, kBefore, handed, centred_mid);
  auto next = prepare(to);
  // Only a switch that keeps every stage's delay is handed over at all: one
  // that moves the sound in time is crossed to (`crosses`, below).
  FeqChainLatencyParts before{};
  FeqChainLatencyParts after{};
  feq_chain_latency_parts(running.get(), &before);
  feq_chain_latency_parts(next.get(), &after);
  check(feq_chain_latency_parts_equal(&before, &after) == 1,
        "the switch keeps every stage's delay");
  check(feq_chain_transfer_state(next.get(), running.get()) == 1,
        "the prepared rack accepts the handover");
  run(next.get(), kBefore, kAfter, handed, centred_mid);

  auto first = prepare(from);
  auto second = prepare(to);
  std::vector<float> spliced, other;
  run(first.get(), 0, kBefore, spliced, centred_mid);
  run(second.get(), 0, kBefore + kAfter, other, centred_mid);
  spliced.insert(spliced.end(), other.begin() + kBefore, other.end());

  const double handed_db = over_steady(handed);
  const double spliced_db = over_steady(spliced);
  std::printf("  %-44s %+6.1f dB over steady (unsmoothed %+6.1f)\n", name,
              handed_db, spliced_db);
  check(spliced_db > kControlDb, "control: spliced unsmoothed, the switch clicks");
  check(handed_db < kAllowedDb, "handed over, it does not");
}

/**
 * On for a quarter of a second, off, and on again a second in: what a stage
 * kept from the first time must not be heard in the second.
 */
void switched_again(const char* name, const FeqChainSettings& on,
                    const FeqChainSettings& off) {
  constexpr uint32_t kFirst = 12000;
  auto rack = prepare(on);
  std::vector<float> out;
  run(rack.get(), 0, kFirst, out, false);
  auto idle = prepare(off);
  check(feq_chain_transfer_state(idle.get(), rack.get()) == 1,
        "the rack without it accepts the handover");
  run(idle.get(), kFirst, kBefore - kFirst, out, false);
  auto again = prepare(on);
  check(feq_chain_transfer_state(again.get(), idle.get()) == 1,
        "and so does the rack with it again");
  run(again.get(), kBefore, kAfter, out, false);

  auto first = prepare(off);
  auto second = prepare(on);
  std::vector<float> spliced, other;
  run(first.get(), 0, kBefore, spliced, false);
  run(second.get(), 0, kBefore + kAfter, other, false);
  spliced.insert(spliced.end(), other.begin() + kBefore, other.end());
  const double again_db = over_steady(out);
  const double spliced_db = over_steady(spliced);
  std::printf("  %-44s %+6.1f dB over steady (unsmoothed %+6.1f)\n", name,
              again_db, spliced_db);
  check(spliced_db > kControlDb, "control: spliced unsmoothed, the switch clicks");
  check(again_db < kAllowedDb, "switched on again, it does not");
}

/**
 * A switch that takes a stage out of the rack, puts one in or moves its
 * look-ahead moves the sound in time. It is no handover: that one stage is
 * crossed to, inside the rack (`feq_chain_transfer_crossing`). What the two
 * hosts do with a switch that moves more than one is theirs to test
 * (`host_chain_exchange_test.cpp`, `graph_crossing_test.cpp`).
 */
void crosses(const char* name, const FeqChainSettings& from,
             const FeqChainSettings& to) {
  auto running = prepare(from);
  std::vector<float> crossed;
  run(running.get(), 0, kBefore, crossed, false);
  auto next = prepare(to);
  FeqChainLatencyParts before{};
  FeqChainLatencyParts after{};
  feq_chain_latency_parts(running.get(), &before);
  feq_chain_latency_parts(next.get(), &after);
  check(feq_chain_latency_parts_equal(&before, &after) == 0,
        "the switch moves a stage's delay");
  check(feq_chain_transfer_crossing(next.get(), running.get()) == 1,
        "so that stage is crossed to");
  run(next.get(), kBefore, kAfter, crossed, false);

  auto first = prepare(from);
  auto second = prepare(to);
  std::vector<float> spliced, other;
  run(first.get(), 0, kBefore, spliced, false);
  run(second.get(), 0, kBefore + kAfter, other, false);
  spliced.insert(spliced.end(), other.begin() + kBefore, other.end());
  const double crossed_db = over_steady(crossed);
  const double spliced_db = over_steady(spliced);
  std::printf("  %-44s %+6.1f dB over steady (unsmoothed %+6.1f), %u to %u frames\n",
              name, crossed_db, spliced_db, feq_chain_latency_frames(running.get()),
              feq_chain_latency_frames(next.get()));
  check(spliced_db > kControlDb, "control: spliced unsmoothed, the switch clicks");
  check(crossed_db < kAllowedDb, "crossed to, it does not");
}

FeqChainSettings quiet() {
  FeqChainSettings settings{};
  feq_chain_settings_defaults(&settings);
  settings.enabled = 1;
  settings.normalizer.mode = 0;
  settings.master.enabled = 0;
  settings.maximizer.enabled = 0;
  settings.eq.enabled = 0;
  settings.exciter.enabled = 0;
  settings.dimension.enabled = 0;
  settings.bass_forge.enabled = 0;
  settings.bass_punch.enabled = 0;
  return settings;
}

void the_mono_maker_crosses() {
  std::printf("the mono maker, on, off and moved\n");
  FeqChainSettings off = quiet();
  off.eq.enabled = 1;
  FeqChainSettings at120 = off;
  at120.eq.mono_below_hz = 120.0;
  FeqChainSettings at240 = off;
  at240.eq.mono_below_hz = 240.0;
  switched("switched on at 120 Hz", off, at120);
  switched("switched off from 120 Hz", at120, off);
  switched("moved from 120 to 240 Hz", at120, at240);
}

void the_maximizer_glides_and_lets_go() {
  std::printf("the Maximizer's drive, and the stage switched off while limiting\n");
  // Drive under a ceiling the tones never reach, so the step is the drive's
  // alone rather than hidden in what a working limiter makes up top.
  FeqChainSettings open = quiet();
  open.maximizer.enabled = 1;
  open.maximizer.drive_db = 0.0;
  open.maximizer.ceiling_db = 0.0;
  open.maximizer.look_ahead_ms = 5.0;
  open.maximizer.release_ms = 100.0;
  FeqChainSettings pushed = open;
  pushed.maximizer.drive_db = 3.0;
  switched("drive 0 to 3 dB", open, pushed);
  switched("drive 3 to 0 dB", pushed, open);
  // A ceiling 4 dB under the tones' peaks with a slow release: the limiter
  // holds a steady reduction, and switching it off lets go of that.
  FeqChainSettings holding = open;
  holding.maximizer.ceiling_db = -11.0;
  holding.maximizer.release_ms = 1000.0;
  FeqChainSettings off = holding;
  off.maximizer.enabled = 0;
  crosses("switched off while holding 4 dB", holding, off);
  crosses("switched on over the ceiling", off, holding);
  // POSITIVE CONTROL for `crosses`: a switch that keeps the stage tells the
  // two racks' delays alike, which `switched` checks on every case above.
}

/** Every other stage whose delay moves, on a rack with nothing else on. */
void a_stage_with_a_delay_crosses() {
  std::printf("a stage with a delay switched on, off and moved\n");
  const FeqChainSettings off = quiet();
  const auto both_ways = [](const char* on_name, const char* off_name,
                            const FeqChainSettings& without, const FeqChainSettings& with) {
    crosses(on_name, without, with);
    crosses(off_name, with, without);
  };
  FeqChainSettings denoise = off;
  denoise.denoise.enabled = 1;
  denoise.denoise.hiss.enabled = 1;
  both_ways("Denoise on", "Denoise off", off, denoise);
  FeqChainSettings deesser = off;
  deesser.deesser.enabled = 1;
  both_ways("De-esser on", "De-esser off", off, deesser);
  FeqChainSettings punch = off;
  punch.bass_punch.enabled = 1;
  both_ways("Bass Punch on", "Bass Punch off", off, punch);
  FeqChainSettings near = off;
  near.maximizer.enabled = 1;
  near.maximizer.look_ahead_ms = 2.0;
  FeqChainSettings far = near;
  far.maximizer.look_ahead_ms = 12.0;
  both_ways("the look-ahead from 2 to 12 ms", "the look-ahead from 12 to 2 ms", near, far);
  FeqChainSettings minimum = off;
  minimum.eq.enabled = 1;
  minimum.eq.band_count = 1;
  minimum.eq.bands[0] = {1, 0, FEQ_FILTER_PK, 180.0, 6.0, 1.0, 0.0, 0, 0.0};
  FeqChainSettings linear = minimum;
  linear.eq.phase = FEQ_PHASE_LINEAR;
  both_ways("the Equaliser to Linear", "the Equaliser to Minimum", minimum, linear);
}

void bass_forge_fades_both_ways() {
  std::printf("Bass Forge switched off and on\n");
  FeqChainSettings off = quiet();
  FeqChainSettings on = off;
  on.bass_forge.enabled = 1;
  on.bass_forge.split_hz = 100.0;
  on.bass_forge.drive_db = 0.0;
  on.bass_forge.sub_amount = 0.0;
  on.bass_forge.presence_amount = 1.0;
  on.bass_forge.texture = 0.9;
  on.bass_forge.mix = 0.7;
  switched("switched off, normaliser and all", on, off);
  switched("switched on", off, on);
}

void dimension_arrives_with_its_network_filled() {
  std::printf("Dimension switched on\n");
  FeqChainSettings off = quiet();
  FeqChainSettings on = off;
  on.dimension.enabled = 1;
  on.dimension.low_width = 0.4;
  on.dimension.mid_width = 1.2;
  on.dimension.high_width = 1.6;
  on.dimension.low_hz = 260.0;
  on.dimension.high_hz = 2400.0;
  on.dimension.decorrelation = 0.5;
  switched("switched on, decorrelating", off, on);
  switched("switched off", on, off);
  switched_again("switched on again", on, off);
}

/** Three bands holding these tones and lifting what is quiet, made up. */
FeqChainSettings dynamics(double down_threshold_db, double down_ratio,
                          double attack_ms, double makeup_db) {
  FeqChainSettings settings = quiet();
  settings.compander.enabled = 1;
  for (FeqCompanderBand& band : settings.compander.bands) {
    band.up_threshold_db = -45.0;
    band.up_ratio = 2.0;
    band.up_max_db = 8.0;
    band.down_threshold_db = down_threshold_db;
    band.down_ratio = down_ratio;
  }
  settings.compander.attack_ms = attack_ms;
  settings.compander.release_ms = 200.0;
  settings.compander.makeup_db = makeup_db;
  return settings;
}

/** It adds no delay, so its switch is handed over and has to glide itself. */
void dynamics_glides() {
  std::printf("Dynamics switched on, off, to another profile and by its dials\n");
  const FeqChainSettings on = dynamics(-30.0, 3.0, 10.0, 4.0);
  FeqChainSettings off = on;
  off.compander.enabled = 0;
  switched("switched on", off, on);
  switched("switched off while holding", on, off);
  switched_again("switched on again", on, off);
  // The fastest attack the dial has: the new profile's own gain would arrive
  // in a millisecond if its bands were taken at once.
  switched("to a faster, harder profile", on, dynamics(-40.0, 8.0, 1.0, 1.0));
  switched("and back", dynamics(-40.0, 8.0, 1.0, 1.0), on);
  FeqChainSettings half = on;
  half.compander.mix = 0.4;
  switched("mix 1 to 0.4", on, half);
  FeqChainSettings louder = on;
  louder.compander.makeup_db = 9.0;
  switched("make-up 4 to 9 dB", on, louder);
}

/**
 * The Exciter's stereo selector, and Isolate under it, cross.
 *
 * The paths a selector left stopped being called in one sample, their
 * returns at full mix with them, and the half Isolate leaves out was zeroed
 * at once while the selected half's dry faded over 18 ms. Now a domain the
 * selector leaves runs out its returns, and the half left out fades the way
 * the selected half's dry does (`PathRole` in `chain_exciter.cpp`). Timing
 * is on throughout: it is the whole programme's in every mode, so a switch
 * moves nothing of it.
 */
void the_exciter_s_stereo_selector_crosses() {
  std::printf("the Exciter's stereo selector, and Isolate under it\n");
  FeqChainSettings stereo = quiet();
  stereo.exciter.enabled = 1;
  stereo.exciter.align_enabled = 1;
  stereo.exciter.align_amount = 0.45;
  for (auto& band : stereo.exciter.bands) {
    band.enabled = 1;
    band.mix = 1.0;
  }
  // Excite the actual programme's mid tone, not the distant skirts that
  // the cleaner input filters now reject. Keep the same audible-splice
  // control threshold and exercise every active band's domain handover.
  stereo.exciter.bands[1].freq_hz = 441.7;
  stereo.exciter.bands[1].range = 0.1;
  stereo.exciter.bands[1].drive = 6;
  FeqChainSettings mid = stereo;
  mid.exciter.stereo = FEQ_STEREO_MID;
  FeqChainSettings sides = stereo;
  sides.exciter.stereo = FEQ_STEREO_SIDE;
  FeqChainSettings mid_isolated = mid;
  mid_isolated.exciter.isolate = 1;
  switched("Stereo to Mid only", stereo, mid);
  switched("Mid only to Sides only", mid, sides, true);
  switched("Sides only to Stereo", sides, stereo, true);
  switched("Isolate on in Mid only", mid, mid_isolated);
}

/**
 * The Exciter's oversampling choice crosses.
 *
 * Each choice delays the harmonics by its own filters — none, about 1 ms
 * and about 1.8 ms at 48 kHz — so handed over in place, every return would
 * jump by the difference mid-waveform. The returns go down over 20 ms, the
 * oversamplers start clean in the new way, and the returns come back;
 * Organic, which runs on the same oversampling, follows the same ramp.
 *
 * The low band and Organic alone, both focused low, so their returns stay
 * under 5 kHz and a jump is what reaches up there: with the top band on,
 * its harmonics fill the octaves the measurement listens in, and an
 * unsmoothed splice of the steady racks read only 4 to 14 dB over them.
 */
void the_exciter_s_oversampling_crosses() {
  std::printf("the Exciter's oversampling choice\n");
  FeqChainSettings standard = quiet();
  standard.exciter.enabled = 1;
  standard.exciter.organic_enabled = 1;
  standard.exciter.organic_amount = 0.5;
  standard.exciter.organic_focus_hz = 300.0;
  FeqChainExciterBand& low = standard.exciter.bands[0];
  low.enabled = 1;
  low.freq_hz = 200.0;
  low.range = 0.3;
  low.drive = 3.5;
  low.mix = 1.0;
  FeqChainSettings high = standard;
  high.exciter.oversampling = FEQ_EXCITER_OVERSAMPLING_HIGH;
  FeqChainSettings off = standard;
  off.exciter.oversampling = FEQ_EXCITER_OVERSAMPLING_OFF;
  switched("Standard to High", standard, high);
  switched("High to Off", high, off);
  switched("Off to Standard", off, standard);
}

}  // namespace

int main() {
  the_mono_maker_crosses();
  the_maximizer_glides_and_lets_go();
  a_stage_with_a_delay_crosses();
  bass_forge_fades_both_ways();
  dimension_arrives_with_its_network_filled();
  dynamics_glides();
  the_exciter_s_stereo_selector_crosses();
  the_exciter_s_oversampling_crosses();
  return feq_test::finish();
}
