/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The tap's own channels, out of everything one I/O cycle delivers.
 *
 * A process tap is read through an aggregate device made of the real output
 * and the tap, and that device's input is every input either of them has: the
 * output's own first, the tap's after them. Speakers and AirPods have no
 * inputs, so there the tap is all that arrives. An audio interface is one
 * device with its inputs and outputs together, and its microphones and line
 * inputs arrive ahead of the music — fourteen channels of them on a Universal
 * Audio Apollo Twin. Read from the front, those were equalised and played in
 * place of the music, whose originals the tap silences: no sound at all, or a
 * live microphone in the speakers (issue 111).
 *
 * So the tap is counted from the end, by the number of channels it says it
 * has (`kAudioTapPropertyFormat`), and from the buffers of the cycle itself:
 * an interface may change how many inputs it has while it runs.
 */
#ifndef FLUIDEQ_MAC_ENGINE_TAP_INPUT_H
#define FLUIDEQ_MAC_ENGINE_TAP_INPUT_H

#include <CoreAudio/CoreAudio.h>

#include <algorithm>
#include <cstdint>

namespace fluideq_mac {

/** Where the tap is in one cycle's input. */
struct TapInput {
  /** Its first channel, counted across every stream of the input. */
  uint32_t first = 0;
  /** How many channels are its own; 0 when the cycle carried no input. */
  uint32_t channels = 0;
  /** What it delivered this cycle, in frames. */
  uint32_t frames = 0;
};

inline uint32_t channels_in(const AudioBuffer& buffer) noexcept {
  return buffer.mNumberChannels == 0 ? 1 : buffer.mNumberChannels;
}

/** The HAL's I/O buffers are 32-bit float, interleaved within a stream. */
inline uint32_t frames_in(const AudioBuffer& buffer) noexcept {
  return buffer.mDataByteSize /
         static_cast<uint32_t>(channels_in(buffer) * sizeof(float));
}

inline TapInput find_tap(const AudioBufferList* input,
                         uint32_t tap_channels) noexcept {
  TapInput tap;
  if (input == nullptr) {
    return tap;
  }
  uint32_t total = 0;
  for (UInt32 index = 0; index < input->mNumberBuffers; ++index) {
    total += channels_in(input->mBuffers[index]);
  }
  tap.channels = std::min(tap_channels, total);
  tap.first = total - tap.channels;
  uint32_t base = 0;
  for (UInt32 index = 0; index < input->mNumberBuffers; ++index) {
    const AudioBuffer& buffer = input->mBuffers[index];
    base += channels_in(buffer);
    if (tap.first < base) {
      tap.frames = frames_in(buffer);
      break;
    }
  }
  return tap;
}

/**
 * The tap's left and right, `stride` samples apart: 1 for a buffer a side, 2
 * for one interleaved buffer. Every one of the `frames` is written, with
 * silence where the tap delivered nothing, and a mono tap feeds both sides
 * rather than leaving the right one silent. Safe on the I/O thread.
 */
inline void read_tap(const AudioBufferList* input, const TapInput& tap,
                     uint32_t frames, float* left, float* right,
                     uint32_t stride) noexcept {
  float* const sides[2] = {left, right};
  for (float* const side : sides) {
    for (uint32_t frame = 0; frame < frames; ++frame) {
      side[frame * stride] = 0.0f;
    }
  }
  if (input == nullptr || tap.channels == 0) {
    return;
  }
  const uint32_t wanted = std::min(tap.channels, 2u);
  uint32_t base = 0;
  for (UInt32 index = 0; index < input->mNumberBuffers; ++index) {
    const AudioBuffer& buffer = input->mBuffers[index];
    const uint32_t channels = channels_in(buffer);
    const auto* samples = static_cast<const float*>(buffer.mData);
    const uint32_t available = std::min(frames, frames_in(buffer));
    for (uint32_t side = 0; samples != nullptr && side < wanted; ++side) {
      const uint32_t channel = tap.first + side;
      if (channel < base || channel >= base + channels) {
        continue;
      }
      for (uint32_t frame = 0; frame < available; ++frame) {
        sides[side][frame * stride] =
            samples[frame * channels + (channel - base)];
      }
    }
    base += channels;
  }
  if (tap.channels == 1) {
    for (uint32_t frame = 0; frame < frames; ++frame) {
      right[frame * stride] = left[frame * stride];
    }
  }
}

}  // namespace fluideq_mac

#endif  // FLUIDEQ_MAC_ENGINE_TAP_INPUT_H
