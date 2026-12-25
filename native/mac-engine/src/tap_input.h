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

#include "speaker_layout.h"

namespace fluideq_mac {

/** Where the tap is in one cycle's input. */
struct TapInput {
  /** Its first channel, counted across every stream of the input. */
  uint32_t first = 0;
  /** How many channels are its own; 0 when the cycle carried no input. */
  uint32_t channels = 0;
  /** What it delivered this cycle, in frames. */
  uint32_t frames = 0;
  /**
   * It is the whole of the last stream, as wide as it said. A tap of an
   * output's own stream has that stream's format, which changes with it: a
   * cycle caught between 5.1 and stereo would have four of an interface's
   * inputs counted as speakers, so speakers are only read when this is true.
   */
  bool whole = false;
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
  if (input == nullptr || input->mNumberBuffers == 0) {
    return tap;
  }
  uint32_t total = 0;
  for (UInt32 index = 0; index < input->mNumberBuffers; ++index) {
    total += channels_in(input->mBuffers[index]);
  }
  tap.channels = std::min(tap_channels, total);
  tap.first = total - tap.channels;
  tap.whole =
      channels_in(input->mBuffers[input->mNumberBuffers - 1]) == tap_channels;
  uint32_t base = 0;
  for (UInt32 index = 0; index < input->mNumberBuffers; ++index) {
    const AudioBuffer& buffer = input->mBuffers[index];
    if (tap.first < base + channels_in(buffer)) {
      tap.frames = frames_in(buffer);
      break;
    }
    base += channels_in(buffer);
  }
  return tap;
}

/**
 * One of the tap's channels, by its number in the tap, into `frames` samples
 * `stride` apart, with silence where it delivered none. Safe on the I/O
 * thread.
 */
inline void read_tap_channel(const AudioBufferList* input, const TapInput& tap,
                             uint32_t channel, uint32_t frames, float* out,
                             uint32_t stride) noexcept {
  uint32_t done = 0;
  if (input != nullptr && channel < tap.channels) {
    const uint32_t wanted = tap.first + channel;
    uint32_t base = 0;
    for (UInt32 index = 0; index < input->mNumberBuffers; ++index) {
      const AudioBuffer& buffer = input->mBuffers[index];
      const uint32_t channels = channels_in(buffer);
      if (wanted < base + channels) {
        const auto* samples = static_cast<const float*>(buffer.mData);
        if (samples != nullptr) {
          for (; done < std::min(frames, frames_in(buffer)); ++done) {
            out[done * stride] = samples[done * channels + (wanted - base)];
          }
        }
        break;
      }
      base += channels;
    }
  }
  for (; done < frames; ++done) {
    out[done * stride] = 0.0f;
  }
}

/**
 * Every channel of a tap of the output's own stream in its row
 * (`speaker_layout.h`), and each speaker the engine has no channel for added
 * to its nearest. A cycle that does not carry that stream whole is silence.
 * Safe on the I/O thread.
 */
inline void read_speakers(const AudioBufferList* input, const TapInput& tap,
                          const SpeakerLayout& layout, uint32_t frames,
                          float* const* rows) noexcept {
  const TapInput none;
  for (uint32_t row = 0; row < layout.width; ++row) {
    read_tap_channel(input, tap.whole ? tap : none, layout.stream_channel[row],
                     frames, rows[row], 1);
  }
  for (uint32_t row = layout.channels + layout.passing; row < layout.width;
       ++row) {
    for (const uint8_t to : layout.folds[row].to) {
      for (uint32_t frame = 0; frame < frames; ++frame) {
        rows[to][frame] += layout.folds[row].gain * rows[row][frame];
      }
    }
  }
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
  read_tap_channel(input, tap, 0, frames, left, stride);
  read_tap_channel(input, tap, tap.channels == 1 ? 0 : 1, frames, right,
                   stride);
}

}  // namespace fluideq_mac

#endif  // FLUIDEQ_MAC_ENGINE_TAP_INPUT_H
