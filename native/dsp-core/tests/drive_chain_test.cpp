/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Saturation inside the rack (`drive.h`, `chain_eq_drive.cpp`): the stage's
 * dial and each band's own, measured through the whole chain the engine
 * runs. Each claim beside its control: a rack with no drive is the rack it
 * always was; the harmonics' order follows the dial; the level does not;
 * nothing folds back; a band drives its own range and nothing else, on the
 * ear it is kept to; a dial turned mid-song glides; and it holds at every
 * rate an output may run at.
 */

#include <algorithm>
#include <cmath>
#include <complex>
#include <cstdio>
#include <memory>
#include <vector>

#include "dsp_test_support.h"
#include "fluideq/chain.h"

namespace {

using feq_test::check;
using Chain = std::unique_ptr<FeqChain, decltype(&feq_chain_destroy)>;

constexpr double kPi = 3.14159265358979323846;
constexpr uint32_t kBlock = 480;
/**
 * Analysed after three seconds of settling — a band's lift follows over
 * 1.5 s, the level match over 0.4 — over a power of two for the FFT.
 */
constexpr double kSettleSeconds = 3.0;
constexpr size_t kWindow = 1u << 16;

size_t settle_of(double rate) {
  return static_cast<size_t>(kSettleSeconds * rate);
}

struct Stereo {
  std::vector<float> left;
  std::vector<float> right;
};

/** A bin's exact frequency, so a tone lands on one bin and leaks nowhere. */
double on_bin(double hz, double rate) {
  const double bin = rate / static_cast<double>(kWindow);
  return std::round(hz / bin) * bin;
}

Stereo tones(double rate, std::initializer_list<std::pair<double, double>> list) {
  Stereo out;
  out.left.assign(settle_of(rate) + kWindow, 0.0f);
  for (size_t i = 0; i < out.left.size(); ++i) {
    double sum = 0.0;
    for (const auto& [hz, dbfs] : list) {
      sum += std::pow(10.0, dbfs / 20.0) *
             std::sin(2.0 * kPi * hz * static_cast<double>(i) / rate);
    }
    out.left[i] = static_cast<float>(sum);
  }
  out.right = out.left;
  return out;
}

FeqChainSettings rack(double stage) {
  FeqChainSettings settings{};
  feq_chain_settings_defaults(&settings);
  settings.enabled = 1;
  settings.eq.enabled = 1;
  settings.eq.fuzz_amount = stage;
  // Fifteen flat bells, as a rack opens: the drive is all that is heard.
  settings.eq.band_count = 15;
  const double centres[15] = {25,  40,  63,  100,  160,  250,  400,  630,
                              1000, 1600, 2500, 4000, 6300, 10000, 16000};
  for (uint32_t band = 0; band < 15; ++band) {
    settings.eq.bands[band] = FeqChainEqBand{};
    settings.eq.bands[band].enabled = 1;
    settings.eq.bands[band].type = FEQ_FILTER_PK;
    settings.eq.bands[band].frequency = centres[band];
    settings.eq.bands[band].quality = 1.4;
    settings.eq.bands[band].threshold_db = -24;
  }
  return settings;
}

FeqChainSettings band_rack(uint32_t band, double hz, double drive, int ear) {
  FeqChainSettings settings = rack(0.0);
  settings.eq.bands[band].frequency = hz;
  settings.eq.bands[band].quality = 1.0;
  settings.eq.bands[band].drive = drive;
  settings.eq.bands[band].ear = ear;
  return settings;
}

Chain make(const FeqChainSettings& settings, double rate) {
  Chain chain(feq_chain_create(rate, 2, kBlock), feq_chain_destroy);
  feq_chain_configure(chain.get(), &settings);
  return chain;
}

void play(FeqChain* chain, Stereo& sound) {
  for (size_t at = 0; at + kBlock <= sound.left.size(); at += kBlock) {
    float* planes[2] = {sound.left.data() + at, sound.right.data() + at};
    feq_chain_process(chain, planes, kBlock);
  }
}

Stereo through(const FeqChainSettings& settings, Stereo sound,
               double rate = feq_test::kRate) {
  Chain chain = make(settings, rate);
  play(chain.get(), sound);
  return sound;
}

/** Power at each bin of the analysed window (Hann). */
std::vector<double> spectrum(const std::vector<float>& samples) {
  std::vector<std::complex<double>> a(kWindow);
  for (size_t i = 0; i < kWindow; ++i) {
    const double hann =
        0.5 - 0.5 * std::cos(2.0 * kPi * static_cast<double>(i) / kWindow);
    a[i] = samples[samples.size() - kWindow + i] * hann;
  }
  for (size_t i = 1, j = 0; i < kWindow; ++i) {
    size_t bit = kWindow >> 1;
    for (; (j & bit) != 0; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) std::swap(a[i], a[j]);
  }
  for (size_t length = 2; length <= kWindow; length <<= 1) {
    const double angle = -2.0 * kPi / static_cast<double>(length);
    const std::complex<double> turn(std::cos(angle), std::sin(angle));
    for (size_t i = 0; i < kWindow; i += length) {
      std::complex<double> w(1.0);
      for (size_t k = 0; k < length / 2; ++k) {
        const auto u = a[i + k];
        const auto v = a[i + k + length / 2] * w;
        a[i + k] = u + v;
        a[i + k + length / 2] = u - v;
        w *= turn;
      }
    }
  }
  std::vector<double> power(kWindow / 2);
  for (size_t b = 0; b < power.size(); ++b) power[b] = std::norm(a[b]);
  return power;
}

/** A tone's level from its bin and the two beside it (Hann's main lobe). */
double level_at(const std::vector<double>& power, double hz, double rate) {
  const auto bin = static_cast<size_t>(std::lround(hz * kWindow / rate));
  if (bin + 1 >= power.size()) return -400.0;
  const double sum = power[bin - 1] + power[bin] + power[bin + 1];
  return 10.0 * std::log10(std::max(sum, 1e-40));
}

/** Everything that is not the tone, a harmonic of it, or DC, in dB re it. */
double folded_db(const std::vector<double>& power, double hz, double rate) {
  const double bin_hz = rate / static_cast<double>(kWindow);
  double tone = 0.0;
  double rest = 0.0;
  for (size_t b = 3; b < power.size(); ++b) {
    const double f = static_cast<double>(b) * bin_hz;
    const double harmonic = std::round(f / hz);
    const bool on_harmonic =
        harmonic >= 1.0 && std::fabs(f - harmonic * hz) <= 2.5 * bin_hz;
    if (on_harmonic && harmonic == 1.0) {
      tone += power[b];
    } else if (!on_harmonic) {
      rest += power[b];
    }
  }
  return 10.0 * std::log10(std::max(rest, 1e-40) / tone);
}

double rms_db(const std::vector<float>& samples) {
  double sum = 0.0;
  for (size_t i = samples.size() - kWindow; i < samples.size(); ++i) {
    sum += static_cast<double>(samples[i]) * samples[i];
  }
  return 10.0 * std::log10(sum / static_cast<double>(kWindow));
}

uint32_t latency_of(const FeqChainSettings& settings) {
  Chain chain = make(settings, feq_test::kRate);
  return feq_chain_latency_frames(chain.get());
}

void no_drive_is_the_rack_it_always_was() {
  std::printf("no drive anywhere is the rack it always was\n");
  const Stereo dry = tones(feq_test::kRate, {{997.0, -6.0}, {63.0, -12.0}});
  // Every dial at none: no round trip, so no delay, as before the drive.
  const uint32_t plain_delay = latency_of(rack(0.0));
  const uint32_t none_delay = latency_of(band_rack(6, 300.0, 0.0, 0));
  const uint32_t band_delay = latency_of(band_rack(6, 300.0, 0.5, 0));
  const uint32_t stage_delay = latency_of(rack(0.3));
  std::printf("  delay: %u none, %u a band's dial at none, %u a band driven, "
              "%u the stage driven\n",
              plain_delay, none_delay, band_delay, stage_delay);
  check(none_delay == plain_delay, "a band at none costs no delay");
  check(band_delay == plain_delay + 46 && stage_delay == band_delay,
        "a band driven costs the stage's round trip, counted, and no more");
  const Stereo plain = through(rack(0.0), dry);
  // Control: a band turned up changes the sound.
  const Stereo turned = through(band_rack(6, 300.0, 0.5, 0), dry);
  check(turned.left != plain.left, "control: the band turned up changes it");
  // And a band switched off with its dial up drives nothing either.
  FeqChainSettings off = band_rack(6, 300.0, 1.0, 0);
  off.eq.bands[6].enabled = 0;
  const Stereo silent = through(off, dry);
  FeqChainSettings off_plain = rack(0.0);
  off_plain.eq.bands[6].enabled = 0;
  const Stereo silent_plain = through(off_plain, dry);
  check(silent.left == silent_plain.left,
        "a band switched off drives nothing, whatever its dial");
}

void the_order_follows_the_dial() {
  std::printf("the stage: warmth first, edge last, the level held\n");
  const double rate = feq_test::kRate;
  const double hz = on_bin(1000.0, rate);
  const Stereo dry = tones(rate, {{hz, -6.0}});
  const auto measure = [&](double amount, double* h2, double* h3,
                           double* fundamental) {
    const auto power = spectrum(through(rack(amount), dry).left);
    const double one = level_at(power, hz, rate);
    *h2 = level_at(power, 2 * hz, rate) - one;
    *h3 = level_at(power, 3 * hz, rate) - one;
    *fundamental = one - level_at(spectrum(dry.left), hz, rate);
  };
  double h2 = 0, h3 = 0, gain = 0;
  measure(0.0, &h2, &h3, &gain);
  std::printf("  none: H2 %.1f dB\n", h2);
  check(h2 < -100.0, "control: no harmonic with the dial at none");
  double last_h2 = -200.0;
  for (const double amount : {0.05, 0.25, 0.54, 1.0}) {
    measure(amount, &h2, &h3, &gain);
    std::printf("  %3.0f%%: H2 %6.1f dB, H3 %6.1f dB, the tone %+.2f dB\n",
                amount * 100.0, h2, h3, gain);
    check(h2 > last_h2 + 4.0, "every turn of the dial adds a harmonic more");
    check(std::fabs(gain) < 0.25, "the tone keeps its level");
    if (amount <= 0.25) {
      check(h2 > h3 + 15.0, "low on the dial the second harmonic leads");
    }
    if (amount == 1.0) {
      check(std::fabs(h2 - h3) < 4.0,
            "at the full turn the third has caught up with it");
      check(h2 < -15.0, "and it is still colour, not a wall of distortion");
    }
    last_h2 = h2;
  }
}

void the_loudness_holds() {
  std::printf("the loudness holds on noise shaped like music\n");
  feq_test::Signal pink =
      feq_test::pink_stereo(settle_of(feq_test::kRate) + kWindow, false);
  feq_test::normalise(pink.left, 0.9);
  feq_test::normalise(pink.right, 0.9);
  const Stereo dry{pink.left, pink.right};
  const double before = rms_db(through(rack(0.0), dry).left);
  for (const double amount : {0.25, 0.54, 1.0}) {
    const double after = rms_db(through(rack(amount), dry).left);
    std::printf("  %3.0f%%: %+.3f dB\n", amount * 100.0, after - before);
    check(std::fabs(after - before) < 0.3,
          "turning the dial does not turn the sound up or down");
  }
  FeqChainSettings unmatched = band_rack(6, 300.0, 1.0, 0);
  const double band = rms_db(through(unmatched, dry).left);
  std::printf("  a band at 100%%: %+.3f dB\n", band - before);
  check(std::fabs(band - before) < 0.3, "nor does a band's");
}

void nothing_folds_back() {
  std::printf("nothing folds back, driven hard near the top\n");
  const double rate = feq_test::kRate;
  const double hz = on_bin(9000.0, rate);
  const Stereo dry = tones(rate, {{hz, -6.0}});
  const double band =
      folded_db(spectrum(through(band_rack(13, hz, 0.54, 0), dry).left), hz,
                rate);
  const double band_full =
      folded_db(spectrum(through(band_rack(13, hz, 1.0, 0), dry).left), hz,
                rate);
  const double stage = folded_db(
      spectrum(through(rack(1.0), tones(rate, {{on_bin(5000.0, rate), -6.0}}))
                   .left),
      on_bin(5000.0, rate), rate);
  std::printf("  a band at 9 kHz: %.1f dB at 54%%, %.1f dB at 100%%; the stage "
              "at 5 kHz, 100%%: %.1f dB\n",
              band, band_full, stage);
  // At the base rate, with the same integration, the 54% band folded back
  // at -39 dB: the round trip is what this holds.
  check(band < -85.0, "a band at 54% at 9 kHz folds nothing back over -85 dB");
  check(band_full < -70.0 && stage < -70.0,
        "turned all the way, nothing folds back over -70 dB");
}

void a_band_drives_its_own_range() {
  std::printf("a band drives its own range and nothing else\n");
  const double rate = feq_test::kRate;
  const double low = on_bin(300.0, rate);
  const double high = on_bin(5000.0, rate);
  const Stereo dry = tones(rate, {{low, -9.0}, {high, -9.0}});
  const auto power = spectrum(through(band_rack(6, low, 0.6, 0), dry).left);
  const double low_h2 = level_at(power, 2 * low, rate) - level_at(power, low, rate);
  const double high_h2 =
      level_at(power, 2 * high, rate) - level_at(power, high, rate);
  // Control: the same drive on a band at the high tone.
  const auto other = spectrum(through(band_rack(11, high, 0.6, 0), dry).left);
  const double moved =
      level_at(other, 2 * high, rate) - level_at(other, high, rate);
  std::printf("  300 Hz band: H2 of 300 Hz %.1f dB, of 5 kHz %.1f dB; a 5 kHz "
              "band: H2 of 5 kHz %.1f dB\n",
              low_h2, high_h2, moved);
  check(low_h2 > -50.0, "the band's own tone gains its harmonic");
  check(high_h2 < low_h2 - 30.0, "a tone outside the band gains next to none");
  check(moved > high_h2 + 30.0,
        "control: driving a band at the other tone drives that one");
}

void a_band_kept_to_one_ear() {
  std::printf("a band kept to the left drives the left alone\n");
  const double rate = feq_test::kRate;
  const double hz = on_bin(300.0, rate);
  const Stereo out = through(band_rack(6, hz, 1.0, 1), tones(rate, {{hz, -6.0}}));
  const auto left = spectrum(out.left);
  const auto right = spectrum(out.right);
  const double l = level_at(left, 2 * hz, rate) - level_at(left, hz, rate);
  const double r = level_at(right, 2 * hz, rate) - level_at(right, hz, rate);
  std::printf("  H2 left %.1f dB, right %.1f dB\n", l, r);
  check(l > -40.0, "the left is driven");
  check(r < -100.0, "the right is not");
}

/** As the engine readies a rack: configured, one silent block, its start. */
Chain prepared(const FeqChainSettings& settings, double rate) {
  Chain chain = make(settings, rate);
  std::vector<float> silence(static_cast<size_t>(kBlock) * 2, 0.0f);
  float* planes[2] = {silence.data(), silence.data() + kBlock};
  feq_chain_process(chain.get(), planes, kBlock);
  feq_chain_reset(chain.get(), FEQ_CHAIN_RESET_STREAM_START);
  return chain;
}

/** The RMS of `one` less `other` over [from, to). */
double rms_apart(const std::vector<float>& one, const std::vector<float>& other,
                 size_t from, size_t to) {
  double sum = 0.0;
  for (size_t i = from; i < to; ++i) {
    const double gap = static_cast<double>(one[i]) - other[i];
    sum += gap * gap;
  }
  return std::sqrt(sum / static_cast<double>(to - from));
}

void a_turn_mid_song_arrives() {
  std::printf("a band's dial turned up while it plays arrives whole\n");
  // As the engine hands an edit over: a new rack takes the old one's state.
  // The stage is already driven, so the delay is the same on both sides and
  // the handover is the one taken (a rack with another delay crosses over).
  // How it comes in — the rack's 20 ms crossing, then the drive's own glide
  // — is held by `drive_test`, on the drive alone.
  const double rate = feq_test::kRate;
  const Stereo dry = tones(rate, {{97.0, -6.0}});
  FeqChainSettings before = rack(0.3);
  FeqChainSettings after = before;
  after.eq.bands[2].frequency = 97.0;
  after.eq.bands[2].drive = 1.0;
  const size_t half = (dry.left.size() / 2 / kBlock) * kBlock;

  Stereo sound = dry;
  Chain first = prepared(before, rate);
  Chain second = prepared(after, rate);
  for (size_t at = 0; at + kBlock <= sound.left.size(); at += kBlock) {
    if (at == half) {
      check(feq_chain_transfer_state(second.get(), first.get()) != 0,
            "the new rack takes the old one's state");
    }
    FeqChain* playing = at < half ? first.get() : second.get();
    float* planes[2] = {sound.left.data() + at, sound.right.data() + at};
    feq_chain_process(playing, planes, kBlock);
  }
  const Stereo a = through(before, dry);
  const Stereo b = through(after, dry);
  const size_t ms = static_cast<size_t>(rate / 1000.0);
  // What the band adds, against the rack before it, once it has arrived.
  const double whole =
      rms_apart(b.left, a.left, half + 60 * ms, half + 160 * ms);
  const double before_turn =
      rms_apart(sound.left, a.left, half - 100 * ms, half) / whole;
  const double later =
      rms_apart(sound.left, a.left, half + 60 * ms, half + 160 * ms) / whole;
  std::printf("  the band's addition before the turn %.3f of its whole, "
              "60 ms after %.3f\n",
              before_turn, later);
  check(before_turn < 0.01, "control: nothing of it before the turn");
  check(std::fabs(later - 1.0) < 0.1, "it has arrived whole within 60 ms");
}

void it_holds_at_every_rate() {
  std::printf("the same at every rate an output runs at\n");
  for (const double rate : {44100.0, 48000.0, 88200.0, 96000.0, 176400.0,
                            192000.0, 352800.0, 384000.0}) {
    const double hz = on_bin(1000.0, rate);
    const Stereo dry = tones(rate, {{hz, -6.0}});
    const auto power = spectrum(through(rack(0.54), dry, rate).left);
    const double one = level_at(power, hz, rate);
    const double h2 = level_at(power, 2 * hz, rate) - one;
    const double gain = one - level_at(spectrum(dry.left), hz, rate);
    std::printf("  %6.0f Hz: H2 %.1f dB, the tone %+.2f dB\n", rate, h2, gain);
    check(h2 > -40.0 && h2 < -20.0, "the same colour at this rate");
    check(std::fabs(gain) < 0.25, "the same level at this rate");
  }
}

}  // namespace

int main() {
  no_drive_is_the_rack_it_always_was();
  the_order_follows_the_dial();
  the_loudness_holds();
  nothing_folds_back();
  a_band_drives_its_own_range();
  a_band_kept_to_one_ear();
  a_turn_mid_song_arrives();
  it_holds_at_every_rate();
  return feq_test::finish();
}
