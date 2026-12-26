/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The transform, Bluestein's and the convolver as they were before any of
 * them was made faster: what the ones in the core have to match in every bit.
 *
 * NOT TO BE IMPROVED. Every kernel, room and noise profile anybody has heard
 * was made with these roundings, and a reference brought up to date with the
 * code it judges judges nothing. If the core's transform is ever meant to
 * change its bits, that is a change of the sound, to be measured and decided
 * as one, and this file goes with it in the same commit.
 */
#ifndef FLUIDEQ_FFT_REFERENCE_H
#define FLUIDEQ_FFT_REFERENCE_H

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <vector>

namespace fft_reference {

inline void transform(double* real,
                      double* imaginary,
                      uint32_t size,
                      int inverse) {
  for (uint32_t i = 1, j = 0; i < size; ++i) {
    uint32_t bit = size >> 1;
    for (; (j & bit) != 0; bit >>= 1) {
      j ^= bit;
    }
    j ^= bit;
    if (i < j) {
      const double tr = real[i];
      real[i] = real[j];
      real[j] = tr;
      const double ti = imaginary[i];
      imaginary[i] = imaginary[j];
      imaginary[j] = ti;
    }
  }
  for (uint32_t length = 2; length <= size; length <<= 1) {
    const double angle =
        ((inverse != 0 ? 2.0 : -2.0) * 3.14159265358979323846) /
        static_cast<double>(length);
    const double step_real = std::cos(angle);
    const double step_imaginary = std::sin(angle);
    const uint32_t half = length / 2;
    for (uint32_t start = 0; start < size; start += length) {
      double twiddle_real = 1.0;
      double twiddle_imaginary = 0.0;
      for (uint32_t k = 0; k < half; ++k) {
        const double top_real = real[start + k];
        const double top_imaginary = imaginary[start + k];
        const double bottom_real = real[start + k + half] * twiddle_real -
                                   imaginary[start + k + half] *
                                       twiddle_imaginary;
        const double bottom_imaginary =
            real[start + k + half] * twiddle_imaginary +
            imaginary[start + k + half] * twiddle_real;
        real[start + k] = top_real + bottom_real;
        imaginary[start + k] = top_imaginary + bottom_imaginary;
        real[start + k + half] = top_real - bottom_real;
        imaginary[start + k + half] = top_imaginary - bottom_imaginary;
        const double next_real =
            twiddle_real * step_real - twiddle_imaginary * step_imaginary;
        twiddle_imaginary =
            twiddle_real * step_imaginary + twiddle_imaginary * step_real;
        twiddle_real = next_real;
      }
    }
  }
}

/** `feq_dft_in_place` with its plan made on the spot. */
inline void transform_any(double* real,
                          double* imaginary,
                          uint32_t n,
                          int inverse) {
  uint32_t m = 1;
  while (m < n * 2 - 1) {
    m *= 2;
  }
  std::vector<double> chirp_real(n), chirp_imaginary(n);
  std::vector<double> kernel_real(m, 0.0), kernel_imaginary(m, 0.0);
  for (uint32_t i = 0; i < n; i += 1) {
    const uint64_t squared =
        (static_cast<uint64_t>(i) * static_cast<uint64_t>(i)) %
        (2ull * static_cast<uint64_t>(n));
    const double angle = -3.14159265358979323846 *
                         static_cast<double>(squared) / static_cast<double>(n);
    chirp_real[i] = std::cos(angle);
    chirp_imaginary[i] = std::sin(angle);
  }
  for (uint32_t i = 0; i < n; i += 1) {
    kernel_real[i] = chirp_real[i];
    kernel_imaginary[i] = -chirp_imaginary[i];
    if (i > 0) {
      kernel_real[m - i] = chirp_real[i];
      kernel_imaginary[m - i] = -chirp_imaginary[i];
    }
  }
  transform(kernel_real.data(), kernel_imaginary.data(), m, 0);

  const double sign = inverse != 0 ? -1.0 : 1.0;
  std::vector<double> work_real(m, 0.0), work_imaginary(m, 0.0);
  for (uint32_t i = 0; i < n; i += 1) {
    const double xr = real[i];
    const double xi = sign * imaginary[i];
    work_real[i] = xr * chirp_real[i] - xi * chirp_imaginary[i];
    work_imaginary[i] = xr * chirp_imaginary[i] + xi * chirp_real[i];
  }
  transform(work_real.data(), work_imaginary.data(), m, 0);
  for (uint32_t i = 0; i < m; i += 1) {
    const double ar = work_real[i];
    const double ai = work_imaginary[i];
    work_real[i] = ar * kernel_real[i] - ai * kernel_imaginary[i];
    work_imaginary[i] = ar * kernel_imaginary[i] + ai * kernel_real[i];
  }
  transform(work_real.data(), work_imaginary.data(), m, 1);
  const double scale = 1.0 / static_cast<double>(m);
  for (uint32_t i = 0; i < n; i += 1) {
    const double cr = work_real[i] * scale;
    const double ci = work_imaginary[i] * scale;
    real[i] = cr * chirp_real[i] - ci * chirp_imaginary[i];
    imaginary[i] = sign * (cr * chirp_imaginary[i] + ci * chirp_real[i]);
  }
}

/** The partitioned convolver: one kernel, one stream, no changes or fades. */
class Convolver {
 public:
  explicit Convolver(const std::vector<float>& taps) {
    const size_t partitions = (taps.size() + kPartition - 1) / kPartition;
    for (size_t index = 0; index < partitions; ++index) {
      Spectrum one;
      for (size_t at = 0; at < kPartition; ++at) {
        const size_t tap = index * kPartition + at;
        one.real[at] = tap < taps.size() ? static_cast<double>(taps[tap]) : 0.0;
      }
      transform(one.real.data(), one.imaginary.data(), kSize, 0);
      kernel_.push_back(one);
    }
    history_.resize(partitions);
  }

  /** One sample in, one out, before it is rounded to the float it leaves as. */
  double next(float sample) {
    pending_[filled_++] = static_cast<double>(sample);
    if (filled_ == kPartition) {
      flush();
    }
    const double out = ready_[read_];
    read_ = (read_ + 1) % ready_.size();
    return out;
  }

 private:
  static constexpr size_t kPartition = 512;
  static constexpr uint32_t kSize = 1024;
  struct Spectrum {
    std::vector<double> real = std::vector<double>(kSize, 0.0);
    std::vector<double> imaginary = std::vector<double>(kSize, 0.0);
  };

  void flush() {
    Spectrum work;
    std::copy(pending_.begin(), pending_.end(), work.real.begin());
    transform(work.real.data(), work.imaginary.data(), kSize, 0);
    const size_t partitions = kernel_.size();
    cursor_ = (cursor_ + 1) % partitions;
    history_[cursor_] = work;
    Spectrum sum;
    for (size_t index = 0; index < partitions; ++index) {
      const Spectrum& input = history_[(cursor_ + partitions - index) % partitions];
      for (uint32_t bin = 0; bin < kSize; ++bin) {
        const double real = input.real[bin];
        const double imaginary = input.imaginary[bin];
        sum.real[bin] += real * kernel_[index].real[bin] -
                         imaginary * kernel_[index].imaginary[bin];
        sum.imaginary[bin] += real * kernel_[index].imaginary[bin] +
                              imaginary * kernel_[index].real[bin];
      }
    }
    transform(sum.real.data(), sum.imaginary.data(), kSize, 1);
    for (size_t at = 0; at < kPartition; ++at) {
      ready_[write_] = sum.real[at] / kSize + overlap_[at];
      write_ = (write_ + 1) % ready_.size();
      overlap_[at] = sum.real[kPartition + at] / kSize;
    }
    filled_ = 0;
  }

  std::vector<Spectrum> kernel_;
  std::vector<Spectrum> history_;
  std::vector<double> pending_ = std::vector<double>(kPartition, 0.0);
  std::vector<double> overlap_ = std::vector<double>(kPartition, 0.0);
  std::vector<double> ready_ = std::vector<double>(kPartition * 3, 0.0);
  size_t cursor_ = 0;
  size_t filled_ = 0;
  size_t read_ = 0;
  size_t write_ = kPartition;
};

}  // namespace fft_reference

#endif  // FLUIDEQ_FFT_REFERENCE_H
