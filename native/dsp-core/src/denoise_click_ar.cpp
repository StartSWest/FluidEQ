/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The click repairer's model: fitted by the autocorrelation method, used to
 * interpolate a damaged span by least squares.
 *
 * The straight line this replaced is what an interpolator with no model of
 * the music draws, and on music it is wrong by the whole waveform: bridging
 * 16 samples of a 2 kHz partial with a line removes the partial for those 16
 * samples, which is a new click. Measured on the reference song, the old
 * repairer left 1,239 clicks where the record had 329.
 */

#include <algorithm>
#include <cmath>

#include "denoise_click.h"

namespace {

constexpr double kPi = 3.14159265358979323846;

/**
 * Two models from one autocorrelation, each regularised for its job by a
 * white-noise correction on the zero lag and a bandwidth expansion of the
 * poles.
 *
 * The detector's is held 40 dB over the music's spectral floor, so the band
 * an encoder emptied (above 16 kHz in a 128 kbps MP3) is not whitened up by
 * 100 dB into a detector of the encoder's own noise. Fitted as sharply as
 * the rebuild's, it put 12,754 repairs into a clean master.
 *
 * The rebuild's follows the music closely: the detector's model filled a
 * gap with its 40 dB floor of noise and a drift the music did not have, a
 * step at each end of the rebuild that the independent detector heard as the
 * click still there. Measured at 1,500 places in a clean master, the median
 * rebuild of 4 samples is 52 dB under the music with this model and 24 dB
 * with the detector's. Fitted with no regularisation at all (1e-9, no
 * expansion) it rebuilt no better on music — 115 clicks left on the
 * reference song against 118 — and puts poles on the unit circle for a pure
 * tone, so a little stays.
 */
constexpr double kDetectCorrection = 1e-4;
constexpr double kDetectExpansion = 0.998;
constexpr double kRebuildCorrection = 1e-8;
constexpr double kRebuildExpansion = 0.9998;

/** Below this the fit window is silence and there is nothing to model. */
constexpr double kSilentEnergy = 1e-18;

/** Levinson-Durbin on `r` with its zero lag raised by `correction`. */
bool levinson(const std::array<double, kDenoiseClickOrder + 1>& r,
              double correction,
              double expansion,
              DenoiseClickModel& model) {
  constexpr uint32_t order = kDenoiseClickOrder;
  std::array<double, order + 1> a{};
  std::array<double, order + 1> previous{};
  a[0] = 1.0;
  double error = r[0] * (1.0 + correction);
  for (uint32_t i = 1; i <= order; i += 1) {
    double acc = r[i];
    for (uint32_t j = 1; j < i; j += 1) {
      acc += a[j] * r[i - j];
    }
    const double reflection = -acc / error;
    if (!(std::fabs(reflection) < 1.0)) {
      return false;
    }
    previous = a;
    for (uint32_t j = 1; j < i; j += 1) {
      a[j] = previous[j] + reflection * previous[i - j];
    }
    a[i] = reflection;
    error *= 1.0 - reflection * reflection;
  }
  double scale = 1.0;
  for (uint32_t k = 0; k <= order; k += 1) {
    model[k] = a[k] * scale;
    scale *= expansion;
  }
  return true;
}

}  // namespace

uint32_t denoise_click_window_for(double sample_rate) {
  const double samples = std::floor(sample_rate * kDenoiseClickWindowSeconds + 0.5);
  return std::max(48u, static_cast<uint32_t>(samples));
}

uint32_t denoise_click_lookahead_for(double sample_rate) {
  // The detector's look ahead (`order`); the longest run and its margins;
  // the guard between a run and its after-window (`order`); the window; and
  // one.
  return 2 * kDenoiseClickOrder + kDenoiseClickMaxSpan +
         denoise_click_window_for(sample_rate) + 1;
}

void denoise_click_workspace_prepare(DenoiseClickWorkspace& work,
                                     uint32_t max_span) {
  if (work.fit_window.size() != kDenoiseClickModelFrames) {
    work.fit_window.assign(kDenoiseClickModelFrames, 0.0);
    for (uint32_t i = 0; i < kDenoiseClickModelFrames; i += 1) {
      work.fit_window[i] =
          0.5 - 0.5 * std::cos(2.0 * kPi * (static_cast<double>(i) + 0.5) /
                               static_cast<double>(kDenoiseClickModelFrames));
    }
    work.fit_frame.assign(kDenoiseClickModelFrames, 0.0);
  }
  const size_t band = static_cast<size_t>(max_span) * (kDenoiseClickOrder + 1);
  if (work.factor.size() < band) {
    work.factor.assign(band, 0.0);
    work.known.assign(max_span + kDenoiseClickOrder, 0.0);
    work.unknown.assign(max_span, 0.0);
    work.offsets.assign(max_span, 0);
    work.flags.assign(max_span, 0);
    work.saved.assign(max_span, 0.0f);
  }
}

bool denoise_click_fit(const DenoiseClickChannel& channel,
                       uint64_t end,
                       DenoiseClickWorkspace& work,
                       DenoiseClickModel& detect,
                       DenoiseClickModel& rebuild) {
  constexpr uint32_t order = kDenoiseClickOrder;
  const uint64_t start = end - kDenoiseClickModelFrames;
  double* frame = work.fit_frame.data();
  for (uint32_t i = 0; i < kDenoiseClickModelFrames; i += 1) {
    frame[i] = static_cast<double>(channel.ring[(start + i) & channel.mask]) *
               work.fit_window[i];
  }
  std::array<double, order + 1> r{};
  for (uint32_t lag = 0; lag <= order; lag += 1) {
    double sum = 0.0;
    for (uint32_t i = lag; i < kDenoiseClickModelFrames; i += 1) {
      sum += frame[i] * frame[i - lag];
    }
    r[lag] = sum;
  }
  if (!(r[0] > kSilentEnergy)) {
    return false;
  }
  if (!levinson(r, kDetectCorrection, kDetectExpansion, detect)) {
    return false;
  }
  // A recursion that cannot hold the sharper fit rebuilds with the detector's.
  if (!levinson(r, kRebuildCorrection, kRebuildExpansion, rebuild)) {
    rebuild = detect;
  }
  return true;
}

uint32_t denoise_click_interpolate(DenoiseClickChannel& channel,
                                   uint64_t start,
                                   uint32_t span,
                                   const uint8_t* unknown,
                                   DenoiseClickWorkspace& work) {
  constexpr uint32_t order = kDenoiseClickOrder;
  constexpr uint32_t band = order + 1;
  const auto& a = channel.rebuild_model;
  const uint32_t rows = span + order;

  uint32_t* at = work.offsets.data();
  uint32_t count = 0;
  for (uint32_t i = 0; i < span; i += 1) {
    if (unknown[i] != 0) {
      at[count] = i;
      count += 1;
    }
  }
  if (count == 0) {
    return 0;
  }

  /*
   * The residual e[n] = sum_k a[k] x[n-k] over every row an unknown sample
   * reaches, n = start .. start + span + order - 1, split into what the known
   * samples contribute (`known`) and what the unknown ones do. Minimising the
   * squared residual gives M u = -b with M[i][j] the model's autocorrelation
   * at the distance between unknowns i and j, zero past `order`: banded in
   * the unknowns' own order (their distance is never under the difference of
   * their indices), and positive definite because a[0] is one.
   */
  double* known = work.known.data();
  for (uint32_t row = 0; row < rows; row += 1) {
    const uint64_t n = start + row;
    double sum = 0.0;
    for (uint32_t k = 0; k <= order; k += 1) {
      if (k > row || row - k >= span || unknown[row - k] == 0) {
        sum += a[k] * static_cast<double>(channel.ring[(n - k) & channel.mask]);
      }
    }
    known[row] = sum;
  }

  std::array<double, band> correlation{};
  for (uint32_t lag = 0; lag <= order; lag += 1) {
    double sum = 0.0;
    for (uint32_t k = 0; k + lag <= order; k += 1) {
      sum += a[k] * a[k + lag];
    }
    correlation[lag] = sum;
  }
  const auto m = [&](uint32_t i, uint32_t j) {
    const uint32_t distance = at[i] - at[j];
    return distance <= order ? correlation[distance] : 0.0;
  };

  // Right-hand side, negated: b[i] = sum_k a[k] known[at[i] + k].
  double* u = work.unknown.data();
  for (uint32_t i = 0; i < count; i += 1) {
    double sum = 0.0;
    for (uint32_t k = 0; k <= order; k += 1) {
      sum += a[k] * known[at[i] + k];
    }
    u[i] = -sum;
  }

  // Banded Cholesky: factor[i * band + d] holds L[i][i - d].
  double* factor = work.factor.data();
  for (uint32_t i = 0; i < count; i += 1) {
    const uint32_t first = i > order ? i - order : 0;
    for (uint32_t j = first; j <= i; j += 1) {
      double sum = m(i, j);
      const uint32_t from = std::max(first, j > order ? j - order : 0);
      for (uint32_t k = from; k < j; k += 1) {
        sum -= factor[i * band + (i - k)] * factor[j * band + (j - k)];
      }
      if (i == j) {
        factor[i * band] = std::sqrt(std::max(sum, 1e-12));
      } else {
        factor[i * band + (i - j)] = sum / factor[j * band];
      }
    }
  }
  // L y = b, then L^T u = y, in place.
  for (uint32_t i = 0; i < count; i += 1) {
    double sum = u[i];
    const uint32_t first = i > order ? i - order : 0;
    for (uint32_t k = first; k < i; k += 1) {
      sum -= factor[i * band + (i - k)] * u[k];
    }
    u[i] = sum / factor[i * band];
  }
  for (uint32_t step = 0; step < count; step += 1) {
    const uint32_t i = count - 1 - step;
    double sum = u[i];
    const uint32_t last = std::min(count - 1, i + order);
    for (uint32_t k = i + 1; k <= last; k += 1) {
      sum -= factor[k * band + (k - i)] * u[k];
    }
    u[i] = sum / factor[i * band];
  }

  for (uint32_t i = 0; i < count; i += 1) {
    channel.ring[(start + at[i]) & channel.mask] = static_cast<float>(u[i]);
  }
  return count;
}
