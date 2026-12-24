/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

// The transforms the rack is built on — the convolver, the meters, the
// restoration modules, the room and the phase designs all call them:
// radix-2 for the powers of two, and Bluestein for every other size. Apart
// from the convolver because nothing in them is about convolving.

#include "fluideq/convolver.h"

#include <algorithm>
#include <array>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <mutex>
#include <new>
#include <vector>

#include "fft_passes.h"

namespace {

/**
 * The longest transform an audio callback runs, in points: the denoiser's
 * window at 384 kHz. Longer ones are designed off that thread, and walk the
 * stages above this one.
 */
constexpr uint32_t kTabledPoints = 16384;

/**
 * The twiddles every transform in the process shares, forward and inverse.
 *
 * Shared because a stage's twiddles depend on its own length and not on the
 * transform's: fourteen convolvers in a room read the same 32 KB, where a
 * table each would push their spectra out of the cache. Static, and never on
 * the heap, so a transform finds it without a plan to carry and nothing has
 * to outlive the last caller; the system gives it memory only for the stages
 * that were asked for.
 *
 * Both ways are walked rather than one read with its sign turned round: at
 * the first twiddle the inverse's imaginary part is +0 and the forward's
 * turned round is -0, which can come out as the other zero.
 *
 * `ready` covers what is written: a filler only ever writes past it and
 * moves it afterwards, so a transform on another thread reads finished
 * stages or walks its own.
 */
struct TwiddleStore {
  std::array<std::array<double, kTabledPoints>, 2> real;
  std::array<std::array<double, kTabledPoints>, 2> imaginary;
  std::atomic<uint32_t> ready;
  std::mutex filling;
};
TwiddleStore g_twiddles;

}  // namespace

extern "C" {

void feq_fft_prepare(uint32_t size) {
  const uint32_t wanted = std::min(size, kTabledPoints);
  const std::lock_guard<std::mutex> hold(g_twiddles.filling);
  uint32_t ready =
      std::max(1u, g_twiddles.ready.load(std::memory_order_relaxed));
  while (ready * 2u <= wanted) {
    // The stage of twice as many points has `ready` twiddles, at `ready`.
    for (size_t way = 0; way < 2; ++way) {
      FeqTwiddleWalk walk(ready * 2u, way != 0 ? 1 : 0);
      walk.next(g_twiddles.real[way].data() + ready,
                g_twiddles.imaginary[way].data() + ready, ready);
    }
    ready *= 2u;
  }
  g_twiddles.ready.store(ready, std::memory_order_release);
}

void feq_fft_in_place(double* real,
                      double* imaginary,
                      uint32_t size,
                      int inverse) {
  /*
   * A POWER OF TWO, and this guard is not a formality.
   *
   * Radix-2 decimation in time assumes it. Handed 960 — the window DPDFNet
   * needs at 48 kHz — the butterfly stage at length 512 starts a block at 512,
   * runs k up to 255 and reads `real[512 + 255 + 256]`: index 1023 of a
   * 960-element buffer. Sixty-four doubles past the end, on every call.
   *
   * It does not fail where it happens. It smashes the header of whatever the
   * allocator placed next, so the process dies later inside an unrelated
   * allocation or hangs in the heap manager. The voice module presented as
   * "the model does nothing" and cost a night spent looking at ONNX Runtime,
   * which it never reached.
   *
   * Refusing would be the wrong answer for a caller that genuinely needs an
   * arbitrary size — `FeqDft` below builds one out of this. It is the right
   * answer here, because the only other option this function has is silent
   * corruption.
   */
  if (real == nullptr || imaginary == nullptr || size == 0 ||
      (size & (size - 1)) != 0) {
    return;
  }
  const uint32_t tabled = g_twiddles.ready.load(std::memory_order_acquire);
  const size_t way = inverse != 0 ? 1u : 0u;
  feq_fft_run<FeqLanes>(
      real, imaginary, size, inverse,
      {g_twiddles.real[way].data(), g_twiddles.imaginary[way].data()}, tabled);
}

/**
 * Bluestein's algorithm: a transform of any size, out of the one above.
 *
 * Writing nk as (n^2 + k^2 - (k-n)^2)/2 turns the DFT kernel into two chirps
 * around a convolution:
 *
 *   X[k] = w[k] * SUM_n (x[n] w[n]) * conj(w[k-n]),   w[n] = exp(-i*pi*n^2/N)
 *
 * and that sum is a circular convolution of length M, the first power of two
 * at or above 2N-1 — which the radix-2 transform can do. For the 960 points
 * DPDFNet needs, M is 2048 and a call costs two of them.
 */
struct FeqDft {
  uint32_t n = 0;
  uint32_t m = 0;
  std::vector<double> chirp_real;
  std::vector<double> chirp_imaginary;
  std::vector<double> kernel_real;
  std::vector<double> kernel_imaginary;
  std::vector<double> work_real;
  std::vector<double> work_imaginary;
};

FeqDft* feq_dft_create(uint32_t size) {
  if (size == 0) {
    return nullptr;
  }
  auto* plan = new (std::nothrow) FeqDft();
  if (plan == nullptr) {
    return nullptr;
  }
  plan->n = size;
  uint32_t m = 1;
  while (m < size * 2 - 1) {
    m *= 2;
  }
  plan->m = m;
  feq_fft_prepare(m);

  plan->chirp_real.assign(size, 0.0);
  plan->chirp_imaginary.assign(size, 0.0);
  for (uint32_t i = 0; i < size; i += 1) {
    /*
     * The square is reduced modulo 2N before the angle is formed.
     *
     * k^2 at k near a thousand is nearly a million, and only its fractional
     * part against 2N carries any information. Handing the raw value to cos
     * and sin throws away most of the mantissa to argument reduction and the
     * transform loses accuracy exactly at the top of its range.
     */
    const uint64_t squared =
        (static_cast<uint64_t>(i) * static_cast<uint64_t>(i)) %
        (2ull * static_cast<uint64_t>(size));
    const double angle = -3.14159265358979323846 *
                         static_cast<double>(squared) /
                         static_cast<double>(size);
    plan->chirp_real[i] = std::cos(angle);
    plan->chirp_imaginary[i] = std::sin(angle);
  }

  // The kernel is the conjugate chirp, made symmetric about M so that the
  // CIRCULAR convolution of length M reproduces the linear one this needs.
  plan->kernel_real.assign(m, 0.0);
  plan->kernel_imaginary.assign(m, 0.0);
  for (uint32_t i = 0; i < size; i += 1) {
    plan->kernel_real[i] = plan->chirp_real[i];
    plan->kernel_imaginary[i] = -plan->chirp_imaginary[i];
    if (i > 0) {
      plan->kernel_real[m - i] = plan->chirp_real[i];
      plan->kernel_imaginary[m - i] = -plan->chirp_imaginary[i];
    }
  }
  feq_fft_in_place(plan->kernel_real.data(), plan->kernel_imaginary.data(), m,
                   0);

  plan->work_real.assign(m, 0.0);
  plan->work_imaginary.assign(m, 0.0);
  return plan;
}

void feq_dft_destroy(FeqDft* plan) { delete plan; }

void feq_dft_in_place(FeqDft* plan,
                      double* real,
                      double* imaginary,
                      int inverse) {
  if (plan == nullptr || real == nullptr || imaginary == nullptr) {
    return;
  }
  const uint32_t n = plan->n;
  const uint32_t m = plan->m;
  /*
   * The inverse is the forward transform of the conjugate, conjugated, so one
   * code path serves both. Unnormalised either way, matching the radix-2
   * transform: the caller divides by N.
   */
  const double sign = inverse != 0 ? -1.0 : 1.0;

  std::fill(plan->work_real.begin(), plan->work_real.end(), 0.0);
  std::fill(plan->work_imaginary.begin(), plan->work_imaginary.end(), 0.0);
  for (uint32_t i = 0; i < n; i += 1) {
    const double xr = real[i];
    const double xi = sign * imaginary[i];
    plan->work_real[i] =
        xr * plan->chirp_real[i] - xi * plan->chirp_imaginary[i];
    plan->work_imaginary[i] =
        xr * plan->chirp_imaginary[i] + xi * plan->chirp_real[i];
  }

  feq_fft_in_place(plan->work_real.data(), plan->work_imaginary.data(), m, 0);
  for (uint32_t i = 0; i < m; i += 1) {
    const double ar = plan->work_real[i];
    const double ai = plan->work_imaginary[i];
    plan->work_real[i] =
        ar * plan->kernel_real[i] - ai * plan->kernel_imaginary[i];
    plan->work_imaginary[i] =
        ar * plan->kernel_imaginary[i] + ai * plan->kernel_real[i];
  }
  feq_fft_in_place(plan->work_real.data(), plan->work_imaginary.data(), m, 1);

  // That inverse is unnormalised too, so the 1/M belongs here — it is the
  // convolution's own scaling and nothing to do with the caller's 1/N.
  const double scale = 1.0 / static_cast<double>(m);
  for (uint32_t i = 0; i < n; i += 1) {
    const double cr = plan->work_real[i] * scale;
    const double ci = plan->work_imaginary[i] * scale;
    real[i] = cr * plan->chirp_real[i] - ci * plan->chirp_imaginary[i];
    imaginary[i] =
        sign * (cr * plan->chirp_imaginary[i] + ci * plan->chirp_real[i]);
  }
}

}  // extern "C"
