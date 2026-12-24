/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The convolver the rooms, the linear EQ and the headphone curves run on,
 * held bit by bit to the plain one it was (`fft_reference.h`): its output,
 * a change's output, and the crossfade from one kernel to another.
 *
 * `fft_test.cpp` holds the transforms alone. This is the sum over the
 * partitions between them, where an order of additions is easy to change and
 * impossible to hear.
 */
#include "fft_reference.h"

#include <cstdio>
#include <cstdlib>
#include <memory>
#include <new>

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

constexpr uint32_t kPartition = 512;

struct KernelDeleter {
  void operator()(FeqConvolverKernel* at) const noexcept {
    feq_convolver_kernel_destroy(at);
  }
};
struct ConvolverDeleter {
  void operator()(FeqConvolver* at) const noexcept {
    feq_convolver_destroy(at);
  }
};
using Kernel = std::unique_ptr<FeqConvolverKernel, KernelDeleter>;
using Running = std::unique_ptr<FeqConvolver, ConvolverDeleter>;

Kernel kernel_of(const std::vector<float>& taps) {
  return Kernel(feq_convolver_kernel_create(
      taps.data(), static_cast<uint32_t>(taps.size())));
}

double noise(uint64_t& state) {
  state = state * 6364136223846793005ull + 1442695040888963407ull;
  return static_cast<double>(state >> 11) / 4503599627370496.0 - 1.0;
}

/** A decaying response, so the last partitions are small beside the first. */
std::vector<float> response(uint32_t length, uint64_t seed) {
  std::vector<float> out(length);
  for (uint32_t at = 0; at < length; ++at) {
    out[at] = static_cast<float>(noise(seed) *
                                 std::exp(-6.0 * at / static_cast<double>(length)));
  }
  return out;
}

/** Loud, then full scale, then quiet, then nothing, so the tail runs out. */
std::vector<float> programme(uint32_t frames) {
  uint64_t seed = 99;
  std::vector<float> out(frames);
  for (uint32_t at = 0; at < frames; ++at) {
    const uint32_t part = at * 4u / frames;
    const double sample = noise(seed);
    out[at] = part == 0   ? static_cast<float>(0.5 * sample)
              : part == 1 ? (sample < 0.0 ? -1.0f : 1.0f)
              : part == 2 ? static_cast<float>(1e-38 * sample)
                          : 0.0f;
  }
  return out;
}

bool same(float one, float other) {
  return std::memcmp(&one, &other, sizeof(float)) == 0;
}

/** The output of one kernel, in blocks of `block`: how many samples differ. */
uint32_t apart(const std::vector<float>& taps, uint32_t block,
               bool nudge = false) {
  std::vector<float> theirs = taps;
  if (nudge) {
    theirs[theirs.size() / 2] = std::nextafter(theirs[theirs.size() / 2], 2.0f);
  }
  const Kernel kernel = kernel_of(taps);
  const Running state(feq_convolver_create(kernel.get()));
  fft_reference::Convolver reference(theirs);
  const std::vector<float> input = programme(48000);
  std::vector<float> heard = input;
  for (uint32_t at = 0; at < heard.size(); at += block) {
    const auto left = static_cast<uint32_t>(heard.size()) - at;
    feq_convolve(state.get(), heard.data() + at, std::min(block, left));
  }
  uint32_t count = 0;
  for (size_t at = 0; at < input.size(); ++at) {
    count += !same(static_cast<float>(reference.next(input[at])), heard[at]);
  }
  return count;
}

void test_output() {
  uint32_t total = 0;
  // One tap, a partition and either side of it, a graphic EQ, a linear one.
  for (const uint32_t length : {1u, 511u, 512u, 513u, 1025u, 4097u, 16384u}) {
    for (const uint32_t block : {64u, 441u, 480u, 1024u}) {
      const std::vector<float> taps = response(length, length);
      const uint32_t kept = apart(taps, block);
      uint32_t off = 0;
      {
        const FeqScopedDenormalsOff denormals;
        off = apart(taps, block);
      }
      if (kept + off != 0) {
        std::printf("       %u taps, blocks of %u: %u and %u samples differ\n",
                    length, block, kept, off);
      }
      total += kept + off;
    }
  }
  check(total == 0, "convolver: seven kernels, four blocks, the same bits");
  check(apart(response(4097, 5), 480, true) > 0,
        "POSITIVE CONTROL: one tap one last bit away is another output");
}

/**
 * Clicks through a kernel that is mostly gaps. Between them the true output
 * is nothing, so what leaves is the arithmetic's own last bits, and a float
 * carries all of them: under music they are below its rounding, and a sum
 * taken in another order goes unnoticed.
 */
void test_gaps() {
  std::vector<float> taps(4000, 0.0f);
  for (const uint32_t at : {0u, 700u, 1300u, 1301u, 2500u, 3999u}) {
    taps[at] = static_cast<float>(0.9 / (1.0 + at * 0.001));
  }
  uint64_t seed = 41;
  std::vector<float> input(24000, 0.0f);
  for (size_t at = 100; at < input.size(); at += 1777) {
    input[at] = static_cast<float>(noise(seed));
  }
  const Kernel kernel = kernel_of(taps);
  const Running state(feq_convolver_create(kernel.get()));
  fft_reference::Convolver reference(taps);
  std::vector<float> heard = input;
  feq_convolve(state.get(), heard.data(), static_cast<uint32_t>(heard.size()));
  uint32_t count = 0;
  uint32_t residue = 0;
  for (size_t at = 0; at < input.size(); ++at) {
    count += !same(static_cast<float>(reference.next(input[at])), heard[at]);
    residue += heard[at] != 0.0f && std::fabs(heard[at]) < 1e-14f;
  }
  if (count != 0) std::printf("       %u samples differ\n", count);
  check(count == 0, "gaps: the last bits between the clicks are the same");
  check(residue > input.size() / 2,
        "POSITIVE CONTROL: most of what is compared is last bits");
}

/** A dynamic band in linear phase: a second kernel over the same history. */
void test_change() {
  const std::vector<float> taps = response(8192, 11);
  std::vector<float> change(8192, 0.0f);
  const std::vector<float> band = response(1500, 13);
  std::copy(band.begin(), band.end(), change.begin() + 3000);

  const Kernel kernel = kernel_of(taps);
  const int index = feq_convolver_kernel_add_change(
      kernel.get(), change.data(), static_cast<uint32_t>(change.size()));
  check(index == 0, "change: the kernel takes it");
  const Running state(feq_convolver_create(kernel.get()));
  fft_reference::Convolver main_reference(taps);
  fft_reference::Convolver change_reference(change);

  constexpr uint32_t kBlock = 480;
  std::vector<float> input = programme(100 * kBlock);
  std::vector<float> heard(kBlock);
  uint32_t main_apart = 0;
  uint32_t change_apart = 0;
  double loudest = 0.0;
  for (size_t at = 0; at < input.size(); at += kBlock) {
    std::vector<float> block(input.begin() + at, input.begin() + at + kBlock);
    feq_convolve(state.get(), block.data(), kBlock);
    feq_convolver_read_change(state.get(), 0, heard.data(), kBlock);
    for (uint32_t i = 0; i < kBlock; ++i) {
      const float sample = input[at + i];
      main_apart +=
          !same(static_cast<float>(main_reference.next(sample)), block[i]);
      change_apart +=
          !same(static_cast<float>(change_reference.next(sample)), heard[i]);
      loudest = std::max(loudest, std::fabs(static_cast<double>(heard[i])));
    }
  }
  check(main_apart == 0, "change: the kernel under it keeps its bits");
  check(change_apart == 0, "change: its own output has the same bits");
  check(loudest > 0.1, "POSITIVE CONTROL: the change was heard at all");
}

/**
 * One curve faded into another while it plays: `feq_convolver_transfer`.
 *
 * Both kernels as plain convolvers over the same music, blended as `flush`
 * blends them from the first partition finished after the change.
 */
void test_transfer() {
  constexpr uint32_t kBefore = 5000;
  constexpr uint32_t kFade = 2000;
  const std::vector<float> from = response(4097, 21);
  const std::vector<float> to = response(4097, 22);
  const Kernel from_kernel = kernel_of(from);
  const Kernel to_kernel = kernel_of(to);
  const Running before(feq_convolver_create(from_kernel.get()));
  const Running after(feq_convolver_create(to_kernel.get()));
  fft_reference::Convolver from_reference(from);
  fft_reference::Convolver to_reference(to);

  const std::vector<float> input = programme(24000);
  std::vector<float> heard = input;
  feq_convolve(before.get(), heard.data(), kBefore);
  check(feq_convolver_transfer(after.get(), before.get(), kFade) == 1,
        "transfer: taken");
  feq_convolve(after.get(), heard.data() + kBefore,
               static_cast<uint32_t>(heard.size()) - kBefore);

  // Sample n leaves the ring from the partition finished 512 samples earlier.
  const uint32_t first = (kBefore / kPartition + 1u) * kPartition;
  uint32_t remaining = kFade;
  bool fading = false;
  uint32_t count = 0;
  for (uint32_t at = 0; at < input.size(); ++at) {
    const double old_output = from_reference.next(input[at]);
    const double new_output = to_reference.next(input[at]);
    double expected = old_output;
    if (at >= first) {
      if ((at - first) % kPartition == 0) fading = remaining > 0;
      expected = new_output;
      if (fading) {
        const double blend = 1.0 - static_cast<double>(remaining) / kFade;
        expected = old_output + (new_output - old_output) * blend;
        if (remaining > 0) --remaining;
      }
    }
    count += !same(static_cast<float>(expected), heard[at]);
  }
  if (count != 0) std::printf("       %u samples differ\n", count);
  check(remaining == 0, "POSITIVE CONTROL: the fade ran to its end");
  check(count == 0, "transfer: the fade between two kernels, the same bits");
}

void test_no_allocation() {
  const Kernel kernel = kernel_of(response(4097, 31));
  const std::vector<float> change = response(2000, 32);
  feq_convolver_kernel_add_change(kernel.get(), change.data(), 2000);
  const Running state(feq_convolver_create(kernel.get()));
  std::vector<float> buffer = programme(4800);
  g_allocations = 0;
  g_counting = true;
  feq_convolve(state.get(), buffer.data(), 4800);
  g_counting = false;
  check(g_allocations == 0, "no allocation while it runs");
  g_counting = true;
  ::operator delete(::operator new(sizeof(double)));
  g_counting = false;
  check(g_allocations == 1, "POSITIVE CONTROL: the count sees one block");
}

}  // namespace

int main() {
  test_output();
  test_gaps();
  test_change();
  test_transfer();
  test_no_allocation();
  return feq_test::finish();
}
