/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "fluideq/drive.h"

#include <algorithm>
#include <cmath>

namespace {

/*
 * THE VOICING. Every number that decides how Saturation sounds is here, and
 * nothing else in the file is taste: retune by ear here, then re-run
 * `drive_test` (it measures the dial's taper, the harmonics' order, the
 * level and the aliasing, not these values).
 *
 * Chosen on 2026-12-15 against today's Fuzz on a -6 dBFS sine and on three
 * finished songs (Hotel California, What's Going On, Superstition); not
 * listened to yet by the maintainer, whose ears decide.
 */

/**
 * How hard the dial pushes the region, in dB: -40 at the first notch, -6 at
 * 54%, +6 at the full turn, along the square root of the dial. On the three
 * songs that added -58 dB at 1%, -52 at 5%, -45 at 15%, -40 at 25%, -30 at
 * 54% and -19 at 100%: every step of the dial about as audible as the one
 * before. A straight line from -20 put a third of the change in the first
 * tenth of the travel.
 */
constexpr double kPushDbAtNone = -40.0;
constexpr double kPushDbAtFull = 6.0;

/**
 * The curve's offset at the bottom and at the top of the dial. Off centre,
 * the curve makes even harmonics; the offset falls as the push rises, so the
 * second harmonic leads (H2 -37 dB, H3 -63 at 25% on a -6 dBFS sine) and the
 * third meets it only at the full turn (both -24 dB): warmth first, edge
 * last.
 */
constexpr double kBiasAtNone = 0.30;
constexpr double kBiasAtFull = 0.18;

/** What the curve makes is rolled off above this: no fizz on the cymbals. */
constexpr double kSmoothHz = 7500.0;

/**
 * The stage's region: the body of the mix. Under 40 Hz there is rumble, not
 * a note; over 6 kHz the cymbals and the esses, whose harmonics and whose
 * sums with everything else are the fizz this replaces.
 */
constexpr double kStageLowHz = 40.0;
constexpr double kStageHighHz = 6000.0;

/**
 * A band's region is lifted toward this RMS before the curve, by 15.6 dB at
 * most. A band carries a fraction of a mix's energy — a 3 kHz bell on a
 * soul record about 20 dB less than the stage's region — and at the same
 * push it drove nothing: -51 dB added at 50%. Lifted, a band at a turn
 * drives about as a mix at that turn does (-38 dB at 60% on that bell, -30
 * on a 300 Hz bell and a 120 Hz shelf).
 *
 * The region's level is followed quickly up and slowly down: a loud chorus
 * after a quiet verse takes the lift off within 50 ms instead of being
 * driven up to 15 dB too hard for a second and a half, and a quiet passage
 * gains it back over 1.5 s. A path starts as if its region stood at the
 * working level, so a band turned up, or a stream begun, comes in with no
 * lift and gains it gently; started from silence, the first second went
 * three times too far (`drive_chain_test`).
 */
constexpr double kBandWorkingRms = 0.158;  // -16 dBFS
constexpr double kBandMostLift = 6.0;
constexpr double kBandLiftRiseSeconds = 0.05;
constexpr double kBandLiftFallSeconds = 1.5;

/** The region's level is held through the curve over this long. */
constexpr double kFollowSeconds = 0.4;
/**
 * The most the level match may lift the region: where the curve has taken
 * more than 6 dB off, the drive is past colour, and making it up in full
 * would lift its noise with it.
 */
constexpr double kMostMakeUp = 2.0;

/* Not taste: how the drive keeps from clicking. */

/** A change of the dial glides over about this long instead of stepping. */
constexpr double kGlideSeconds = 0.01;
/** Under this the mix as heard is silence: the drive is taken as off. */
constexpr double kSilentMix = 1e-5;
/** What the curve's offset leaves standing at 0 Hz is taken off above this. */
constexpr double kDcHz = 8.0;
/** Under the first notch of the dial the drive fades in, from nothing. */
constexpr double kOnsetAmount = 0.01;
/**
 * Closer together than this, two samples are one point on the curve: the
 * slope between them is the curve's own there, and dividing by the step
 * would be dividing rounding by rounding.
 */
constexpr double kSameStep = 1e-6;
constexpr double kLn2 = 0.69314718055994530942;
constexpr double kPi = 3.14159265358979323846;
constexpr double kButterworthQ = 0.70710678118654752440;
/** A filter's corner is held under this share of the rate it runs at. */
constexpr double kHighestShare = 0.45;

/** ln(cosh(x)), which cosh itself overflows on long before the result does. */
double ln_cosh(double x) {
  const double size = std::fabs(x);
  return size - kLn2 + std::log1p(std::exp(-2.0 * size));
}

double one_pole_step(double hz, double sample_rate) {
  return 1.0 - std::exp(-2.0 * kPi * std::min(hz, kHighestShare * sample_rate) /
                        sample_rate);
}

double follow_step(double seconds, double sample_rate) {
  return 1.0 - std::exp(-1.0 / (seconds * sample_rate));
}

/** Inside 0 to 1, and none for a value that is not a number. */
double unit(double amount) {
  if (!(amount > 0.0)) {
    return 0.0;
  }
  return std::min(amount, 1.0);
}

/** The curve: tanh off its centre, its slope at rest made one. */
double bent(const FeqDriveSet& set, double pushed) {
  return (std::tanh(pushed + set.bias) - set.tanh_bias) * set.unslope;
}

/** Its integral from rest, so a path never played starts where it should. */
double area_under(const FeqDriveSet& set, double pushed) {
  return (ln_cosh(pushed + set.bias) - set.ln_cosh_bias -
          pushed * set.tanh_bias) *
         set.unslope;
}

double run_filter(const FeqBiquadCoefficients& c, FeqBiquadState& s,
                  double input) {
  const double out =
      c.b0 * input + c.b1 * s.x1 + c.b2 * s.x2 - c.a1 * s.y1 - c.a2 * s.y2;
  s.x2 = s.x1;
  s.x1 = input;
  s.y2 = s.y1;
  s.y1 = out;
  return out;
}

/** How hard the set pushes the path's region now: a band's lifted as well. */
double push_of(const FeqDriveSet& set, const FeqDrivePath& path) {
  if (set.adapt == 0) {
    return set.push;
  }
  // A path that has not followed anything yet stands at the working level.
  const double power = path.power_region > 0.0
                           ? path.power_region
                           : kBandWorkingRms * kBandWorkingRms;
  return set.push *
         std::min(std::max(kBandWorkingRms / std::sqrt(power), 1.0),
                  kBandMostLift);
}

/** What every drive at `amount` shares, whatever its region. */
void set_common(FeqDriveSet* set, double amount, double sample_rate) {
  feq_drive_set_off(set);
  if (!(sample_rate > 0.0)) {
    return;
  }
  set->glide_step = follow_step(kGlideSeconds, sample_rate);
  const double turned = unit(amount);
  if (turned <= 0.0) {
    return;
  }
  set->mix = std::min(1.0, turned / kOnsetAmount);
  set->push = std::pow(10.0, feq_drive_push_db(turned) / 20.0);
  set->bias = kBiasAtNone + (kBiasAtFull - kBiasAtNone) * turned;
  set->tanh_bias = std::tanh(set->bias);
  set->ln_cosh_bias = ln_cosh(set->bias);
  set->unslope = 1.0 / (1.0 - set->tanh_bias * set->tanh_bias);
  set->smooth_step = one_pole_step(kSmoothHz, sample_rate);
  set->dc_pole = 1.0 - one_pole_step(kDcHz, sample_rate);
  set->follow_step = follow_step(kFollowSeconds, sample_rate);
  set->adapt_rise_step = follow_step(kBandLiftRiseSeconds, sample_rate);
  set->adapt_fall_step = follow_step(kBandLiftFallSeconds, sample_rate);
}

}  // namespace

extern "C" {

double feq_drive_push_db(double amount) {
  return kPushDbAtNone +
         (kPushDbAtFull - kPushDbAtNone) * std::sqrt(unit(amount));
}

void feq_drive_set_off(FeqDriveSet* set) {
  if (set == nullptr) {
    return;
  }
  *set = FeqDriveSet{};
  set->push = 1.0;
  set->unslope = 1.0;
  set->region_a = FeqBiquadCoefficients{1.0, 0.0, 0.0, 0.0, 0.0};
  set->region_b = FeqBiquadCoefficients{1.0, 0.0, 0.0, 0.0, 0.0};
  // Built without a rate it has no glide to take: it is off at once.
  set->glide_step = 1.0;
}

void feq_drive_set_stage(FeqDriveSet* set, double amount, double sample_rate) {
  if (set == nullptr) {
    return;
  }
  set_common(set, amount, sample_rate);
  if (set->mix <= 0.0) {
    return;
  }
  set->region_a = feq_biquad_coefficients(FEQ_FILTER_HPQ, kStageLowHz, 0.0,
                                          kButterworthQ, sample_rate);
  set->region_b = feq_biquad_coefficients(FEQ_FILTER_LPQ, kStageHighHz, 0.0,
                                          kButterworthQ, sample_rate);
  set->has_region_b = 1;
}

void feq_drive_set_band(FeqDriveSet* set,
                        double amount,
                        FeqFilterType type,
                        double frequency,
                        double quality,
                        double sample_rate) {
  if (set == nullptr) {
    return;
  }
  set_common(set, amount, sample_rate);
  if (set->mix <= 0.0) {
    return;
  }
  const double hz =
      std::min(std::max(frequency, 10.0), kHighestShare * sample_rate);
  switch (type) {
    case FEQ_FILTER_LSC:
    case FEQ_FILTER_LPQ:
      set->region_a = feq_biquad_coefficients(FEQ_FILTER_LPQ, hz, 0.0,
                                              kButterworthQ, sample_rate);
      break;
    case FEQ_FILTER_HSC:
    case FEQ_FILTER_HPQ:
      set->region_a = feq_biquad_coefficients(FEQ_FILTER_HPQ, hz, 0.0,
                                              kButterworthQ, sample_rate);
      break;
    case FEQ_FILTER_PK:
    case FEQ_FILTER_NO:
    case FEQ_FILTER_BP:
    default:
      // No narrower than about a third of an octave (Q 4): a needle of a
      // bell drives one partial, and a lone partial's harmonics are a
      // whistle, not a colour. No wider than Q 0.3, three octaves and more.
      set->region_a = feq_biquad_coefficients(
          FEQ_FILTER_BP, hz, 0.0, std::min(std::max(quality, 0.3), 4.0),
          sample_rate);
      break;
  }
  set->has_region_b = 0;
  set->adapt = 1;
}

void feq_drive_seat(const FeqDriveSet* set, FeqDrivePath* path) {
  if (set == nullptr || path == nullptr) {
    return;
  }
  if (set->mix <= 0.0) {
    return;
  }
  path->last = *set;
  path->pushed = path->region * push_of(*set, *path);
  path->area = area_under(*set, path->pushed);
}

double feq_drive_added(const FeqDriveSet* set, FeqDrivePath* path,
                       double input) {
  if (set == nullptr || path == nullptr) {
    return 0.0;
  }
  path->mix_now += set->glide_step * (set->mix - path->mix_now);
  if (set->mix > 0.0) {
    if (path->last.mix <= 0.0) {
      // A path driven for the first time, never seated: this is its set.
      path->last = *set;
    }
  } else if (path->last.mix <= 0.0 || path->mix_now <= kSilentMix) {
    // At none and faded out, or never driven: at rest, exactly, so a dial
    // turned up again starts from nothing.
    *path = FeqDrivePath{};
    return 0.0;
  }
  // At none and still fading, the curve runs on the last set that drove it.
  const FeqDriveSet* const curve = set->mix > 0.0 ? set : &path->last;
  double region = run_filter(curve->region_a, path->region_a, input);
  if (curve->has_region_b != 0) {
    region = run_filter(curve->region_b, path->region_b, region);
  }
  if (curve->adapt != 0) {
    if (path->power_region <= 0.0) {
      path->power_region = kBandWorkingRms * kBandWorkingRms;
    }
    const double power = region * region;
    path->power_region +=
        (power > path->power_region ? curve->adapt_rise_step
                                    : curve->adapt_fall_step) *
        (power - path->power_region);
  }
  const double push = push_of(*curve, *path);
  const double pushed = region * push;
  const double area = area_under(*curve, pushed);
  const double step = pushed - path->pushed;
  // The curve's mean between the last sample and this one, which is what a
  // sampled curve should have been all along: the corners a plain curve
  // puts between two samples are what fold back as aliasing.
  const double mean = std::fabs(step) > kSameStep
                          ? (area - path->area) / step
                          : bent(*curve, 0.5 * (pushed + path->pushed));
  const double shaped = mean / push;
  // Against the region's own mean over the same stretch, so what is left is
  // only what the curve did to it.
  const double plain = 0.5 * (region + path->region);
  path->pushed = pushed;
  path->area = area;
  path->region = region;

  path->power_in += curve->follow_step * (plain * plain - path->power_in);
  path->power_out += curve->follow_step * (shaped * shaped - path->power_out);
  const double make_up =
      path->power_out > 1e-20
          ? std::min(std::max(std::sqrt(path->power_in / path->power_out), 1.0),
                     kMostMakeUp)
          : 1.0;
  const double made = shaped * make_up - plain;

  path->smooth += curve->smooth_step * (made - path->smooth);
  // A curve that is not the same both ways leaves a standing offset.
  const double level =
      path->smooth - path->dc_in + curve->dc_pole * path->dc_out;
  path->dc_in = path->smooth;
  path->dc_out = level;
  return path->mix_now * level;
}

int feq_drive_audible(const FeqDriveSet* set, const FeqDrivePath* path) {
  if (set == nullptr || path == nullptr) {
    return 0;
  }
  return set->mix > 0.0 || path->mix_now > kSilentMix ? 1 : 0;
}

}  // extern "C"
