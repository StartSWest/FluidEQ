/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The hiss stage's gain per bin: the SNR against the floor in use, the
 * decision-directed estimate, the LSA gain and the reduction limit. The
 * framing, the floor and the synthesis are `denoise_spectral.cpp`'s.
 */

#include <algorithm>
#include <cmath>

#include "denoise_internal.h"

namespace {

/**
 * How far the a priori SNR is smoothed across neighbouring bins.
 *
 * The decision-directed estimator smooths each bin along TIME, which is what
 * stops a bin flickering between passed and removed frame to frame. Nothing
 * was smoothing along FREQUENCY, so neighbouring bins still took independent
 * decisions and the residual noise came out sculpted into isolated tonal
 * specks — musical noise, heard as a digital edge rather than as air.
 *
 * Three taps at 1/4, 1/2, 1/4. At 23.4 Hz bins that is plus or minus a
 * twentieth of a semitone at 1 kHz, far too narrow to blunt a real partial,
 * and enough to stop one bin being suppressed while the bin beside it is not.
 */
constexpr double kPrioriSideTap = 0.25;

/**
 * The lowest a priori SNR the recursion is allowed to reach. -25 dB.
 *
 * Not a taste setting — it is what stops the estimator having a fixed point at
 * zero. The canonical value in the literature, and below any reduction limit
 * the panel offers, so it bounds the recursion without ever deciding what
 * comes out of the stage.
 */
constexpr double kPrioriFloor = 0.00316;

/**
 * How far the residual floor is flattened toward white. 0 none, 1 flat.
 *
 * What is LEFT after a denoiser runs is as much of the sound as what is taken,
 * and a flat gain limit leaves a residue with the same spectral shape the
 * noise had — a dull, coloured bed that the ear reads as a processed
 * background rather than as air. Attenuating each bin toward a COMMON residual
 * level instead leaves white noise behind, which is what a listener hears as
 * tape or room rather than as an artefact. The professional tools expose this
 * as a Whitening control; here it is a constant until it earns a dial.
 *
 * Not 1.0. Fully flattening means the quietest bins of the noise are barely
 * attenuated at all, and at high reduction that reads as the floor rising in
 * places. Three quarters keeps most of the benefit and none of that.
 */
constexpr double kWhitening = 0.75;

/**
 * E1(v), the exponential integral, to the accuracy this needs and no more.
 *
 * Abramowitz & Stegun 5.1.53 below one and 5.1.56 above it: a polynomial good
 * to 2e-7 and a rational good to 5e-5. Both are far inside what a gain in
 * decibels can express — the second is worth 0.0004 dB at the worst point —
 * and the alternative is a series that has to be iterated on the audio thread.
 */
double exponential_integral(double v) {
  if (v <= 1.0) {
    return -std::log(v) - 0.57721566 +
           v * (0.99999193 +
                v * (-0.24991055 +
                     v * (0.05519968 + v * (-0.00976004 + v * 0.00107857))));
  }
  const double numerator = v * v + 2.334733 * v + 0.250621;
  const double denominator = v * v + 3.330657 * v + 1.681534;
  return std::exp(-v) * numerator / (denominator * v);
}

/**
 * The MMSE log-spectral amplitude gain (Ephraim & Malah, 1985).
 *
 * Not the Wiener gain, which is what this was. Wiener minimises the error in
 * the amplitude; LSA minimises it in the LOG amplitude, which is the domain
 * the ear works in — and the practical consequence is well known and is
 * exactly the complaint this stage drew: far less musical noise, because the
 * two estimators disagree most about the borderline bins hovering around the
 * floor, and those are precisely the bins whose flickering IS musical noise.
 *
 * It is the gentler of the two everywhere (the exponential factor is never
 * below one), so bins that are plainly noise still land on the reduction limit
 * and the audible difference is confined to the transition. That is the whole
 * point of the change.
 */
double lsa_gain(double a_priori, double posterior) {
  const double ratio = a_priori / (1.0 + a_priori);
  const double v = ratio * posterior;
  if (v >= 30.0) {
    // E1(30) is 3e-15. The correction is one part in 1e15 — below what a
    // double can carry into the multiply, never mind what anyone can hear.
    return ratio;
  }
  if (v <= 1e-12) {
    // The integral diverges as v goes to zero and the gain is meaningless
    // there; the clamp below would take it anyway.
    return 1.0;
  }
  return std::min(1.0, ratio * std::exp(0.5 * exponential_integral(v)));
}

/**
 * The decision-directed smoothing constant, from the dial.
 *
 * The useful range is narrow and entirely in the last few percent: 0.9 already
 * carries most of a frame's decision forward, and past 0.998 the estimator
 * stops responding to the music at all. A linear dial mapped straight onto the
 * constant would spend nine tenths of its travel in territory that sounds
 * identical.
 */
double smoothing_alpha(double smoothing) {
  const double clamped = std::min(1.0, std::max(0.0, smoothing));
  return 0.9 + 0.098 * clamped;
}

}  // namespace

/**
 * The expected power in one bin, for noise of the given density.
 *
 * The profile is a density — power per hertz — so that a floor measured at
 * 44.1 kHz with one transform size still means the same thing to a different
 * transform running at 48. Turning it back into a bin power needs both the
 * window's energy and the bin width, and getting either wrong tilts the whole
 * subtraction without looking wrong on a plot.
 */
double denoise_density_power(const FeqDenoise* denoise, double density_db) {
  if (density_db <= kDenoiseSilenceDb) {
    return kDenoisePowerEpsilon;
  }
  /*
   * E[|X[k]|^2] = sigma^2 * sum(w^2), and sigma^2 = density * (fs/2).
   *
   * The bandwidth in that second term is the whole one-sided band, NOT the
   * width of one bin. It is genuinely tempting to reach for the bin width —
   * the quantity being computed is per-bin — and it is wrong by a factor of
   * N/2, which at a 1024-point window is 27 dB of floor the module then never
   * subtracts. It measured as a denoiser that ran, reported plausible gains,
   * and removed nothing.
   */
  return denoise_db_to_power(density_db) * denoise->sample_rate * 0.5 *
         denoise->window_energy;
}

double denoise_spectral_decide(FeqDenoise* denoise,
                               DenoiseSpectralChannel& channel,
                               double amount) {
  const uint32_t window = denoise->window;
  const uint32_t bins = window / 2 + 1;
  const auto& hiss = denoise->settings.hiss;
  const double alpha = smoothing_alpha(hiss.smoothing);
  const double sensitivity_power = denoise_db_to_power(hiss.sensitivity_db);
  const double floor_gain = std::pow(10.0, hiss.floor_db / 20.0);

  double gain_db_sum = 0.0;
  double log_noise_sum = 0.0;
  uint32_t log_noise_count = 0;

  /* ----------------------------------------------------------- form the SNR */
  for (uint32_t bin = 0; bin < bins; bin += 1) {
    const double power = channel.posterior[bin];
    const double noise_power = std::max(
        kDenoisePowerEpsilon, channel.log_noise[bin] * sensitivity_power);

    const double posterior = power / noise_power;
    const double previous_clean =
        channel.previous_gain[bin] * channel.previous_magnitude[bin];
    /*
     * Floored, and the floor became REQUIRED when the recursion stopped being
     * fed the clamped gain.
     *
     * A bin whose power sits at or under the noise estimate contributes
     * nothing through `max(0, posterior - 1)`, so its a priori SNR is only the
     * last frame's multiplied by alpha — a geometric decay with a fixed point
     * at zero. It used to be held up from underneath by the reduction limit
     * leaking into the recursion, which bounded it by accident and at the cost
     * of the limit changing what the estimator did. Feeding back the Wiener
     * gain removes that accident, so the bound has to be stated: -25 dB, the
     * canonical value, below any limit the panel offers.
     */
    const double a_priori = std::max(
        kPrioriFloor, alpha * (previous_clean * previous_clean / noise_power) +
                          (1.0 - alpha) * std::max(0.0, posterior - 1.0));

    channel.priori[bin] = a_priori;
    channel.posterior[bin] = posterior;
    // Kept as a LOGARITHM, because the only thing it is used for is a ratio
    // raised to a fractional power. In the log domain that is a subtract and
    // one exponential instead of a `pow`, which is a log and an exponential —
    // half the cost, on the audio thread, once per bin per frame.
    channel.log_noise[bin] = std::log(noise_power);
    channel.previous_magnitude[bin] = std::sqrt(power);

    // Only the bins the stage may act on take part in the whitening
    // reference: including the protected bass would drag it toward whatever
    // rumble is down there and shift the limit everywhere else with it.
    if (denoise->hiss_weight[bin] > 0.0) {
      log_noise_sum += channel.log_noise[bin];
      log_noise_count += 1;
    }
  }

  /*
   * The GEOMETRIC mean, which is the level a flat residue would sit at.
   *
   * An arithmetic mean of powers is dominated by whichever bins are loudest,
   * so a single noisy region would set the target for the whole spectrum. The
   * mean of the logs is the same quantity spectral flatness is defined
   * against, and it is what makes "flatten toward this" mean flatten rather
   * than pull everything down to the worst bin.
   *
   * With no bin in reach there is no reference and no whitening — which cannot
   * happen at any real sample rate, and is written down rather than left to a
   * placeholder that would have silently disabled the reduction entirely.
   */
  const bool whitening_ready = log_noise_count > 0;
  const double log_reference =
      whitening_ready ? log_noise_sum / static_cast<double>(log_noise_count)
                      : 0.0;

  /* ------------------------------------------------ decide and apply a gain */
  for (uint32_t bin = 0; bin < bins; bin += 1) {
    // Smoothed across neighbours, using their unsmoothed values — see
    // `kPrioriSideTap`. The edges repeat rather than reflect, which keeps the
    // three taps summing to one there as well.
    const double left = bin == 0 ? channel.priori[0] : channel.priori[bin - 1];
    const double right =
        bin + 1 < bins ? channel.priori[bin + 1] : channel.priori[bins - 1];
    const double a_priori = kPrioriSideTap * left +
                            (1.0 - 2.0 * kPrioriSideTap) * channel.priori[bin] +
                            kPrioriSideTap * right;

    const double posterior = channel.posterior[bin];
    const double decided = lsa_gain(a_priori, posterior);
    /*
     * The estimator's own gain goes back into the recursion; the user's goes
     * to the audio. They were the same value, and that was two bugs.
     *
     * Feeding the amount-interpolated, floor-clamped gain back in makes both
     * of those dials parameters of the estimator rather than the blend and the
     * limit they are described as: Amount changed how the a priori SNR itself
     * evolved, so half strength was not half the reduction, and the limit
     * propped the recursion up from underneath instead of bounding what came
     * out of it. Keeping the recursion on the estimator's gain is what makes
     * the four controls mean what the panel says they mean.
     */
    channel.previous_gain[bin] = decided;

    /*
     * The second step of Plapous, Marro & Scalart (2006): the decided gain
     * re-estimates this frame's SNR, and the gain is taken again from that.
     *
     * The decision-directed SNR is mostly the last frame's, so it reaches an
     * onset a frame late and the first frame of every attack was held down
     * as if it were still the floor. Measured with the hiss's true spectrum
     * under a clean master, the top octave of its loud passages kept 0.03 dB
     * where it kept 0.09, and the music's SNR rose 0.1-0.2 dB more in each
     * band above 3 kHz; the hiss alone came out the same, with no more
     * musical noise. The recursion keeps the first step's gain: that is what
     * holds a bin's decision steady from frame to frame.
     */
    const double estimated =
        lsa_gain(std::max(kPrioriFloor, decided * decided * posterior), posterior);

    /*
     * The reduction limit, shaped so that what survives it is flat.
     *
     * A single gain floor everywhere leaves a residue shaped exactly like the
     * noise was. Scaling the floor by each bin's noise against the frame's
     * geometric mean instead aims every bin at a COMMON residual level, so the
     * bed left behind is white — see `kWhitening`. The exponent is half
     * because the floor is an amplitude and the ratio is a power.
     *
     * Clamped to unity: a bin whose noise is far below the reference would
     * otherwise be handed a limit above one, which is not a limit.
     *
     * And never under the dial's own limit. Whitening used to take the
     * noisiest bins further down than the limit said, so a floor read 30 dB
     * high in the low mids — which is what a scan of a dense song reads —
     * took them 11 dB past it: the dial said -18 and the melody went down
     * 21 dB. The residue is still flattened, by lifting the quiet bins' limits
     * toward the common level instead of pushing the loud ones under it.
     */
    const double whitened_floor =
        whitening_ready
            ? std::min(1.0,
                       std::max(floor_gain,
                                floor_gain *
                                    std::exp(0.5 * kWhitening *
                                             (log_reference -
                                              channel.log_noise[bin]))))
            : floor_gain;

    // Amount interpolates toward unity rather than scaling the gain, so half
    // strength leaves half the reduction rather than half the signal. The
    // per-bin weight rides on the same interpolation, so a bin the stage is
    // not allowed to touch lands exactly on unity — see `hiss_weight`.
    double gain = 1.0 - amount * denoise->hiss_weight[bin] * (1.0 - estimated);
    gain = std::max(whitened_floor, std::min(1.0, gain));
    channel.applied_gain[bin] = gain;

    channel.real[bin] *= gain;
    channel.imaginary[bin] *= gain;
    // Hermitian mirror, so the inverse transform comes back real. Bin 0 and
    // the Nyquist bin have no partner and must not be touched twice.
    if (bin > 0 && bin < window / 2) {
      channel.real[window - bin] *= gain;
      channel.imaginary[window - bin] *= gain;
    }

    gain_db_sum += 20.0 * std::log10(std::max(1e-6, gain));
  }

  return gain_db_sum;
}
