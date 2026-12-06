/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The click repairer at the rates it was not tuned at: bursts rebuilt under the
 * model, dense crackle taken out, drums left alone. Its window is 2 ms in
 * samples, so at 384 kHz it is eight times as many as at 48; a constant
 * written for one rate shows here. Each claim stands beside its control.
 */
#include "denoise_rate_support.h"

#include <cmath>
#include <cstdio>
#include <vector>

using namespace feq_denoise_rate_test;

namespace {

int g_failures = 0;

void check(bool condition, const char* what) {
  std::printf("  %s %s\n", condition ? "ok  " : "FAIL", what);
  if (!condition) {
    ++g_failures;
  }
}

void measured(const char* what, double value) {
  std::printf("       %s: %.2f\n", what, value);
}

/** Three held partials over a quiet noise: music a model can predict. */
std::vector<float> music(double rate, double seconds, uint32_t seed) {
  Uniform source(seed);
  std::vector<float> signal(static_cast<size_t>(rate * seconds));
  for (size_t i = 0; i < signal.size(); i += 1) {
    const double t = static_cast<double>(i) / rate;
    const double swell = 1.0 + 0.3 * std::sin(2.0 * kPi * 0.7 * t);
    signal[i] = static_cast<float>(swell * (0.12 * std::sin(2.0 * kPi * 220.0 * t) +
                                            0.07 * std::sin(2.0 * kPi * 659.0 * t + 1.0) +
                                            0.04 * std::sin(2.0 * kPi * 1480.0 * t + 2.0)) +
                                   0.0005 * source.next());
  }
  return signal;
}

/** Energy of `processed` (read `latency` later) less `clean` over the spans, in dB. */
double error_db(const std::vector<float>& processed,
                uint32_t latency,
                const std::vector<float>& clean,
                const std::vector<size_t>& starts,
                size_t span) {
  double sum = 0.0;
  for (const size_t start : starts) {
    for (size_t i = start; i < start + span && i + latency < processed.size(); i += 1) {
      const double difference = static_cast<double>(processed[i + latency]) - clean[i];
      sum += difference * difference;
    }
  }
  return 10.0 * std::log10(sum + 1e-30);
}

/**
 * A burst is rebuilt from the music either side, whatever its length up to
 * the dial and whatever the rate: what is left where it was is far under
 * what was put in. The control is the clean music through the same stage,
 * which must come out as it went in, so a stage that rebuilt everything
 * would fail there.
 *
 * How far under depends on how long the burst lasts, not on its samples:
 * the model predicts a millisecond of music less well than a tenth of one.
 * Measured, bursts up to 0.67 ms came out 41-62 dB under and the longest,
 * 64 samples at 44.1 kHz (1.45 ms), 21 dB. Before cores closer than the
 * model's order were one, a 64-sample burst at 96 kHz came out 9 dB under
 * and at 44.1 kHz 7; before a wild solve was tried again, one burst in 17 at
 * 44.1 kHz was left as it came, which is what the worst single burst holds.
 */
void test_bursts_are_rebuilt() {
  const uint32_t lengths[] = {2, 8, 24, 64};
  const double rates[] = {44100.0, 96000.0, 192000.0, 384000.0};
  for (const double rate : rates) {
    std::printf("     %.1f kHz\n", rate / 1000.0);
    const std::vector<float> clean = music(rate, 6.0, 23u);
    const Run untouched = run_at(rate, clicks_only(128.0), clean);
    double moved = 0.0;
    for (size_t i = static_cast<size_t>(rate); i + untouched.latency < clean.size(); i += 1) {
      moved = std::max(moved, std::fabs(static_cast<double>(untouched.output[i + untouched.latency]) - clean[i]));
    }
    measured("clean music's largest change", moved);
    check(untouched.report.clicks_repaired == 0 && moved == 0.0,
          "bursts: POSITIVE CONTROL, clean music comes out untouched");

    for (const uint32_t length : lengths) {
      std::vector<float> clicked = clean;
      std::vector<size_t> starts;
      Uniform burst(29u + length);
      for (double t = 1.5; t + 0.3 < 6.0; t += 0.25) {
        const size_t at = static_cast<size_t>(t * rate);
        starts.push_back(at);
        for (uint32_t i = 0; i < length; i += 1) {
          clicked[at + i] += static_cast<float>(0.6 * (burst.next() > 0.0 ? 1.0 : -1.0) *
                                                (0.5 + 0.5 * std::fabs(burst.next())));
        }
      }
      const Run repaired = run_at(rate, clicks_only(128.0), clicked);
      const double before = error_db(clicked, 0, clean, starts, length);
      const double after = error_db(repaired.output, repaired.latency, clean, starts, length);
      double worst = -240.0;
      for (const size_t start : starts) {
        const std::vector<size_t> one{start};
        worst = std::max(worst, error_db(repaired.output, repaired.latency, clean, one, length) -
                                    error_db(clicked, 0, clean, one, length));
      }
      std::printf("       %u samples: %.1f dB before, %.1f after, worst burst %.1f, %u repairs\n",
                  length, before, after, worst, repaired.report.clicks_repaired);
      const bool short_burst = static_cast<double>(length) / rate < 0.0007;
      check(after < before - (short_burst ? 35.0 : 15.0),
            short_burst ? "bursts: up to 0.7 ms, what is left is 35 dB under what was put in"
                        : "bursts: longer, what is left is 15 dB under what was put in");
      check(worst < -10.0, "bursts: no burst is left as it came");
    }
  }
}

/**
 * Dense crackle — a few hundred small ticks a second, the surface of a worn
 * record — comes out of the music. Ticks closer than the model's order are
 * one run and rebuilt together; each rebuilt alone was solved against the
 * other still standing and came out worse than it went in.
 */
void test_crackle_is_taken_out() {
  for (const double rate : {48000.0, 192000.0}) {
    std::printf("     %.1f kHz\n", rate / 1000.0);
    const std::vector<float> clean = music(rate, 6.0, 31u);
    std::vector<float> crackled = clean;
    std::vector<size_t> starts;
    Uniform pick(37u);
    const double mean_gap = rate / 300.0;
    for (double at = 1.5 * rate; at < 5.5 * rate; at += mean_gap * (0.2 + 1.6 * (0.5 + 0.5 * pick.next()))) {
      const size_t where = static_cast<size_t>(at);
      const uint32_t width = 1 + static_cast<uint32_t>(1.5 + 1.5 * pick.next());
      const double height = 0.05 + 0.15 * (0.5 + 0.5 * pick.next());
      const double sign = pick.next() > 0.0 ? 1.0 : -1.0;
      for (uint32_t i = 0; i < width; i += 1) {
        crackled[where + i] += static_cast<float>(sign * height * (i == 0 ? 1.0 : -0.6));
      }
      starts.push_back(where);
    }
    const Run repaired = run_at(rate, clicks_only(32.0), crackled);
    const double before = error_db(crackled, 0, clean, starts, 4);
    const double after = error_db(repaired.output, repaired.latency, clean, starts, 4);
    std::printf("       %zu ticks: %.1f dB before, %.1f after, %u repairs\n", starts.size(),
                before, after, repaired.report.clicks_repaired);
    check(after < before - 12.0, "crackle: what is left is 12 dB under what was put in");
  }
}

/**
 * Drums at 192 kHz: what the repairer takes out of clean drums is far under
 * them, and a tick in the quiet after each beat is still found. Isolation is
 * judged over the 2 ms either side of a run, 384 samples at this rate: a
 * window counted in samples for 48 kHz would be a quarter as long, inside a
 * snare's tail, and the snare would read as a click.
 */
void test_drums_at_192() {
  const double rate = 192000.0;
  Uniform source(41u);
  std::vector<float> drums(static_cast<size_t>(rate * 5.0));
  for (size_t i = 0; i < drums.size(); i += 1) {
    const double t = static_cast<double>(i) / rate;
    const double in_beat = std::fmod(t, 0.5);
    const double in_bar = std::fmod(t, 1.0);
    const double in_eighth = std::fmod(t, 0.25);
    const double kick = 0.7 * std::exp(-in_beat * 45.0) * std::sin(2.0 * kPi * 55.0 * in_beat);
    const double snare = in_bar >= 0.5 ? 0.5 * std::exp(-(in_bar - 0.5) * 60.0) * source.next() : 0.0;
    const double hat = 0.25 * std::exp(-in_eighth * 400.0) * source.next();
    drums[i] = static_cast<float>(kick + snare + hat + 0.0005 * source.next());
  }
  const FeqDenoiseSettings settings = clicks_only(32.0);
  const Run clean = run_at(rate, settings, drums);
  double music_sum = 0.0;
  double removed_sum = 0.0;
  for (size_t i = static_cast<size_t>(rate * 1.5); i + clean.latency < drums.size(); i += 1) {
    const double removed = static_cast<double>(clean.output[i + clean.latency]) - drums[i];
    music_sum += static_cast<double>(drums[i]) * drums[i];
    removed_sum += removed * removed;
  }
  const double under = 10.0 * std::log10(music_sum / (removed_sum + 1e-30));
  measured("what is taken out, dB under the drums", under);
  check(under > 25.0, "drums: what it takes out of clean drums is 25 dB under them");

  std::vector<float> ticked = drums;
  uint32_t injected = 0;
  for (double t = 0.44; t + 0.01 < 5.0; t += 0.5) {
    const size_t at = static_cast<size_t>(t * rate);
    ticked[at] = 0.95f;
    ticked[at + 1] = -0.85f;
    injected += 1;
  }
  const Run found = run_at(rate, settings, ticked);
  check(found.report.clicks_repaired - clean.report.clicks_repaired >= injected * 2,
        "drums: POSITIVE CONTROL, every tick after a beat is still found");
}

}  // namespace

int main() {
  std::printf("fluideq denoise click\n");
  test_bursts_are_rebuilt();
  test_crackle_is_taken_out();
  test_drums_at_192();
  if (g_failures == 0) {
    std::printf("denoise click: ok\n");
    return 0;
  }
  std::printf("\n%d check(s) failed\n", g_failures);
  return 1;
}
