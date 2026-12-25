/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Which channels of a cycle are the music, on every shape of output.
 *
 * The cycles are laid out here (`cycle_buffers.h`): no device is opened.
 */

#include "tap_input.h"

#include <cstddef>
#include <cstdio>
#include <vector>

#include "cycle_buffers.h"

using fluideq_mac::find_tap;
using fluideq_mac::read_tap;
using fluideq_mac::TapInput;
using fluideq_mac_test::Cycle;
using fluideq_mac_test::kFrames;
using fluideq_mac_test::kStale;
using fluideq_mac_test::sample;
using fluideq_mac_test::Stream;

namespace {

/** Both sides hold these channels of the input, to the last frame. */
bool hears(const std::vector<Stream>& streams, uint32_t tap_channels,
           uint32_t left_channel, uint32_t right_channel) {
  Cycle input(streams);
  const TapInput tap = find_tap(input.get(), tap_channels);
  std::vector<float> left(kFrames, kStale);
  std::vector<float> right(kFrames, kStale);
  read_tap(input.get(), tap, kFrames, left.data(), right.data(), 1);
  // Share Audio reads the same cycle into one interleaved buffer.
  std::vector<float> both(kFrames * 2, kStale);
  read_tap(input.get(), tap, kFrames, both.data(), both.data() + 1, 2);
  for (uint32_t frame = 0; frame < kFrames; ++frame) {
    const float wanted_left = sample(left_channel, frame);
    const float wanted_right = sample(right_channel, frame);
    if (left[frame] != wanted_left || right[frame] != wanted_right ||
        both[frame * 2] != wanted_left ||
        both[frame * 2 + 1] != wanted_right) {
      std::printf("  frame %u: %g and %g, wanted %g and %g\n", frame,
                  static_cast<double>(left[frame]),
                  static_cast<double>(right[frame]),
                  static_cast<double>(wanted_left),
                  static_cast<double>(wanted_right));
      return false;
    }
  }
  return tap.frames == kFrames;
}

bool silent(const std::vector<float>& samples, size_t from = 0) {
  for (size_t index = from; index < samples.size(); ++index) {
    if (samples[index] != 0.0f) {
      return false;
    }
  }
  return true;
}

}  // namespace

int main() {
  std::printf("the tap in a cycle's input\n\n");

  std::printf("speakers and AirPods have no inputs: the tap is all there is\n");
  CHECK(hears({{2}}, 2, 0, 1));

  std::printf("an interface's own inputs come first and are never read\n");
  // Issue 111's Apollo Twin, and the two-input interface that failed the same
  // way in another Mac equaliser.
  CHECK(hears({{14}, {2}}, 2, 14, 15));
  CHECK(hears({{2}, {2}}, 2, 2, 3));
  // Some drivers give every input a stream of its own, or several.
  CHECK(hears({{1}, {1}, {1}, {1}, {2}}, 2, 4, 5));
  CHECK(hears({{8}, {4}, {2}, {2}}, 2, 14, 15));
  // A headset: one microphone ahead of the music.
  CHECK(hears({{1}, {2}}, 2, 1, 2));

  std::printf("an input nobody uses arrives without data, and still counts\n");
  CHECK(hears({{14, false}, {2}}, 2, 14, 15));

  std::printf("a tap in two streams is still a left and a right\n");
  CHECK(hears({{14}, {1}, {1}}, 2, 14, 15));

  std::printf("a mono tap feeds both sides, never an input beside it\n");
  CHECK(hears({{1}}, 1, 0, 0));
  CHECK(hears({{14}, {1}}, 1, 14, 14));

  std::printf("a tap of a wide output gives its front two\n");
  CHECK(hears({{14}, {16}}, 16, 14, 15));

  std::printf("an input narrower than the tap said is read as it is\n");
  CHECK(hears({{1}}, 2, 0, 0));

  std::printf("a cycle without the tap's sound is silence, not the last one\n");
  {
    std::vector<float> left(kFrames, kStale);
    std::vector<float> right(kFrames, kStale);
    const TapInput none = find_tap(nullptr, 2);
    CHECK(none.channels == 0 && none.frames == 0);
    read_tap(nullptr, none, kFrames, left.data(), right.data(), 1);
    CHECK(silent(left) && silent(right));
  }
  {
    std::vector<float> left(kFrames, kStale);
    std::vector<float> right(kFrames, kStale);
    Cycle empty(std::vector<Stream>{});
    const TapInput none = find_tap(empty.get(), 2);
    CHECK(none.channels == 0 && none.frames == 0);
    read_tap(empty.get(), none, kFrames, left.data(), right.data(), 1);
    CHECK(silent(left) && silent(right));
  }
  {
    // The tap's own stream without data, with a live microphone beside it.
    std::vector<float> left(kFrames, kStale);
    std::vector<float> right(kFrames, kStale);
    Cycle input({{14}, {2, false}});
    read_tap(input.get(), find_tap(input.get(), 2), kFrames, left.data(),
             right.data(), 1);
    CHECK(silent(left) && silent(right));
  }
  {
    // Fewer frames than the cycle asks for: the rest is silence.
    std::vector<float> left(kFrames, kStale);
    std::vector<float> right(kFrames, kStale);
    Cycle input({{14}, {2, true, 3}});
    const TapInput tap = find_tap(input.get(), 2);
    CHECK(tap.frames == 3);
    read_tap(input.get(), tap, kFrames, left.data(), right.data(), 1);
    CHECK(left[2] == sample(14, 2) && right[2] == sample(15, 2));
    CHECK(silent(left, 3) && silent(right, 3));
  }

  return fluideq_mac_test::report();
}
