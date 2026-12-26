/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The passes the radix-2 transform is made of (`fft.cpp`).
 *
 * EVERY SAMPLE COMES OUT OF THE SAME OPERATIONS IN THE SAME ORDER as in the
 * plain transform these replaced, which `fft_test.cpp` keeps as its
 * reference: the same twiddle, the same two products, the same sum. What
 * changed is what the processor waits for. Three things, none of them
 * arithmetic:
 *
 * - The twiddles are walked once and read back, where the inner loop used to
 *   advance them itself, each one waiting for the one before.
 * - Two stages run together over each group of four. The four values stay in
 *   registers between them, and half of the loads and stores are gone.
 * - Two butterflies run side by side (`fft_lanes.h`).
 *
 * So anything that changes a rounding does not belong here, however small: a
 * real-input transform of half the size, a radix-4 butterfly with its
 * products merged, a twiddle taken from `cos` instead of the walk, a fused
 * multiply-add. Each is a different sound in the last bits, and two graphs
 * that must cancel (a linear-phase kernel against its delay) stop cancelling
 * exactly.
 */
#ifndef FLUIDEQ_FFT_PASSES_H
#define FLUIDEQ_FFT_PASSES_H

#include <array>
#include <cmath>
#include <cstdint>

#include "fft_lanes.h"

/**
 * One stage's twiddles, in order, by repeated multiplication.
 *
 * The only place they come from. The product drifts from the true sine and
 * cosine by a few last bits, and that drift is part of what every kernel and
 * every spectrum was made with, so a table holds this walk, never better
 * values. The first step's `cos` and `sin` are asked for at run time and not
 * written down here: the C runtime rounds them by the processor it finds.
 */
class FeqTwiddleWalk {
 public:
  FeqTwiddleWalk(uint32_t length, int inverse) noexcept {
    const double angle =
        ((inverse != 0 ? 2.0 : -2.0) * 3.14159265358979323846) /
        static_cast<double>(length);
    step_real_ = std::cos(angle);
    step_imaginary_ = std::sin(angle);
  }

  void next(double* real, double* imaginary, uint32_t count) noexcept {
    for (uint32_t k = 0; k < count; ++k) {
      real[k] = real_;
      imaginary[k] = imaginary_;
      const double next_real =
          real_ * step_real_ - imaginary_ * step_imaginary_;
      imaginary_ = real_ * step_imaginary_ + imaginary_ * step_real_;
      real_ = next_real;
    }
  }

 private:
  double step_real_ = 1.0;
  double step_imaginary_ = 0.0;
  double real_ = 1.0;
  double imaginary_ = 0.0;
};

/** Every stage's twiddles in one run: those of 2h points sit at [h, 2h). */
struct FeqTwiddles {
  const double* real;
  const double* imaginary;
};

inline constexpr auto kFeqReversedByte = [] {
  std::array<uint8_t, 256> out{};
  for (uint32_t at = 0; at < out.size(); ++at) {
    uint32_t reversed = 0;
    for (uint32_t bit = 0; bit < 8; ++bit) {
      reversed |= ((at >> bit) & 1u) << (7u - bit);
    }
    out[at] = static_cast<uint8_t>(reversed);
  }
  return out;
}();

/** `value`'s lowest `bits` bits the other way round, for up to sixteen. */
inline uint32_t feq_fft_reversed(uint32_t value, uint32_t bits) noexcept {
  const uint32_t whole =
      (static_cast<uint32_t>(kFeqReversedByte[value & 255u]) << 8) |
      static_cast<uint32_t>(kFeqReversedByte[value >> 8]);
  return whole >> (16u - bits);
}

/**
 * The bit-reversal permutation, visiting only the pairs that trade places.
 *
 * Counting through every index and testing which of the two is lower cost a
 * branch the processor cannot guess at each one. An index split into a high
 * part a, a middle bit when their number is odd, and a low part written as
 * rev(c) reverses to c, the same middle bit and rev(a): so the pairs are
 * exactly the a below c, and there is nothing to test.
 */
inline void feq_fft_reorder(double* real,
                            double* imaginary,
                            uint32_t size) noexcept {
  uint32_t bits = 0;
  while ((size >> bits) > 1u) {
    ++bits;
  }
  const uint32_t low = bits / 2u;
  const uint32_t high = bits - low;
  const uint32_t side = 1u << low;
  const uint32_t middles = 1u << (bits & 1u);
  for (uint32_t c = 1; c < side; ++c) {
    const uint32_t reversed_c = feq_fft_reversed(c, low);
    for (uint32_t a = 0; a < c; ++a) {
      const uint32_t reversed_a = feq_fft_reversed(a, low);
      for (uint32_t middle = 0; middle < middles; ++middle) {
        const uint32_t i = (a << high) | (middle << low) | reversed_c;
        const uint32_t j = (c << high) | (middle << low) | reversed_a;
        const double kept_real = real[i];
        real[i] = real[j];
        real[j] = kept_real;
        const double kept_imaginary = imaginary[i];
        imaginary[i] = imaginary[j];
        imaginary[j] = kept_imaginary;
      }
    }
  }
}

template <class Lanes>
struct FeqComplexLanes {
  Lanes real;
  Lanes imaginary;
};

/** One butterfly, its operands in the order the reference has them. */
template <class Lanes>
inline void feq_fft_butterfly(FeqComplexLanes<Lanes>& top,
                              FeqComplexLanes<Lanes>& bottom,
                              const FeqComplexLanes<Lanes>& twiddle) noexcept {
  const Lanes turned_real =
      bottom.real * twiddle.real - bottom.imaginary * twiddle.imaginary;
  const Lanes turned_imaginary =
      bottom.real * twiddle.imaginary + bottom.imaginary * twiddle.real;
  bottom.real = top.real - turned_real;
  bottom.imaginary = top.imaginary - turned_imaginary;
  top.real = top.real + turned_real;
  top.imaginary = top.imaginary + turned_imaginary;
}

template <class Lanes>
inline FeqComplexLanes<Lanes> feq_fft_load(const double* real,
                                           const double* imaginary) noexcept {
  return {Lanes::load(real), Lanes::load(imaginary)};
}

template <class Lanes>
inline void feq_fft_store(const FeqComplexLanes<Lanes>& value,
                          double* real,
                          double* imaginary) noexcept {
  value.real.store(real);
  value.imaginary.store(imaginary);
}

/**
 * Twiddles `from` to `from + count` of the stage of `2 * half` points, over
 * the whole transform. `half` and `count` are multiples of the lane count.
 */
template <class Lanes>
inline void feq_fft_stage(double* real,
                          double* imaginary,
                          uint32_t size,
                          uint32_t half,
                          uint32_t from,
                          uint32_t count,
                          const FeqTwiddles& twiddles) noexcept {
  for (uint32_t start = from; start < size; start += 2u * half) {
    double* top_real = real + start;
    double* top_imaginary = imaginary + start;
    double* bottom_real = top_real + half;
    double* bottom_imaginary = top_imaginary + half;
    for (uint32_t k = 0; k < count; k += Lanes::kCount) {
      auto top = feq_fft_load<Lanes>(top_real + k, top_imaginary + k);
      auto bottom = feq_fft_load<Lanes>(bottom_real + k, bottom_imaginary + k);
      feq_fft_butterfly(top, bottom,
                        feq_fft_load<Lanes>(twiddles.real + k,
                                            twiddles.imaginary + k));
      feq_fft_store(top, top_real + k, top_imaginary + k);
      feq_fft_store(bottom, bottom_real + k, bottom_imaginary + k);
    }
  }
}

/**
 * The stages of `2 * half` and `4 * half` points, one group of four at a time.
 *
 * In the second stage the pairs are (0, 2) and (1, 3), and 1 and 3 sit `half`
 * further into their block, so their twiddles are `half` further on.
 */
template <class Lanes>
inline void feq_fft_two_stages(double* real,
                               double* imaginary,
                               uint32_t size,
                               uint32_t half,
                               const FeqTwiddles& table) noexcept {
  const FeqTwiddles first = {table.real + half, table.imaginary + half};
  const FeqTwiddles second = {table.real + 2u * half,
                              table.imaginary + 2u * half};
  const FeqTwiddles third = {second.real + half, second.imaginary + half};
  for (uint32_t start = 0; start < size; start += 4u * half) {
    double* r0 = real + start;
    double* r1 = r0 + half;
    double* r2 = r1 + half;
    double* r3 = r2 + half;
    double* i0 = imaginary + start;
    double* i1 = i0 + half;
    double* i2 = i1 + half;
    double* i3 = i2 + half;
    for (uint32_t k = 0; k < half; k += Lanes::kCount) {
      auto a = feq_fft_load<Lanes>(r0 + k, i0 + k);
      auto b = feq_fft_load<Lanes>(r1 + k, i1 + k);
      auto c = feq_fft_load<Lanes>(r2 + k, i2 + k);
      auto d = feq_fft_load<Lanes>(r3 + k, i3 + k);
      const auto turn =
          feq_fft_load<Lanes>(first.real + k, first.imaginary + k);
      feq_fft_butterfly(a, b, turn);
      feq_fft_butterfly(c, d, turn);
      feq_fft_butterfly(
          a, c, feq_fft_load<Lanes>(second.real + k, second.imaginary + k));
      feq_fft_butterfly(
          b, d, feq_fft_load<Lanes>(third.real + k, third.imaginary + k));
      feq_fft_store(a, r0 + k, i0 + k);
      feq_fft_store(b, r1 + k, i1 + k);
      feq_fft_store(c, r2 + k, i2 + k);
      feq_fft_store(d, r3 + k, i3 + k);
    }
  }
}

/** The stages of two and four points, where the partners are neighbours. */
inline void feq_fft_first_stages(FeqOneLane,
                                 double* real,
                                 double* imaginary,
                                 uint32_t size,
                                 const FeqTwiddles& table) noexcept {
  feq_fft_two_stages<FeqOneLane>(real, imaginary, size, 1, table);
}

#if FEQ_HAS_TWO_LANES
/** Two groups of four side by side: `size` is a multiple of eight. */
inline void feq_fft_first_stages(FeqTwoLanes,
                                 double* real,
                                 double* imaginary,
                                 uint32_t size,
                                 const FeqTwiddles& table) noexcept {
  using Complex = FeqComplexLanes<FeqTwoLanes>;
  const auto twiddle = [&table](uint32_t at) noexcept -> Complex {
    return {FeqTwoLanes::both(table.real[at]),
            FeqTwoLanes::both(table.imaginary[at])};
  };
  const Complex first = twiddle(1);
  const Complex second = twiddle(2);
  const Complex third = twiddle(3);
  // The first of each group in one register, the second in the next, and so
  // on; and back, which is the same exchange again.
  const auto even = [](const double* at) noexcept -> FeqTwoLanes {
    return {_mm_unpacklo_pd(_mm_loadu_pd(at), _mm_loadu_pd(at + 4))};
  };
  const auto odd = [](const double* at) noexcept -> FeqTwoLanes {
    return {_mm_unpackhi_pd(_mm_loadu_pd(at), _mm_loadu_pd(at + 4))};
  };
  const auto put = [](double* at, FeqTwoLanes one, FeqTwoLanes next) noexcept {
    _mm_storeu_pd(at, _mm_unpacklo_pd(one.value, next.value));
    _mm_storeu_pd(at + 4, _mm_unpackhi_pd(one.value, next.value));
  };
  for (uint32_t start = 0; start < size; start += 8u) {
    double* re = real + start;
    double* im = imaginary + start;
    Complex a = {even(re), even(im)};
    Complex b = {odd(re), odd(im)};
    Complex c = {even(re + 2), even(im + 2)};
    Complex d = {odd(re + 2), odd(im + 2)};
    feq_fft_butterfly(a, b, first);
    feq_fft_butterfly(c, d, first);
    feq_fft_butterfly(a, c, second);
    feq_fft_butterfly(b, d, third);
    put(re, a.real, b.real);
    put(im, a.imaginary, b.imaginary);
    put(re + 2, c.real, d.real);
    put(im + 2, c.imaginary, d.imaginary);
  }
}
#endif

/** A stage no table covers: its twiddles walked once, a run at a time. */
template <class Lanes>
inline void feq_fft_walked_stage(double* real,
                                 double* imaginary,
                                 uint32_t size,
                                 uint32_t half,
                                 int inverse) noexcept {
  constexpr uint32_t kRun = 64;
  double run_real[kRun];
  double run_imaginary[kRun];
  FeqTwiddleWalk walk(2u * half, inverse);
  for (uint32_t from = 0; from < half; from += kRun) {
    const uint32_t count = half - from < kRun ? half - from : kRun;
    walk.next(run_real, run_imaginary, count);
    feq_fft_stage<Lanes>(real, imaginary, size, half, from, count,
                         {run_real, run_imaginary});
  }
}

/**
 * The transform: `size` a power of two, `table` good for the stages of up to
 * `tabled` points and the rest walked. The same bits whatever `tabled` is.
 */
template <class Lanes>
inline void feq_fft_run(double* real,
                        double* imaginary,
                        uint32_t size,
                        int inverse,
                        const FeqTwiddles& table,
                        uint32_t tabled) noexcept {
  feq_fft_reorder(real, imaginary, size);
  uint32_t half = 1;
  // Eight points is the least the side-by-side form of the first two stages
  // can take, and the least of any transform the app makes is 64.
  if (size >= 8u && tabled >= 4u) {
    feq_fft_first_stages(Lanes{}, real, imaginary, size, table);
    half = 4;
    while (4u * half <= size && 4u * half <= tabled) {
      feq_fft_two_stages<Lanes>(real, imaginary, size, half, table);
      half *= 4u;
    }
  }
  for (; half < size; half *= 2u) {
    if (half < Lanes::kCount) {
      feq_fft_walked_stage<FeqOneLane>(real, imaginary, size, half, inverse);
    } else if (2u * half <= tabled) {
      feq_fft_stage<Lanes>(real, imaginary, size, half, 0, half,
                           {table.real + half, table.imaginary + half});
    } else {
      feq_fft_walked_stage<Lanes>(real, imaginary, size, half, inverse);
    }
  }
}

#endif  // FLUIDEQ_FFT_PASSES_H
