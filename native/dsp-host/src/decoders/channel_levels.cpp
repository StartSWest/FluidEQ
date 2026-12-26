/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "channel_levels.h"

namespace {

constexpr uint32_t kStretchesPerSecond = 100;

/**
 * The three seconds the decoder can be ahead, and one more: the playhead's own
 * stretch must not have been written over by the newest.
 */
constexpr uint32_t kSecondsKept = 4;

/** The most of the song one reading covers. */
constexpr double kLongestReadingSeconds = 0.1;

/** A float file may hold anything: a sample that is no number is no level. */
float level_of(float value) { return std::isfinite(value) ? value : 0.0f; }

}  // namespace

ChannelLevels::ChannelLevels(
    uint32_t channels,
    const std::array<uint32_t, kMostMeteredChannels>& speakers,
    uint32_t sample_rate)
    : channels_(std::min(channels, kMostMeteredChannels)),
      speakers_(speakers),
      sample_rate_(static_cast<double>(sample_rate)),
      stretch_(std::max(1u, sample_rate / kStretchesPerSecond)),
      stretches_(static_cast<size_t>(kSecondsKept) * kStretchesPerSecond) {}

void ChannelLevels::keep() {
  frame_ += filled_;
  Stretch stretch;
  stretch.end = frame_;
  for (uint32_t channel = 0; channel < channels_; ++channel) {
    stretch.peak[channel] = level_of(peak_[channel]);
    stretch.power[channel] =
        level_of(static_cast<float>(power_[channel] / filled_));
  }
  peak_.fill(0.0f);
  power_.fill(0.0);
  filled_ = 0;
  const std::lock_guard<std::mutex> held(mutex_);
  stretches_[kept_ % stretches_.size()] = stretch;
  ++kept_;
}

void ChannelLevels::moved(uint64_t frame) {
  frame_ = frame;
  filled_ = 0;
  peak_.fill(0.0f);
  power_.fill(0.0);
  const std::lock_guard<std::mutex> held(mutex_);
  kept_ = 0;
  told_ = frame;
}

bool ChannelLevels::read(double seconds, ChannelReading* out) {
  if (!(seconds > 0.0)) {
    return false;
  }
  const auto now = static_cast<uint64_t>(seconds * sample_rate_);
  const auto longest =
      static_cast<uint64_t>(kLongestReadingSeconds * sample_rate_);
  const std::lock_guard<std::mutex> held(mutex_);
  const uint64_t from = std::max(told_, now > longest ? now - longest : 0);

  std::array<double, kMostMeteredChannels> power{};
  std::array<float, kMostMeteredChannels> peak{};
  uint32_t read = 0;
  const uint64_t count = std::min<uint64_t>(kept_, stretches_.size());
  for (uint64_t at = kept_ - count; at < kept_; ++at) {
    const Stretch& stretch = stretches_[at % stretches_.size()];
    if (stretch.end > now) {
      break;
    }
    if (stretch.end <= from) {
      continue;
    }
    for (uint32_t channel = 0; channel < channels_; ++channel) {
      peak[channel] = std::max(peak[channel], stretch.peak[channel]);
      power[channel] += stretch.power[channel];
    }
    told_ = stretch.end;
    ++read;
  }
  if (read == 0) {
    return false;
  }
  out->channels = channels_;
  out->speakers = speakers_;
  out->peak = peak;
  for (uint32_t channel = 0; channel < channels_; ++channel) {
    out->rms[channel] = static_cast<float>(std::sqrt(power[channel] / read));
  }
  return true;
}
