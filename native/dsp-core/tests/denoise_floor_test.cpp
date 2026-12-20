/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The hiss stage's live floor: what it reads, at every rate, and what it is
 * held to (`denoise_floor.h`). Each claim stands beside the control that would
 * fail it.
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

std::vector<float> white(double rate, double seconds, double amplitude, uint32_t seed) {
  Uniform source(seed);
  std::vector<float> signal(static_cast<size_t>(rate * seconds));
  for (float& sample : signal) {
    sample = static_cast<float>(amplitude * source.next());
  }
  return signal;
}

/** White noise through a one-pole low-pass at about 40 Hz: 6 dB an octave. */
std::vector<float> brown(double rate, double seconds, double gain, uint32_t seed) {
  Uniform source(seed);
  const double pole = std::exp(-2.0 * kPi * 40.0 / rate);
  std::vector<float> signal(static_cast<size_t>(rate * seconds));
  double memory = 0.0;
  for (float& sample : signal) {
    memory = pole * memory + (1.0 - pole) * source.next();
    sample = static_cast<float>(gain * memory);
  }
  return signal;
}

/** How far the reported floor sits from `expected_db`, 1-10 kHz. */
struct FloorError {
  double mean = 0.0;
  double worst = 0.0;
};

FloorError floor_error(const FeqDenoiseReport& report, double expected_db) {
  FloorError error;
  uint32_t count = 0;
  for (uint32_t band = 0; band < FEQ_DENOISE_PROFILE_BANDS; band += 1) {
    const double hz = feq_denoise_band_hz(band);
    if (hz >= 1000.0 && hz <= 10000.0) {
      const double off = report.floor_bands_db[band] - expected_db;
      error.mean += off;
      error.worst = std::max(error.worst, std::fabs(off));
      count += 1;
    }
  }
  error.mean /= static_cast<double>(std::max(1u, count));
  return error;
}

/**
 * White hiss is read at its own level and taken out, at all eight rates, with
 * no musical noise left behind.
 *
 * The floor is a density, so the same hiss reads the same number whatever the
 * rate: sigma^2 over half the rate. Every tier of the tracker is counted in
 * frames per second derived from the hop, and the 352.8 and 384 kHz windows
 * are 16384 long; a bias or a time constant written for one rate shows here
 * as a floor that is right at 48 kHz and several decibels off at 384.
 *
 * Two bounds, because a floor is wrong in two ways. Its mean over the bands
 * is the bias, which the minimum's correction (`denoise_floor_bias_db`) has
 * to take out at every rate. One band's distance is the minimum's own scatter
 * in a single report: measured, up to 2.0 dB in one quarter-octave band at
 * 48 kHz, and 1.3-1.5 at the other seven rates.
 */
void test_white_hiss_at_every_rate() {
  constexpr double kAmplitude = 0.01;
  for (const double rate : kRates) {
    const std::vector<float> input = white(rate, 10.0, kAmplitude, 7u);
    const Run run = run_at(rate, hiss_only(1.0, -24.0), input);
    const double expected_db =
        10.0 * std::log10(kAmplitude * kAmplitude / 3.0 / (rate * 0.5));
    const FloorError error = floor_error(run.report, expected_db);
    const size_t from = static_cast<size_t>(rate * 7.0);
    const double change = band_db(run.output, rate, 2000.0, 6000.0, from + run.latency, 2.5) -
                          band_db(input, rate, 2000.0, 6000.0, from, 2.5);
    const double peaks_in = peakiness_db(input, rate, 2000.0, 6000.0, from, 2.5);
    const double peaks_out =
        peakiness_db(run.output, rate, 2000.0, 6000.0, from + run.latency, 2.5);
    std::printf("     %.1f kHz\n", rate / 1000.0);
    measured("floor's mean error, dB", error.mean);
    measured("floor's worst band, dB", error.worst);
    measured("hiss change 2-6 kHz, dB", change);
    measured("peaks over median in, dB", peaks_in);
    measured("peaks over median out, dB", peaks_out);
    check(std::fabs(error.mean) < 0.5, "white: the floor reads the hiss within 0.5 dB");
    check(error.worst < 2.5, "white: and no band of it strays 2.5 dB");
    check(change < -15.0, "white: the hiss goes down by more than 15 dB");
    check(peaks_out < peaks_in + 3.0, "white: what is left is no peakier than the hiss");
  }

  // POSITIVE CONTROL for the floor: the reading moves with the hiss. A floor
  // stuck at one number, or one read off the dial, would pass the check above
  // for one level and fail here.
  const Run louder = run_at(48000.0, hiss_only(1.0, -24.0), white(48000.0, 10.0, 2.0 * kAmplitude, 7u));
  const Run quieter = run_at(48000.0, hiss_only(1.0, -24.0), white(48000.0, 10.0, kAmplitude, 7u));
  uint32_t at_4k = 0;
  while (at_4k + 1 < FEQ_DENOISE_PROFILE_BANDS && feq_denoise_band_hz(at_4k) < 4000.0) {
    at_4k += 1;
  }
  const double step = louder.report.floor_bands_db[at_4k] - quieter.report.floor_bands_db[at_4k];
  measured("floor step for 6.02 dB more hiss", step);
  check(std::fabs(step - 6.02) < 0.5,
        "white: POSITIVE CONTROL, twice the hiss reads 6 dB higher");

  // POSITIVE CONTROL for the peak probe: residue with musical noise in it —
  // the hiss 30 dB down and short tones dotted through it, as a gain that
  // let single bins through would leave — measures well over the hiss.
  const double rate = 48000.0;
  std::vector<float> musical = white(rate, 4.0, kAmplitude * 0.03, 9u);
  Uniform pick(11u);
  for (size_t at = 0; at + 2400 < musical.size(); at += 480) {
    const double hz = 2000.0 + 4000.0 * (0.5 + 0.5 * pick.next());
    for (uint32_t i = 0; i < 1440; i += 1) {
      const double envelope = 0.5 - 0.5 * std::cos(2.0 * kPi * i / 1440.0);
      musical[at + i] += static_cast<float>(kAmplitude * 0.3 * envelope *
                                            std::sin(2.0 * kPi * hz * i / rate));
    }
  }
  const double musical_peaks = peakiness_db(musical, rate, 2000.0, 6000.0, 0, 4.0);
  measured("peaks over median, musical noise", musical_peaks);
  check(musical_peaks > peakiness_db(white(rate, 4.0, kAmplitude, 9u), rate, 2000.0, 6000.0, 0, 4.0) + 3.0,
        "white: POSITIVE CONTROL, the peak probe sees musical noise");
}

/**
 * A dense, moving low-mid part stays, and only the limit is what keeps it.
 *
 * Twelve partials between 220 and 990 Hz, each swelling and fading by 4 dB at
 * its own rate, over hiss 50 dB under them: the kind of bed a minimum takes
 * for the floor, because it never stops. Held to the shape the hiss sets
 * between 1.5 and 8 kHz, the floor cannot climb to it — and the chord is
 * steady enough to pass as a gap every few seconds, so this also holds the
 * gap's band reading (`kDenoiseFloorGapBandOctaves`): read bin by bin, the
 * chord lost 15.6 dB here; read in bands, 2.0; with only the bands that
 * flicker like noise read (`kDenoiseFloorGapRoughness`), nothing. The
 * control is the same part moved above 9 kHz, past every limit, where the
 * tracker does read it as floor and takes it down — the method's own limit,
 * which is why the shape exists.
 */
std::vector<float> partials(double rate, double seconds, double lowest_hz, uint32_t seed) {
  std::vector<float> signal = white(rate, seconds, 0.0003, seed);
  for (uint32_t p = 0; p < 12; p += 1) {
    const double hz = lowest_hz * std::pow(4.5, p / 11.0);
    const double swell_hz = 0.6 + 0.23 * p;
    for (size_t i = 0; i < signal.size(); i += 1) {
      const double t = static_cast<double>(i) / rate;
      const double level = 0.02 * std::pow(10.0, 0.2 * std::sin(2.0 * kPi * swell_hz * t + p));
      signal[i] += static_cast<float>(level * std::sin(2.0 * kPi * hz * t + 0.7 * p));
    }
  }
  return signal;
}

void test_shape_limit_keeps_a_dense_low_mid() {
  const double rate = 48000.0;
  const FeqDenoiseSettings settings = hiss_only(1.0, -24.0);
  const size_t from = static_cast<size_t>(rate * 12.0);

  const std::vector<float> low = partials(rate, 16.0, 220.0, 3u);
  const Run low_run = run_at(rate, settings, low);
  const double kept = band_db(low_run.output, rate, 200.0, 1100.0, from + low_run.latency, 3.5) -
                      band_db(low, rate, 200.0, 1100.0, from, 3.5);
  measured("dense low mid, change dB", kept);
  check(kept > -0.5, "shape: a dense low mid loses under 0.5 dB");

  const std::vector<float> top = partials(rate, 16.0, 9000.0, 3u);
  const Run top_run = run_at(rate, settings, top);
  const double taken = band_db(top_run.output, rate, 9000.0, 20000.0, from + top_run.latency, 3.5) -
                       band_db(top, rate, 9000.0, 20000.0, from, 3.5);
  measured("same part above 9 kHz, change dB", taken);
  check(taken < kept - 3.0,
        "shape: POSITIVE CONTROL, the same part above every limit is taken down");
}

/**
 * A steep noise is read off a gap, and only a gap lifts the limit to it.
 *
 * Brown noise alone is a gap from its first half second: steady within a
 * decibel, on its own floor. The limit then gives way to the noise's measured
 * shape and the low mids come down with the rest. The control is the same
 * noise swelling by 2 dB at 1.5 Hz — never steady for half a second, so never
 * a gap — whose low mids the 3 dB-an-octave limit holds, while its treble is
 * taken out as before.
 */
void test_a_gap_reads_a_steep_noise() {
  const double rate = 48000.0;
  const FeqDenoiseSettings settings = hiss_only(1.0, -24.0);
  const size_t from = static_cast<size_t>(rate * 8.0);

  const std::vector<float> steady = brown(rate, 12.0, 0.3, 5u);
  std::vector<float> moving = steady;
  for (size_t i = 0; i < moving.size(); i += 1) {
    const double t = static_cast<double>(i) / rate;
    moving[i] *= static_cast<float>(std::pow(10.0, 0.1 * std::sin(2.0 * kPi * 1.5 * t)));
  }
  const Run steady_run = run_at(rate, settings, steady);
  const Run moving_run = run_at(rate, settings, moving);
  const auto change = [&](const Run& run, const std::vector<float>& input, double low, double high) {
    return band_db(run.output, rate, low, high, from + run.latency, 3.5) -
           band_db(input, rate, low, high, from, 3.5);
  };
  const double steady_low = change(steady_run, steady, 300.0, 700.0);
  const double moving_low = change(moving_run, moving, 300.0, 700.0);
  const double moving_high = change(moving_run, moving, 3000.0, 8000.0);
  measured("steady brown 300-700 Hz, dB", steady_low);
  measured("swelling brown 300-700 Hz, dB", moving_low);
  measured("swelling brown 3-8 kHz, dB", moving_high);
  check(steady_low < -10.0, "gap: a steady brown noise loses its low mids too");
  check(moving_low > steady_low + 6.0,
        "gap: POSITIVE CONTROL, without a gap the limit holds the low mids");
  check(moving_high < -10.0, "gap: and the swelling noise's treble still goes");
}

/**
 * Digital silence is not a floor; a quiet noise is.
 *
 * A paused player sends zeros. Taken as the floor, the minimum would hold
 * nothing for its whole look-back and the hiss that resumes after it would
 * pass untouched for eighteen seconds. The control is the same pause filled
 * with noise at -95 dBFS, over the -110 dBFS line: a floor, read as one, and
 * a hiss that rises out of it is followed only as slowly as the method says.
 */
void test_silence_is_not_a_floor() {
  const double rate = 48000.0;
  const FeqDenoiseSettings settings = hiss_only(1.0, -24.0);
  std::vector<float> paused = white(rate, 14.0, 0.01, 13u);
  std::vector<float> quiet = paused;
  Uniform faint(17u);
  for (size_t i = static_cast<size_t>(rate * 4.0); i < static_cast<size_t>(rate * 10.0); i += 1) {
    paused[i] = 0.0f;
    quiet[i] = static_cast<float>(0.0000306 * faint.next());
  }
  const size_t from = static_cast<size_t>(rate * 11.0);
  const Run paused_run = run_at(rate, settings, paused);
  const Run quiet_run = run_at(rate, settings, quiet);
  const double after_silence =
      band_db(paused_run.output, rate, 2000.0, 6000.0, from + paused_run.latency, 1.0) -
      band_db(paused, rate, 2000.0, 6000.0, from, 1.0);
  const double after_quiet =
      band_db(quiet_run.output, rate, 2000.0, 6000.0, from + quiet_run.latency, 1.0) -
      band_db(quiet, rate, 2000.0, 6000.0, from, 1.0);
  measured("hiss 1-2 s after silence, dB", after_silence);
  measured("hiss 1-2 s after a -95 dBFS pause, dB", after_quiet);
  check(after_silence < -15.0, "silence: the hiss after a pause goes at once");
  check(after_quiet > after_silence + 6.0,
        "silence: POSITIVE CONTROL, a real quiet floor is held as one");
}

/**
 * A handover carries the floor, its gaps and everything else the tracker
 * learned: the stage that takes over plays exactly what the one before would
 * have. The control is a fresh stage started at the same moment, which has
 * to learn the floor again and plays something else.
 */
void test_handover_carries_the_floor() {
  const double rate = 48000.0;
  const FeqDenoiseSettings settings = hiss_only(1.0, -24.0);
  const std::vector<float> input = brown(rate, 10.0, 0.3, 19u);
  const Run reference = run_at(rate, settings, input);

  FeqDenoise* playing = feq_denoise_create(rate, 2, kBlock);
  feq_denoise_configure(playing, &settings);
  FeqDenoise* fresh = nullptr;
  std::vector<float> left = input;
  std::vector<float> right = input;
  std::vector<float> fresh_left = input;
  std::vector<float> fresh_right = input;
  const size_t switch_at = static_cast<size_t>(rate * 6.0) / kBlock * kBlock;
  int carried = 0;
  for (size_t at = 0; at + kBlock <= input.size(); at += kBlock) {
    if (at == switch_at) {
      FeqDenoise* next = feq_denoise_create(rate, 2, kBlock);
      feq_denoise_configure(next, &settings);
      carried = feq_denoise_transfer_state(next, playing);
      feq_denoise_destroy(playing);
      playing = next;
      fresh = feq_denoise_create(rate, 2, kBlock);
      feq_denoise_configure(fresh, &settings);
    }
    float* channels[2] = {left.data() + at, right.data() + at};
    feq_denoise_process(playing, channels, kBlock);
    if (fresh != nullptr) {
      float* fresh_channels[2] = {fresh_left.data() + at, fresh_right.data() + at};
      feq_denoise_process(fresh, fresh_channels, kBlock);
    }
  }
  feq_denoise_destroy(playing);
  feq_denoise_destroy(fresh);

  double handed = 0.0;
  double restarted = 0.0;
  const size_t from = switch_at + static_cast<size_t>(rate * 0.5);
  for (size_t i = from; i < from + static_cast<size_t>(rate); i += 1) {
    handed = std::max(handed, std::fabs(static_cast<double>(left[i]) - reference.output[i]));
    restarted = std::max(restarted, std::fabs(static_cast<double>(fresh_left[i]) - reference.output[i]));
  }
  measured("fresh stage's largest difference", restarted);
  check(carried == 1, "handover: the state is taken");
  check(handed == 0.0, "handover: what follows is the reference, sample for sample");
  check(restarted > 0.001, "handover: POSITIVE CONTROL, a fresh stage plays something else");
}

/**
 * A scan is held under what the live floor reads, once that floor has covered
 * its short look-back (`scanned_noise`).
 *
 * The scan here claims every band is noise as loud as anything could be, the
 * way a scan of a clean master reads its quiet treble as the floor. The music
 * is a 3 kHz tone on for half of every second over quiet hiss: the live floor
 * finds the hiss between the notes and reads the notes as music. The control
 * is the same run in its first second and a half, where the scan alone
 * decides and takes the note down by the whole dial; both windows sit on the
 * same part of the envelope.
 */
void test_a_scan_is_held_under_the_live_floor() {
  const double rate = 48000.0;
  Uniform source(53u);
  std::vector<float> music(static_cast<size_t>(rate * 6.0));
  for (size_t i = 0; i < music.size(); i += 1) {
    const double t = static_cast<double>(i) / rate;
    const double envelope = std::max(0.0, std::sin(2.0 * kPi * t));
    music[i] = static_cast<float>(0.3 * envelope * std::sin(2.0 * kPi * 3000.0 * t) +
                                  0.0003 * source.next());
  }
  FeqNoiseProfile profile{};
  for (uint32_t band = 0; band < FEQ_DENOISE_PROFILE_BANDS; band += 1) {
    profile.bands_db[band] = -30.0;
  }
  profile.floor_dbfs = -10.0;
  FeqDenoiseSettings settings = hiss_only(1.0, -12.0);
  settings.profile_source = FEQ_DENOISE_PROFILE_SCANNED;
  const Run run = run_at(rate, settings, music, &profile);

  const auto change = [&](double from_seconds) {
    const size_t from = static_cast<size_t>(rate * from_seconds);
    return band_db(run.output, rate, 2800.0, 3200.0, from + run.latency, 0.4) -
           band_db(music, rate, 2800.0, 3200.0, from, 0.4);
  };
  const double held = change(4.05);
  const double alone = change(1.05);
  measured("note once the live floor has its look-back, dB", held);
  measured("note while the scan alone decides, dB", alone);
  check(held > -1.0, "scan: held under the live floor, the note is kept");
  check(alone < -6.0, "scan: POSITIVE CONTROL, the scan alone takes the note down");
}

}  // namespace

int main() {
  std::printf("fluideq denoise floor\n");
  test_white_hiss_at_every_rate();
  test_shape_limit_keeps_a_dense_low_mid();
  test_a_gap_reads_a_steep_noise();
  test_silence_is_not_a_floor();
  test_handover_carries_the_floor();
  test_a_scan_is_held_under_the_live_floor();
  if (g_failures == 0) {
    std::printf("denoise floor: ok\n");
    return 0;
  }
  std::printf("\n%d check(s) failed\n", g_failures);
  return 1;
}
