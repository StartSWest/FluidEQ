/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The engine's channels, into what one I/O cycle plays.
 *
 * Every sample of the output is written, so no stream plays whatever its
 * buffer held before. A stereo mix goes to the output's first two channels,
 * folded into one where that is all there is. What came from the output's own
 * stream goes back each to its own channel (`speaker_layout.h`), which is what an amplifier
 * plays with the Room off; with it on the engine has put the two ears in the
 * front pair and left the others at nothing. A channel that is nobody's is
 * played as it came, and one folded into its neighbours is silent: they have
 * its sound.
 */
#ifndef FLUIDEQ_MAC_ENGINE_TAP_OUTPUT_H
#define FLUIDEQ_MAC_ENGINE_TAP_OUTPUT_H

#include <CoreAudio/CoreAudio.h>

#include <algorithm>
#include <cstdint>

#include "speaker_layout.h"
#include "tap_input.h"

namespace fluideq_mac {

/**
 * One channel of the engine's into the output's `target`, counted across
 * every stream. An output without that channel plays nothing of it.
 */
inline void play_channel(AudioBufferList* output, const float* samples,
                         uint32_t frames, uint32_t target) noexcept {
  uint32_t base = 0;
  for (UInt32 index = 0; index < output->mNumberBuffers; ++index) {
    AudioBuffer& buffer = output->mBuffers[index];
    const uint32_t channels = channels_in(buffer);
    if (target < base + channels) {
      auto* const out = static_cast<float*>(buffer.mData);
      const uint32_t length = std::min(frames, frames_in(buffer));
      for (uint32_t frame = 0; out != nullptr && frame < length; ++frame) {
        out[frame * channels + (target - base)] = samples[frame];
      }
      return;
    }
    base += channels;
  }
}

/**
 * Safe on the I/O thread. `planar` is the layout's rows, and
 * `first_channel` where in the output the stream they came from begins. A
 * mono output's one channel takes both sides, which are folded in place:
 * `planar` is spent.
 */
inline void play(AudioBufferList* output, float* const* planar,
                 uint32_t frames, const SpeakerLayout& layout,
                 uint32_t first_channel) noexcept {
  uint32_t outputs = 0;
  for (UInt32 index = 0; index < output->mNumberBuffers; ++index) {
    AudioBuffer& buffer = output->mBuffers[index];
    outputs += channels_in(buffer);
    if (buffer.mData != nullptr) {
      std::fill_n(static_cast<float*>(buffer.mData),
                  buffer.mDataByteSize / sizeof(float), 0.0f);
    }
  }
  if (layout.own_stream()) {
    for (uint32_t row = 0; row < layout.channels + layout.passing; ++row) {
      play_channel(output, planar[row], frames,
                   first_channel + layout.stream_channel[row]);
    }
    return;
  }
  if (outputs == 1) {
    for (uint32_t frame = 0; frame < frames; ++frame) {
      planar[0][frame] = 0.5f * (planar[0][frame] + planar[1][frame]);
    }
    play_channel(output, planar[0], frames, 0);
    return;
  }
  play_channel(output, planar[0], frames, 0);
  play_channel(output, planar[1], frames, 1);
}

}  // namespace fluideq_mac

#endif  // FLUIDEQ_MAC_ENGINE_TAP_OUTPUT_H
