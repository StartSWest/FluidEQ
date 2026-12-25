/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * One I/O cycle's buffers, laid out as Core Audio hands them over.
 *
 * No device is opened. Every channel holds a value of its own, so one read
 * from the wrong place, or played into it, is named by what comes out rather
 * than merely wrong.
 */
#ifndef FLUIDEQ_MAC_ENGINE_TESTS_CYCLE_BUFFERS_H
#define FLUIDEQ_MAC_ENGINE_TESTS_CYCLE_BUFFERS_H

#include <CoreAudio/CoreAudio.h>

#include <cstddef>
#include <cstdint>
#include <cstdio>
#include <vector>

namespace fluideq_mac_test {

inline int g_failures = 0;

inline void check_impl(bool ok, const char* expr, const char* file, int line) {
  if (!ok) {
    std::printf("  FAIL %s:%d: %s\n", file, line, expr);
    ++g_failures;
  }
}

/** What every binary that includes this prints and exits with. */
inline int report() {
  std::printf("\n%s\n", g_failures == 0 ? "PASS" : "FAILED");
  return g_failures == 0 ? 0 : 1;
}

constexpr uint32_t kFrames = 8;
/** Left in the scratch by the cycle before; none of it may be heard. */
constexpr float kStale = 99.0f;

/** Exact in a float, and no two channels or frames share one. */
inline float sample(uint32_t channel, uint32_t frame) {
  return static_cast<float>((channel + 1) * 100 + frame);
}

struct Stream {
  uint32_t channels;
  bool used = true;
  uint32_t frames = kFrames;
};

/** The streams in order, their channels numbered across. */
class Cycle {
 public:
  explicit Cycle(const std::vector<Stream>& streams)
      : samples_(streams.size()),
        storage_((sizeof(AudioBufferList) +
                  streams.size() * sizeof(AudioBuffer)) /
                     sizeof(std::max_align_t) +
                 1) {
    AudioBufferList* const list = get();
    list->mNumberBuffers = static_cast<UInt32>(streams.size());
    AudioBuffer* const buffers = list->mBuffers;
    uint32_t base = 0;
    for (size_t index = 0; index < streams.size(); ++index) {
      const Stream& stream = streams[index];
      std::vector<float>& data = samples_[index];
      data.resize(static_cast<size_t>(stream.channels) * stream.frames);
      for (uint32_t frame = 0; frame < stream.frames; ++frame) {
        for (uint32_t channel = 0; channel < stream.channels; ++channel) {
          data[frame * stream.channels + channel] =
              sample(base + channel, frame);
        }
      }
      buffers[index].mNumberChannels = stream.channels;
      buffers[index].mDataByteSize =
          static_cast<UInt32>(data.size() * sizeof(float));
      buffers[index].mData = stream.used ? data.data() : nullptr;
      base += stream.channels;
    }
  }

  AudioBufferList* get() {
    return reinterpret_cast<AudioBufferList*>(storage_.data());
  }

  /** What one channel holds, counted across every stream. */
  float at(uint32_t channel, uint32_t frame) const {
    for (const std::vector<float>& stream : samples_) {
      const auto channels = static_cast<uint32_t>(stream.size() / kFrames);
      if (channel < channels) {
        return stream[frame * channels + channel];
      }
      channel -= channels;
    }
    return kStale;
  }

 private:
  std::vector<std::vector<float>> samples_;
  std::vector<std::max_align_t> storage_;
};

}  // namespace fluideq_mac_test

#define CHECK(...)                                            \
  ::fluideq_mac_test::check_impl((__VA_ARGS__), #__VA_ARGS__, \
                                 __FILE__, __LINE__)

#endif  // FLUIDEQ_MAC_ENGINE_TESTS_CYCLE_BUFFERS_H
