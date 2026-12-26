/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "channel_meter.h"

#include <algorithm>
#include <cmath>
#include <cstring>

namespace fluideq_engine {

void ChannelMeter::add(const float* samples, uint32_t channels,
                       uint32_t frames) noexcept {
  const uint32_t asked = stretch_.load(std::memory_order_acquire);
  if (asked != in_) {
    in_ = asked;
    frames_ = 0;
    peak_.fill(0.0f);
    power_.fill(0.0);
  }
  const uint32_t metered = std::min(channels, kMeteredChannels);
  if (samples != nullptr) {
    // A frame at a time, as the block lies in memory, into sums of their own:
    // a channel at a time would walk the block once for each.
    std::array<float, kMeteredChannels> peak = peak_;
    std::array<float, kMeteredChannels> power{};
    for (uint32_t frame = 0; frame < frames; ++frame) {
      const float* at = samples + static_cast<size_t>(frame) * channels;
      for (uint32_t channel = 0; channel < metered; ++channel) {
        const float size = std::fabs(at[channel]);
        peak[channel] = size > peak[channel] ? size : peak[channel];
        power[channel] += size * size;
      }
    }
    peak_ = peak;
    for (uint32_t channel = 0; channel < metered; ++channel) {
      power_[channel] += static_cast<double>(power[channel]);
    }
  }
  frames_ += frames;

  sequence_.fetch_add(1, std::memory_order_acq_rel);
  told_stretch_.store(in_, std::memory_order_relaxed);
  told_frames_.store(frames_, std::memory_order_relaxed);
  for (uint32_t channel = 0; channel < kMeteredChannels; ++channel) {
    told_peak_[channel].store(peak_[channel], std::memory_order_relaxed);
    told_power_[channel].store(power_[channel], std::memory_order_relaxed);
  }
  sequence_.fetch_add(1, std::memory_order_release);
}

bool ChannelMeter::read(ChannelMeterReading* out) noexcept {
  const uint32_t asked = stretch_.load(std::memory_order_relaxed);
  uint32_t stretch = 0;
  uint32_t before = 0;
  std::array<double, kMeteredChannels> power{};
  do {
    before = sequence_.load(std::memory_order_acquire);
    stretch = told_stretch_.load(std::memory_order_relaxed);
    out->frames = told_frames_.load(std::memory_order_relaxed);
    for (uint32_t channel = 0; channel < kMeteredChannels; ++channel) {
      out->peak[channel] = told_peak_[channel].load(std::memory_order_relaxed);
      power[channel] = told_power_[channel].load(std::memory_order_relaxed);
    }
    std::atomic_thread_fence(std::memory_order_acquire);
    // The writer is inside for some twenty stores: gone by the next look.
  } while ((before & 1u) != 0 ||
           before != sequence_.load(std::memory_order_relaxed));
  if (stretch != asked || out->frames == 0) {
    return false;
  }
  for (uint32_t channel = 0; channel < kMeteredChannels; ++channel) {
    const auto rms =
        static_cast<float>(std::sqrt(power[channel] / out->frames));
    // A sample that is no number is no level.
    const bool is_level =
        std::isfinite(rms) && std::isfinite(out->peak[channel]);
    out->rms[channel] = is_level ? rms : 0.0f;
    out->peak[channel] = is_level ? out->peak[channel] : 0.0f;
  }
  stretch_.fetch_add(1, std::memory_order_release);
  return true;
}

std::vector<unsigned char> channel_packet(uint32_t channels, uint32_t mask,
                                          const ChannelMeterReading& reading) {
  const uint32_t words[] = {0x4c514546, channels, mask};
  std::vector<unsigned char> packet(sizeof(words) + sizeof(reading.peak) +
                                    sizeof(reading.rms));
  std::memcpy(packet.data(), words, sizeof(words));
  std::memcpy(packet.data() + sizeof(words), reading.peak.data(),
              sizeof(reading.peak));
  std::memcpy(packet.data() + sizeof(words) + sizeof(reading.peak),
              reading.rms.data(), sizeof(reading.rms));
  return packet;
}

}  // namespace fluideq_engine
