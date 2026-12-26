/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * How loud each channel of an output is, for an output with more than two.
 *
 * Nobody else can say: the window hears the output through a capture of two
 * channels, which Windows has folded. The effect is handed every one of them
 * apart, with the mask that says which speaker each is for.
 *
 * One writer, the endpoint's audio thread, and one reader, the display
 * connection's (`analysis_link.cpp`). Nothing here waits, on either side: the
 * writer keeps what it has heard since it was last read under a sequence
 * number, and the reader asks for a new stretch by moving a count.
 */
#ifndef FLUIDEQ_ENGINE_CHANNEL_METER_H
#define FLUIDEQ_ENGINE_CHANNEL_METER_H

#include <array>
#include <atomic>
#include <cstdint>
#include <vector>

namespace fluideq_engine {

constexpr uint32_t kMeteredChannels = 8;

struct ChannelMeterReading {
  uint32_t frames = 0;
  /** 1 is full scale. */
  std::array<float, kMeteredChannels> peak{};
  std::array<float, kMeteredChannels> rms{};
};

class ChannelMeter {
 public:
  /** Reader: whether anybody is showing them. Off, a block costs one load. */
  void set_wanted(bool wanted) noexcept {
    wanted_.store(wanted, std::memory_order_relaxed);
  }
  /** Writer. */
  bool wanted() const noexcept {
    return wanted_.load(std::memory_order_relaxed);
  }

  /**
   * Writer: a block of `channels` interleaved samples a frame. A null block is
   * one Windows marked as silence, whose bytes are not to be read.
   */
  void add(const float* samples, uint32_t channels, uint32_t frames) noexcept;

  /**
   * Reader: each channel over everything heard since the last reading. False
   * where nothing was, which is an output nothing plays through.
   */
  bool read(ChannelMeterReading* out) noexcept;

 private:
  std::atomic<bool> wanted_{false};
  /** Moved by the reader: what was heard before it has been read. */
  std::atomic<uint32_t> stretch_{1};

  /* The writer's own, of the stretch it is in. */
  uint32_t in_ = 0;
  uint32_t frames_ = 0;
  std::array<float, kMeteredChannels> peak_{};
  std::array<double, kMeteredChannels> power_{};

  /* The same, as told. Odd while it is being written. */
  std::atomic<uint32_t> sequence_{0};
  std::atomic<uint32_t> told_stretch_{0};
  std::atomic<uint32_t> told_frames_{0};
  std::array<std::atomic<float>, kMeteredChannels> told_peak_{};
  std::array<std::atomic<double>, kMeteredChannels> told_power_{};
};

/**
 * A reading as the display connection carries it: "FEQL", how many channels
 * there are, the stream's own mask (0 where Windows gave none), then eight
 * peaks and eight RMS. Read by `decodeEngineChannels`; both sides' tests hold
 * the same bytes.
 */
std::vector<unsigned char> channel_packet(uint32_t channels, uint32_t mask,
                                          const ChannelMeterReading& reading);

}  // namespace fluideq_engine

#endif  // FLUIDEQ_ENGINE_CHANNEL_METER_H
