/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The transform is faster than it was and sounds the same, taken literally:
 * every bit of every result equals the plain transform's (`fft_reference.h`).
 *
 * Not "within -270 dB": a kernel, a room and a noise profile are all built
 * out of this, and a difference nobody could hear in one transform still
 * makes a second build of the same rack a different file, which is what the
 * audit receipts and the engine's own comparisons are read by.
 *
 * The first thing `main` does is transform with nothing prepared, and that
 * order matters: a process can only be unprepared once.
 */
#include "fft_reference.h"

#include <cfloat>
#include <cstdio>
#include <cstdlib>
#include <functional>
#include <limits>
#include <new>
#include <string>

#include "../src/fft_passes.h"
#include "dsp_test_support.h"
#include "fluideq/convolver.h"
#include "fluideq/denormals.h"

namespace {
bool g_counting = false;
uint32_t g_allocations = 0;
}  // namespace

void* operator new(size_t size) {
  if (g_counting) ++g_allocations;
  if (void* at = std::malloc(size == 0 ? 1 : size)) return at;
  throw std::bad_alloc();
}
void* operator new[](size_t size) { return ::operator new(size); }
void operator delete(void* at) noexcept { std::free(at); }
void operator delete[](void* at) noexcept { std::free(at); }
void operator delete(void* at, size_t) noexcept { std::free(at); }
void operator delete[](void* at, size_t) noexcept { std::free(at); }

namespace {
using feq_test::check;

struct Signal {
  std::vector<double> real;
  std::vector<double> imaginary;
};

/** Knuth's 64-bit generator: the same numbers on every machine. */
class Noise {
 public:
  double next() {
    state_ = state_ * 6364136223846793005ull + 1442695040888963407ull;
    return static_cast<double>(state_ >> 11) / 4503599627370496.0 - 1.0;
  }

 private:
  uint64_t state_ = 41;
};

/** What a transform is handed in this app, and what it had better survive. */
const std::vector<std::pair<std::string, std::function<Signal(uint32_t)>>>&
inputs() {
  static const std::vector<
      std::pair<std::string, std::function<Signal(uint32_t)>>>
      all = {
          {"random",
           [](uint32_t size) {
             Noise noise;
             Signal out{std::vector<double>(size), std::vector<double>(size)};
             for (uint32_t i = 0; i < size; ++i) {
               out.real[i] = noise.next();
               out.imaginary[i] = noise.next();
             }
             return out;
           }},
          // The convolver's own: a block of float samples, then nothing.
          {"half a block of audio",
           [](uint32_t size) {
             Noise noise;
             Signal out{std::vector<double>(size), std::vector<double>(size)};
             for (uint32_t i = 0; i < size / 2; ++i) {
               out.real[i] = static_cast<float>(0.4 * noise.next());
             }
             return out;
           }},
          {"silence",
           [](uint32_t size) {
             return Signal{std::vector<double>(size),
                           std::vector<double>(size)};
           }},
          // The sign of a zero is a bit like any other.
          {"zeros of both signs",
           [](uint32_t size) {
             Noise noise;
             Signal out{std::vector<double>(size), std::vector<double>(size)};
             for (uint32_t i = 0; i < size; ++i) {
               out.real[i] = noise.next() < 0.0 ? -0.0 : 0.0;
               out.imaginary[i] = noise.next() < 0.0 ? -0.0 : 0.0;
             }
             return out;
           }},
          {"denormals",
           [](uint32_t size) {
             Noise noise;
             Signal out{std::vector<double>(size), std::vector<double>(size)};
             for (uint32_t i = 0; i < size; ++i) {
               out.real[i] = noise.next() * 64.0 * DBL_TRUE_MIN * (i % 7);
               out.imaginary[i] = noise.next() * DBL_MIN;
             }
             return out;
           }},
          {"full scale",
           [](uint32_t size) {
             Signal out{std::vector<double>(size), std::vector<double>(size)};
             for (uint32_t i = 0; i < size; ++i) {
               out.real[i] = (i & 1u) != 0 ? -1.0 : 1.0;
               out.imaginary[i] = (i & 2u) != 0 ? -1.0 : 1.0;
             }
             return out;
           }},
          {"the largest floats",
           [](uint32_t size) {
             Noise noise;
             Signal out{std::vector<double>(size), std::vector<double>(size)};
             for (uint32_t i = 0; i < size; ++i) {
               out.real[i] = noise.next() < 0.0 ? -FLT_MAX : FLT_MAX;
               out.imaginary[i] = noise.next() * FLT_MAX;
             }
             return out;
           }},
      };
  return all;
}

/** How many of the numbers differ in any bit. */
uint32_t bits_apart(const Signal& one, const Signal& other) {
  uint32_t count = 0;
  for (size_t i = 0; i < one.real.size(); ++i) {
    count += std::memcmp(&one.real[i], &other.real[i], sizeof(double)) != 0;
    count +=
        std::memcmp(&one.imaginary[i], &other.imaginary[i], sizeof(double)) !=
        0;
  }
  return count;
}

using Transform = std::function<void(Signal&, int)>;

/** Every input, both ways, with and without the audio thread's float mode. */
uint32_t apart_from_reference(uint32_t size, const Transform& transform,
                              bool say = true) {
  uint32_t total = 0;
  const auto sweep = [&](const char* mode) {
    for (const auto& [name, make] : inputs()) {
      for (int inverse = 0; inverse < 2; ++inverse) {
        Signal expected = make(size);
        Signal heard = expected;
        fft_reference::transform(expected.real.data(),
                                 expected.imaginary.data(), size, inverse);
        transform(heard, inverse);
        const uint32_t apart = bits_apart(expected, heard);
        if (apart != 0 && say) {
          std::printf("       %u points, %s, %s, %s: %u numbers differ\n",
                      size, name.c_str(), inverse != 0 ? "inverse" : "forward",
                      mode, apart);
        }
        total += apart;
      }
    }
  };
  sweep("denormals kept");
  {
    const FeqScopedDenormalsOff off;
    sweep("denormals off");
  }
  return total;
}

void in_place(Signal& signal, int inverse) {
  feq_fft_in_place(signal.real.data(), signal.imaginary.data(),
                   static_cast<uint32_t>(signal.real.size()), inverse);
}

/**
 * A table of our own, so any amount of it can be handed over. What is past
 * `ready` points is not a number, so a stage read too early shows.
 */
struct Table {
  std::vector<double> real[2];
  std::vector<double> imaginary[2];

  Table(uint32_t size, uint32_t ready) {
    for (int way = 0; way < 2; ++way) {
      real[way].assign(size, std::numeric_limits<double>::quiet_NaN());
      imaginary[way].assign(size, std::numeric_limits<double>::quiet_NaN());
      for (uint32_t half = 1; half < ready; half *= 2) {
        FeqTwiddleWalk walk(2 * half, way);
        walk.next(real[way].data() + half, imaginary[way].data() + half, half);
      }
    }
  }
  FeqTwiddles of(int inverse) const {
    return {real[inverse].data(), imaginary[inverse].data()};
  }
};

void test_nothing_prepared() {
  uint32_t apart = 0;
  for (uint32_t size = 1; size <= 4096; size *= 2) {
    apart += apart_from_reference(size, in_place);
  }
  check(apart == 0, "nothing prepared: every size to 4096 matches in every bit");
}

/** Every size in use: 1024 to the APO's quarter of a million. */
void test_every_size() {
  uint32_t apart = 0;
  // A larger transform than the table made so far reads the stages that are
  // there and walks the rest.
  feq_fft_prepare(1024);
  for (uint32_t size = 1; size <= 8192; size *= 2) {
    apart += apart_from_reference(size, in_place);
  }
  check(apart == 0, "ready to 1024: every size to 8192 matches in every bit");

  apart = 0;
  feq_fft_prepare(1u << 20);
  for (uint32_t size = 1; size <= (1u << 18); size *= 2) {
    apart += apart_from_reference(size, in_place);
  }
  check(apart == 0, "all ready: every size to 262144 matches in every bit");
}

/** The plain form other processors build, and every amount of table. */
template <class Lanes>
void test_lanes(const char* what) {
  uint32_t apart = 0;
  for (uint32_t tabled = 1; tabled <= 2048; tabled *= 2) {
    const Table table(2048, tabled);
    for (uint32_t size = 1; size <= 2048; size *= 2) {
      apart += apart_from_reference(size, [&](Signal& signal, int inverse) {
        feq_fft_run<Lanes>(signal.real.data(), signal.imaginary.data(), size,
                           inverse, table.of(inverse), tabled);
      });
    }
  }
  check(apart == 0, what);
}

/** The comparison sees one last bit, in the data and in a single twiddle. */
void test_positive_controls() {
  const auto nudged = [](double value) {
    return std::nextafter(value, std::numeric_limits<double>::infinity());
  };
  Signal one = inputs()[0].second(1024);
  Signal other = one;
  other.imaginary[700] = nudged(other.imaginary[700]);
  check(bits_apart(one, one) == 0 && bits_apart(one, other) == 1,
        "POSITIVE CONTROL: one last bit in one number is one difference");
  other = one;
  other.real[3] = 0.0;
  one.real[3] = -0.0;
  check(bits_apart(one, other) == 1,
        "POSITIVE CONTROL: a zero of the other sign is a difference");

  for (const uint32_t size : {1024u, 16384u}) {
    Table table(size, size);
    // The last stage's hundredth twiddle, which two numbers of the result use.
    double& twiddle = table.real[0][size / 2 + 100];
    twiddle = nudged(twiddle);
    const uint32_t apart = apart_from_reference(
        size,
        [&](Signal& signal, int inverse) {
          feq_fft_run<FeqLanes>(signal.real.data(), signal.imaginary.data(),
                                size, inverse, table.of(inverse), size);
        },
        false);
    std::printf("       %u points, one twiddle one last bit away: %u differ\n",
                size, apart);
    check(apart > 0, "POSITIVE CONTROL: a transform one last bit away fails");
  }

  // The tempting improvement: every twiddle straight from cos and sin.
  Table exact(1024, 1024);
  for (uint32_t half = 1; half < 1024; half *= 2) {
    for (uint32_t k = 0; k < half; ++k) {
      const double angle = feq_test::kPi * k / half;
      exact.real[0][half + k] = exact.real[1][half + k] = std::cos(angle);
      exact.imaginary[0][half + k] = -std::sin(angle);
      exact.imaginary[1][half + k] = std::sin(angle);
    }
  }
  check(apart_from_reference(
            1024,
            [&](Signal& signal, int inverse) {
              feq_fft_run<FeqLanes>(signal.real.data(),
                                    signal.imaginary.data(), 1024, inverse,
                                    exact.of(inverse), 1024);
            },
            false) > 0,
        "POSITIVE CONTROL: better twiddles are different twiddles");
}

/** Bluestein's, at the voice cleaner's window and at sizes nobody asked for. */
void test_any_size() {
  uint32_t apart = 0;
  for (const uint32_t size : {960u, 1u, 3u, 480u, 1000u, 1023u}) {
    FeqDft* plan = feq_dft_create(size);
    check(plan != nullptr, "any size: the plan is made");
    if (plan == nullptr) continue;
    for (const auto& [name, make] : inputs()) {
      for (int inverse = 0; inverse < 2; ++inverse) {
        Signal expected = make(size);
        Signal heard = expected;
        fft_reference::transform_any(expected.real.data(),
                                     expected.imaginary.data(), size, inverse);
        feq_dft_in_place(plan, heard.real.data(), heard.imaginary.data(),
                         inverse);
        apart += bits_apart(expected, heard);
      }
    }
    feq_dft_destroy(plan);
  }
  check(apart == 0, "any size: 960 points and five others match in every bit");
}

/** Nothing on the heap: prepared, unprepared and through Bluestein's plan. */
void test_no_allocation(bool prepared) {
  Signal signal = inputs()[0].second(16384);
  FeqDft* plan = prepared ? feq_dft_create(960) : nullptr;
  g_allocations = 0;
  g_counting = true;
  for (uint32_t size = 64; size <= 16384; size *= 2) {
    feq_fft_in_place(signal.real.data(), signal.imaginary.data(), size, 0);
    feq_fft_in_place(signal.real.data(), signal.imaginary.data(), size, 1);
  }
  if (plan != nullptr) {
    feq_dft_in_place(plan, signal.real.data(), signal.imaginary.data(), 0);
  }
  g_counting = false;
  const uint32_t transforms = g_allocations;
  g_counting = true;
  ::operator delete(::operator new(sizeof(double)));
  g_counting = false;
  feq_dft_destroy(plan);
  check(transforms == 0, prepared ? "no allocation: prepared"
                                  : "no allocation: nothing prepared");
  check(g_allocations > transforms,
        "POSITIVE CONTROL: the count sees one block");
}

}  // namespace

int main() {
  test_no_allocation(false);
  test_nothing_prepared();
  test_every_size();
  test_lanes<FeqOneLane>("one lane, any amount of table: the same bits");
#if FEQ_HAS_TWO_LANES
  test_lanes<FeqTwoLanes>("two lanes, any amount of table: the same bits");
#endif
  test_positive_controls();
  test_any_size();
  test_no_allocation(true);
  return feq_test::finish();
}
