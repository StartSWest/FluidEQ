/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * One double or two side by side, with the same three operations.
 *
 * The transform is written once over these, so the plain and the two-at-a-time
 * forms cannot drift apart. Two lanes change
 * nothing in the sound: an SSE2 add, subtract or multiply rounds each lane
 * exactly as the scalar instruction does, under the same rounding and
 * denormal modes, and neither compiler may fuse a multiply with an add here
 * (`/fp:precise`, `-ffp-contract=off`), which would round once instead of
 * twice. `fft_test.cpp` holds both forms to the scalar reference, bit by bit.
 *
 * Two and not four: AVX needs a check at run time, because the engine loads
 * into audiodg.exe on every kind of PC, while SSE2 is part of x64 itself.
 * Other processors take the one-lane form and whatever their compiler makes
 * of it.
 */
#ifndef FLUIDEQ_FFT_LANES_H
#define FLUIDEQ_FFT_LANES_H

#include <cstdint>

#if defined(_M_X64) || defined(__x86_64__)
#include <emmintrin.h>
#define FEQ_HAS_TWO_LANES 1
#endif

struct FeqOneLane {
  static constexpr uint32_t kCount = 1;
  double value;

  static FeqOneLane load(const double* from) noexcept { return {*from}; }
  void store(double* to) const noexcept { *to = value; }
  friend FeqOneLane operator+(FeqOneLane a, FeqOneLane b) noexcept {
    return {a.value + b.value};
  }
  friend FeqOneLane operator-(FeqOneLane a, FeqOneLane b) noexcept {
    return {a.value - b.value};
  }
  friend FeqOneLane operator*(FeqOneLane a, FeqOneLane b) noexcept {
    return {a.value * b.value};
  }
};

#if FEQ_HAS_TWO_LANES
struct FeqTwoLanes {
  static constexpr uint32_t kCount = 2;
  __m128d value;

  static FeqTwoLanes load(const double* from) noexcept {
    return {_mm_loadu_pd(from)};
  }
  static FeqTwoLanes both(double one) noexcept { return {_mm_set1_pd(one)}; }
  void store(double* to) const noexcept { _mm_storeu_pd(to, value); }
  friend FeqTwoLanes operator+(FeqTwoLanes a, FeqTwoLanes b) noexcept {
    return {_mm_add_pd(a.value, b.value)};
  }
  friend FeqTwoLanes operator-(FeqTwoLanes a, FeqTwoLanes b) noexcept {
    return {_mm_sub_pd(a.value, b.value)};
  }
  friend FeqTwoLanes operator*(FeqTwoLanes a, FeqTwoLanes b) noexcept {
    return {_mm_mul_pd(a.value, b.value)};
  }
};
using FeqLanes = FeqTwoLanes;
#else
using FeqLanes = FeqOneLane;
#endif

#endif  // FLUIDEQ_FFT_LANES_H
