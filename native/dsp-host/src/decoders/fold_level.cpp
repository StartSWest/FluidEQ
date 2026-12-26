/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "fold_level.h"

#include <algorithm>
#include <cmath>

#include "fluideq/oversample.h"

namespace {

/** How long the gain takes to come down, all of it before the peak. */
constexpr double kAheadSeconds = 1.0;

/** The peak reported at a frame is of up to this many frames before it. */
constexpr uint64_t kDetectorLag = FEQ_TRUE_PEAK_TAPS;

constexpr uint32_t kChunkFrames = FEQ_PLAYER_DECODE_CHUNK;

}  // namespace

double fold_trim_db(double true_peak_dbtp, double most) {
  return std::max(-20.0 * std::log10(most), std::min(0.0, -true_peak_dbtp));
}

FoldLevel::FoldLevel(const FeqDecoderInfo& info, double most, double trim_db)
    : channels_(info.channels),
      ahead_(static_cast<uint32_t>(
          std::max(1.0, info.sample_rate * kAheadSeconds))),
      capacity_(static_cast<size_t>(ahead_) + kDetectorLag +
                2 * static_cast<size_t>(kChunkFrames)),
      lowest_(1.0 / most),
      gain_(std::clamp(std::pow(10.0, trim_db / 20.0), lowest_, 1.0)),
      detectors_(channels_),
      chunk_(static_cast<size_t>(channels_) * kChunkFrames),
      chunk_planes_(channels_),
      samples_(channels_ * capacity_),
      gains_(capacity_) {
  const uint32_t factor =
      feq_oversample_factor_for_sample_rate(info.sample_rate);
  for (uint32_t channel = 0; channel < channels_; ++channel) {
    chunk_planes_[channel] =
        chunk_.data() + static_cast<size_t>(channel) * kChunkFrames;
    feq_true_peak_init(&detectors_[channel], factor);
  }
}

void FoldLevel::moved() {
  decoded_ = 0;
  played_ = 0;
  summed_ = false;
  ended_ = false;
  for (FeqTruePeak& detector : detectors_) {
    feq_true_peak_init(&detector, detector.factor);
  }
}

/** Never up. A sample that is not a number asks for nothing. */
void FoldLevel::hold(double peak) {
  if (peak * gain_ > 1.0) {
    gain_ = std::max(lowest_, 1.0 / peak);
  }
}

double FoldLevel::gain_at(uint64_t frame) const {
  // Past the end of the file nothing asks for less than the last frame did.
  return frame < decoded_ ? gains_[frame % capacity_] : gain_;
}

void FoldLevel::read_ahead(const FeqDecoderOps& ops, void* handle,
                           uint64_t until) {
  while (!ended_ && decoded_ < until) {
    const uint32_t got =
        ops.read(ops.user, handle, chunk_planes_.data(), kChunkFrames);
    for (uint32_t frame = 0; frame < got; ++frame) {
      const size_t at = decoded_ % capacity_;
      for (uint32_t channel = 0; channel < channels_; ++channel) {
        const float sample = chunk_planes_[channel][frame];
        samples_[channel * capacity_ + at] = sample;
        hold(feq_true_peak_sample(&detectors_[channel],
                                  std::isfinite(sample) ? sample : 0.0));
      }
      gains_[at] = gain_;
      ++decoded_;
    }
    if (got < kChunkFrames) {
      ended_ = true;
      // The last peaks are still inside the detectors.
      for (uint64_t frame = 0; frame < kDetectorLag; ++frame) {
        for (FeqTruePeak& detector : detectors_) {
          hold(feq_true_peak_sample(&detector, 0.0));
        }
      }
    }
  }
}

uint32_t FoldLevel::read(const FeqDecoderOps& ops, void* handle,
                         float* const* out, uint32_t frames) {
  uint32_t written = 0;
  while (written < frames) {
    const uint32_t wanted = std::min(frames - written, kChunkFrames);
    read_ahead(ops, handle, played_ + wanted + kDetectorLag + ahead_);
    const auto span = static_cast<uint32_t>(
        std::min<uint64_t>(wanted, decoded_ - played_));
    if (span == 0) {
      break;
    }
    if (!summed_) {
      sum_ = 0.0;
      for (uint64_t frame = 0; frame < ahead_; ++frame) {
        sum_ += gain_at(played_ + kDetectorLag + frame);
      }
      summed_ = true;
    }
    for (uint32_t frame = 0; frame < span; ++frame) {
      // The mean of what the second ahead asks, which never asks for more
      // than it does now: at or under this frame's own gain, and moving to
      // the next peak's in a straight line that ends where the peak begins.
      const uint64_t first = played_ + kDetectorLag;
      const double gain = std::min(sum_ / ahead_, gain_at(first));
      const size_t at = played_ % capacity_;
      for (uint32_t channel = 0; channel < channels_; ++channel) {
        out[channel][written + frame] = static_cast<float>(
            samples_[channel * capacity_ + at] * gain);
      }
      sum_ += gain_at(first + ahead_) - gain_at(first);
      ++played_;
    }
    written += span;
  }
  return written;
}
