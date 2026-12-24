/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Broadband suppression against a measured floor.
 *
 * Decision-directed a priori SNR (Ephraim & Malah, 1984) driving a Wiener
 * gain. NOT spectral subtraction, and the difference is the whole reason this
 * file is longer than four lines: subtraction decides each bin of each frame
 * independently, so bins near the floor flicker between passed and removed,
 * and a few hundred of them flickering at the frame rate is a warbling tone
 * with no pitch — musical noise, and the thing that makes a bad denoiser
 * instantly recognisable. The decision-directed estimate carries the previous
 * frame's decision into this one, so a bin that was signal stays signal unless
 * the evidence really moved.
 */

#include <algorithm>
#include <array>
#include <cmath>
#include <cstring>
#include <limits>

#include "denoise_internal.h"
#include "fluideq/convolver.h"

namespace {

constexpr double kPi = 3.14159265358979323846;

/**
 * Where the stage stops working, and where it is working fully. See
 * `hiss_weight` for why it has to stop at all.
 *
 * Sixty hertz is under the lowest note of a bass guitar and an octave below
 * where a kick carries. Between the two the reduction is raised-cosine in LOG
 * frequency, so the taper is a constant number of octaves rather than a
 * constant number of hertz — a linear ramp across the same span would be
 * nearly finished by 80 Hz and audible as a shelf.
 *
 * The upper end was 300 and is 500 because moving it is free. Measured on
 * bass-heavy material, it takes 2.9 dB off what the stage removes below
 * 300 Hz and costs nothing whatsoever above 1 kHz, which is where audible
 * hiss actually is. Music's fundamental energy peaks between 80 and 250 Hz,
 * so this is the loudest part of the programme and the least valuable place
 * to be subtracting anything.
 */
constexpr double kHissSilentBelowHz = 60.0;
constexpr double kHissFullAboveHz = 500.0;

/**
 * What a periodic Hann window squared sums to at this overlap.
 *
 * Analysis and synthesis both window, so the overlap-add sums w² rather than
 * w. Mean of w² over a period is 3/8, and M overlapping frames put M x 3/8
 * into every output sample. Dividing it back out is what makes an unmodified
 * signal come through at unity instead of hot.
 *
 * Derived from the overlap rather than written as a number. It was 1.5 —
 * correct for the hop of the day — and left as a literal the overlap change
 * would have come out 3 dB loud with nothing in the file pointing at why.
 */
constexpr double kHannSquaredOverlapSum = 0.375 * kDenoiseOverlap;

}  // namespace

uint32_t denoise_spectral_window_for(double sample_rate) {
  // Chosen in milliseconds and then rounded to the power of two the transform
  // needs, so 44.1 and 48 kHz land on the same size and 96 kHz takes the next
  // one up rather than half the time resolution.
  const double target = sample_rate * kDenoiseWindowMs / 1000.0;
  uint32_t window = 64;
  while (window < target) {
    window *= 2;
  }
  // Round to the nearer power of two rather than always upward: at 48 kHz the
  // target is 1022, and rounding up would spend a doubled window on a 0.2%
  // overshoot.
  if (window > 64 && (window - target) > (target - window / 2)) {
    window /= 2;
  }
  return window;
}

void denoise_spectral_configure(FeqDenoise* denoise) {
  const uint32_t window = denoise_spectral_window_for(denoise->sample_rate);
  const bool resized = window != denoise->window;
  denoise->window = window;
  denoise->hop = window / kDenoiseOverlap;

  if (resized) {
    feq_fft_prepare(window);
    denoise->window_shape.assign(window, 0.0);
    denoise->window_energy = 0.0;
    for (uint32_t i = 0; i < window; i += 1) {
      // Periodic Hann. Squared and hopped at a quarter of its length it sums
      // to a constant, which is what makes analysis-then-synthesis windowing
      // reconstruct the signal instead of amplitude-modulating it.
      const double value =
          0.5 - 0.5 * std::cos(2.0 * kPi * static_cast<double>(i) /
                               static_cast<double>(window));
      denoise->window_shape[i] = value;
      denoise->window_energy += value * value;
    }
    const uint32_t bins = window / 2 + 1;
    denoise->spectral.resize(denoise->channels);
    for (auto& channel : denoise->spectral) {
      channel.input.assign(window, 0.0f);
      channel.output.assign(window, 0.0f);
      channel.real.assign(window, 0.0);
      channel.imaginary.assign(window, 0.0);
      channel.previous_gain.assign(bins, 1.0);
      channel.previous_magnitude.assign(bins, 0.0);
      channel.applied_gain.assign(bins, 1.0);
      channel.priori.assign(bins, 0.0);
      channel.posterior.assign(bins, 0.0);
      channel.log_noise.assign(bins, std::log(kDenoisePowerEpsilon));
      channel.fill = 0;
      channel.analysed = 0;
      denoise_floor_prepare(channel.floor, bins);
    }
    denoise->profile_bins_valid = false;
  }
  // Every configure: it depends on the rate as well as the window, and 44.1
  // and 48 kHz share a window.
  if (denoise->window > 0) {
    denoise_floor_shape_prepare(denoise->floor_shape, denoise->sample_rate,
                                denoise->window);
  }

  // The profile arrives in quarter-octave bands and is consumed per bin.
  // Interpolating once per configure rather than once per frame is forty log
  // calls instead of forty thousand a second.
  if (!denoise->profile_bins_valid && denoise->window > 0) {
    const uint32_t bins = denoise->window / 2 + 1;
    denoise->profile_bins_power.assign(bins, kDenoisePowerEpsilon);
    denoise->profile_cap_power.assign(bins,
                                      std::numeric_limits<double>::infinity());
    for (uint32_t bin = 0; bin < bins; bin += 1) {
      const double hz = static_cast<double>(bin) * denoise->sample_rate /
                        static_cast<double>(denoise->window);
      denoise->profile_bins_power[bin] = denoise_density_power(
          denoise, feq_denoise_profile_level_at(denoise->profile.bands_db, hz));
    }
    // Held to the shape of hiss (`kDenoiseFloorShapeSlopeDb`): a scan reads
    // the quietest few percent of a whole song, and in the low mids of a
    // dense one that is still the music.
    const DenoiseFloorShape& shape = denoise->floor_shape;
    std::array<double, kDenoiseFloorAnchorBands> band_db{};
    for (uint32_t band = 0; band < shape.bands; band += 1) {
      band_db[band] =
          feq_denoise_profile_level_at(denoise->profile.bands_db, shape.hz[band]);
    }
    double anchor_db = 0.0;
    double anchor_octave = 0.0;
    if (denoise_floor_anchor(shape, band_db.data(), anchor_db, anchor_octave)) {
      for (uint32_t bin = 1; bin < bins; bin += 1) {
        denoise->profile_cap_power[bin] = denoise_density_power(
            denoise, denoise_floor_cap_db(shape, bin, anchor_db, anchor_octave));
      }
    }
    denoise->profile_bins_valid = true;
  }

  // Recomputed every configure rather than only on a resize: it depends on the
  // sample rate as well as the window, and 44.1 and 48 kHz share a window size
  // — so a rate change with no resize would silently keep the previous rate's
  // frequencies.
  if (denoise->window > 0) {
    const uint32_t bins = denoise->window / 2 + 1;
    denoise->hiss_weight.assign(bins, 1.0);
    const double span =
        std::log(kHissFullAboveHz / kHissSilentBelowHz);
    for (uint32_t bin = 0; bin < bins; bin += 1) {
      const double hz = static_cast<double>(bin) * denoise->sample_rate /
                        static_cast<double>(denoise->window);
      if (hz <= kHissSilentBelowHz) {
        denoise->hiss_weight[bin] = 0.0;
      } else if (hz < kHissFullAboveHz) {
        const double t = std::log(hz / kHissSilentBelowHz) / span;
        denoise->hiss_weight[bin] = 0.5 - 0.5 * std::cos(kPi * t);
      }
    }
  }
}

void denoise_spectral_reset(FeqDenoise* denoise) {
  for (auto& channel : denoise->spectral) {
    std::fill(channel.input.begin(), channel.input.end(), 0.0f);
    std::fill(channel.output.begin(), channel.output.end(), 0.0f);
    std::fill(channel.previous_gain.begin(), channel.previous_gain.end(), 1.0);
    std::fill(channel.previous_magnitude.begin(),
              channel.previous_magnitude.end(), 0.0);
    std::fill(channel.applied_gain.begin(), channel.applied_gain.end(), 1.0);
    std::fill(channel.priori.begin(), channel.priori.end(), 0.0);
    std::fill(channel.posterior.begin(), channel.posterior.end(), 0.0);
    std::fill(channel.log_noise.begin(), channel.log_noise.end(),
              std::log(kDenoisePowerEpsilon));
    channel.fill = 0;
    channel.analysed = 0;
    denoise_floor_reset(channel.floor);
  }
}

namespace {

/**
 * The frame's analysis window, in dBFS of mean square, from the samples it
 * was windowed from; what tells digital silence from a floor.
 */
double frame_level_dbfs(double windowed_energy, double window_energy) {
  const double mean_square =
      window_energy > 0.0 ? windowed_energy / window_energy : 0.0;
  return mean_square > kDenoisePowerEpsilon ? 10.0 * std::log10(mean_square)
                                     : kDenoiseSilenceDb;
}

/**
 * The live floor at every bin, held to the shape of hiss, as a bin power.
 *
 * The anchor is read from the floor itself, a quarter octave at a time, so a
 * frame of music in the presence region raises it with the floor and a frame
 * of hiss alone leaves it where the hiss is.
 */
void adaptive_noise(const FeqDenoise* denoise,
                    const DenoiseSpectralChannel& channel,
                    uint32_t bins,
                    double* noise) {
  const DenoiseFloorTracker& floor = channel.floor;
  const DenoiseFloorShape& shape = denoise->floor_shape;
  std::array<double, kDenoiseFloorAnchorBands> band_db{};
  for (uint32_t band = 0; band < shape.bands; band += 1) {
    double sum = 0.0;
    for (uint32_t bin = shape.first[band]; bin <= shape.last[band]; bin += 1) {
      sum += floor.adaptive_db[bin];
    }
    band_db[band] =
        sum / static_cast<double>(shape.last[band] - shape.first[band] + 1);
  }
  double anchor_db = 0.0;
  double anchor_octave = 0.0;
  const bool capped = floor.floor_ready &&
                      denoise_floor_anchor(shape, band_db.data(), anchor_db,
                                           anchor_octave);
  const double anchor_scale =
      capped ? denoise_floor_anchor_scale(anchor_db, anchor_octave) : 0.0;
  for (uint32_t bin = 0; bin < bins; bin += 1) {
    const double level = floor.adaptive_power[bin];
    double power = level > 0.0 ? level : kDenoisePowerEpsilon;
    if (capped && bin > 0) {
      power = std::min(
          power, denoise_floor_limit_power(
                     floor, bin,
                     denoise_floor_cap_power(shape, bin, anchor_scale,
                                             anchor_octave)));
    }
    noise[bin] = power;
  }
}

/**
 * The scanned profile at every bin, held to the same shape, as a bin power,
 * and never over what the live tracker reads there once it has covered its
 * short look-back: `noise` holds that reading on the way in.
 *
 * A scan is one figure for the whole file, and where a clean master's treble
 * is quiet for three hundredths of it, that quiet is what it reports: the
 * Default profile at its new strength (0.7) took 2.0 dB off a clean pop
 * master between 6 and 10 kHz and 3.9 dB between 10 and 15.5. The tracker
 * knows what is there now and reads that treble as music; held under it,
 * 0.2 and 0.8, under the 1.0 and 1.3 the old Default took at 0.15. On the
 * hiss mixes, where the tracker reads music as noise and the scan does not,
 * the scan is the lower and nothing moved: 6 dB of hiss out, no musical noise.
 *
 * Until the look-back is covered the scan alone decides. The reading glides up
 * from silence, and held under it from its first subwindow, the reduction fell
 * from 5.4 dB to 0.6 for half a second at the start of every track.
 */
void scanned_noise(const FeqDenoise* denoise,
                   const DenoiseSpectralChannel& channel,
                   const DenoiseFloorTiming& timing,
                   uint32_t bins,
                   double* noise) {
  const bool live = channel.floor.covered >=
                    timing.subwindow_frames * kDenoiseFloorSubwindows;
  for (uint32_t bin = 0; bin < bins; bin += 1) {
    const double limit = denoise_floor_limit_power(
        channel.floor, bin, denoise->profile_cap_power[bin]);
    const double scanned = std::min(denoise->profile_bins_power[bin], limit);
    noise[bin] = live ? std::min(scanned, noise[bin]) : scanned;
  }
}

/**
 * One frame: analyse, decide a gain per bin, synthesise.
 *
 * Returns the mean gain over the bins in dB, which is what the panel reports —
 * derived from the gains actually applied rather than from the settings,
 * because how much a subtractor removes depends on the material and the dials
 * cannot say.
 */
double process_frame(FeqDenoise* denoise,
                     DenoiseSpectralChannel& channel,
                     const DenoiseFloorTiming& timing) {
  const uint32_t window = denoise->window;
  const uint32_t hop = denoise->hop;
  const uint32_t bins = window / 2 + 1;
  const auto& hiss = denoise->settings.hiss;

  double windowed_energy = 0.0;
  for (uint32_t i = 0; i < window; i += 1) {
    channel.real[i] =
        static_cast<double>(channel.input[i]) * denoise->window_shape[i];
    channel.imaginary[i] = 0.0;
    windowed_energy += channel.real[i] * channel.real[i];
  }
  feq_fft_in_place(channel.real.data(), channel.imaginary.data(), window, 0);

  const double sensitivity_power = denoise_db_to_power(hiss.sensitivity_db);
  const bool scanned_waiting =
      denoise->settings.profile_source == FEQ_DENOISE_PROFILE_SCANNED &&
      !denoise->profile_ready;
  // Scanned is a frozen measurement, never a request to learn live. Until the
  // user explicitly scans this track, keep the overlap-add path transparent.
  // The adaptive estimator may still warm silently so switching to Adaptive
  // is immediate, but none of its gain reaches the audio in Scanned mode.
  const double amount =
      scanned_waiting
          ? 0.0
          : std::min(1.0, std::max(0.0, hiss.amount));
  const bool adaptive =
      denoise->settings.profile_source == FEQ_DENOISE_PROFILE_ADAPTIVE ||
      !denoise->profile_ready;

  /* ----------------------------------------------------------- track the floor */
  // The periodogram goes through `posterior` on its way to the SNR below.
  for (uint32_t bin = 0; bin < bins; bin += 1) {
    const double re = channel.real[bin];
    const double im = channel.imaginary[bin];
    channel.posterior[bin] = re * re + im * im;
  }
  // Tracked whether or not it is the floor in use, so switching to Adaptive
  // mid-track does not wait for an estimate to warm up.
  if (channel.analysed < kDenoiseOverlap) {
    channel.analysed += 1;
  }
  const bool usable =
      channel.analysed >= kDenoiseOverlap &&
      frame_level_dbfs(windowed_energy, denoise->window_energy) >
          kDenoiseFloorSilentDbfs;
  denoise_floor_track(channel.floor, channel.posterior.data(), bins, usable,
                      timing, denoise->floor_shape);
  // The floor's bin powers, held to the shape of hiss, go through `log_noise`
  // on their way to the same place.
  adaptive_noise(denoise, channel, bins, channel.log_noise.data());
  if (!adaptive) {
    scanned_noise(denoise, channel, timing, bins, channel.log_noise.data());
  }

  const double gain_db_sum =
      denoise_spectral_decide(denoise, channel, amount);

  /*
   * The floor the panel draws, in the profile's own density units.
   *
   * Published from whichever source actually decided the gains above, not from
   * the profile the stage was handed — in Adaptive those differ every frame,
   * and a picture of the handed-over value would show a flat line while the
   * tracker moved underneath it.
   *
   * Converted back to a density here, which is the inverse of what
   * `denoise_density_power` does on the way in, so the drawing code needs one
   * path for both sources rather than two that must agree. `log_noise` holds
   * the floor that decided, with the sensitivity, for either source.
   */
  if (!denoise->live_floor_db.empty()) {
    const double bin_width =
        denoise->sample_rate / static_cast<double>(window);
    const double reference = denoise->sample_rate * 0.5 * denoise->window_energy;
    for (uint32_t band = 0; band < FEQ_DENOISE_PROFILE_BANDS; band += 1) {
      const double centre = feq_denoise_band_hz(band);
      const uint32_t bin = static_cast<uint32_t>(
          std::min(static_cast<double>(bins - 1),
                   std::max(0.0, centre / bin_width)));
      const double bin_power =
          scanned_waiting
              ? 0.0
              : std::exp(channel.log_noise[bin]) / sensitivity_power;
      denoise->live_floor_db[band] =
          bin_power > kDenoisePowerEpsilon
              ? 10.0 * std::log10(bin_power / reference)
              : kDenoiseSilenceDb;

      /*
       * The mean of the channel gains in dB, not a setting-derived promise.
       *
       * Each channel owns its estimator, so stereo can legitimately receive
       * different gains. Reading every channel's latest completed frame here
       * makes the last channel processed publish the synchronized result; the
       * earlier call can contain one frame from its neighbour for a fraction
       * of a callback, which is the same harmless meter tear documented on the
       * destination array.
       */
      double reduction_db = 0.0;
      uint32_t reduction_channels = 0;
      for (const auto& spectral_channel : denoise->spectral) {
        if (bin < spectral_channel.applied_gain.size()) {
          reduction_db += 20.0 * std::log10(
                                     std::max(1e-6,
                                              spectral_channel.applied_gain[bin]));
          reduction_channels += 1;
        }
      }
      denoise->live_hiss_reduction_db[band] =
          reduction_channels == 0
              ? 0.0
              : reduction_db / static_cast<double>(reduction_channels);
    }
  }

  feq_fft_in_place(channel.real.data(), channel.imaginary.data(), window, 1);

  // Shift the accumulator down by one hop and clear the tail BEFORE adding
  // this frame, so the samples about to be emitted have already received
  // every contribution that overlaps them.
  std::memmove(channel.output.data(), channel.output.data() + hop,
               (window - hop) * sizeof(float));
  std::fill(channel.output.begin() + (window - hop), channel.output.end(),
            0.0f);

  const double scale =
      1.0 / (static_cast<double>(window) * kHannSquaredOverlapSum);
  for (uint32_t i = 0; i < window; i += 1) {
    // Windowed on the way out as well as in: weighted overlap-add, because a
    // frame whose bins were modified no longer joins its neighbours smoothly
    // and would step at its edges without it.
    channel.output[i] += static_cast<float>(channel.real[i] * scale *
                                            denoise->window_shape[i]);
  }

  std::memmove(channel.input.data(), channel.input.data() + hop,
               (window - hop) * sizeof(float));

  return gain_db_sum / static_cast<double>(bins);
}

}  // namespace

double denoise_spectral_process(FeqDenoise* denoise,
                                float* const* channels,
                                uint32_t frames) {
  if (denoise->settings.hiss.enabled == 0 || denoise->window == 0) {
    std::fill(denoise->live_hiss_reduction_db.begin(),
              denoise->live_hiss_reduction_db.end(), 0.0);
    return 0.0;
  }

  const uint32_t window = denoise->window;
  const uint32_t hop = denoise->hop;
  // Everything time-based, derived from the hop rather than written down
  // against whatever the hop happened to be: a bare 0.9 retain factor was
  // silently redefined once already, by the overlap moving from four to eight.
  const DenoiseFloorTiming timing =
      denoise_floor_timing(denoise->sample_rate, hop);

  double gain_db_total = 0.0;
  uint32_t gain_frames = 0;

  for (uint32_t c = 0; c < denoise->channels; c += 1) {
    DenoiseSpectralChannel& channel = denoise->spectral[c];
    float* buffer = channels[c];
    for (uint32_t i = 0; i < frames; i += 1) {
      channel.input[window - hop + channel.fill] = buffer[i];
      buffer[i] = channel.output[channel.fill];
      channel.fill += 1;
      if (channel.fill == hop) {
        gain_db_total += process_frame(denoise, channel, timing);
        gain_frames += 1;
        channel.fill = 0;
      }
    }
  }

  return gain_frames == 0 ? 0.0
                          : gain_db_total / static_cast<double>(gain_frames);
}
