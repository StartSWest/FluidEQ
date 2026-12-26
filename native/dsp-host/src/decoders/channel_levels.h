/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * How loud each channel of a file is, for a meter of the song's own speakers.
 *
 * A file with more than two channels is folded inside its decoder
 * (`ChannelMap`), and past it there are only two: this is the one place that
 * still has them apart. They are read there as the file has them, before the
 * fold's own level.
 *
 * THE DECODER IS AHEAD OF WHAT IS HEARD, by up to three seconds: two of the
 * player's read-ahead and one of the fold's (`fold_level.h`). A reading shown
 * as it is taken would run that far before the music. So each one is kept with
 * the frame of the file it is of, and asked for by where the playhead is.
 */
#ifndef FLUIDEQ_CHANNEL_LEVELS_H
#define FLUIDEQ_CHANNEL_LEVELS_H

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <mutex>
#include <vector>

/** 7.1, the widest layout that is folded (`kMaxLayoutChannels`). */
constexpr uint32_t kMostMeteredChannels = 8;

/** Each channel over one stretch of the song, 1 being full scale. */
struct ChannelReading {
  uint32_t channels = 0;
  /** WAVE's bit for each channel's speaker, in the file's order. */
  std::array<uint32_t, kMostMeteredChannels> speakers{};
  std::array<float, kMostMeteredChannels> peak{};
  std::array<float, kMostMeteredChannels> rms{};
};

/**
 * One open file's. Written by whoever decodes it, one thread at a time, and
 * read by any other; the lock is held for one stretch's worth of copying and
 * never by the audio thread.
 */
class ChannelLevels {
 public:
  ChannelLevels(uint32_t channels,
                const std::array<uint32_t, kMostMeteredChannels>& speakers,
                uint32_t sample_rate);

  /**
   * The next `frames` frames of the file, in whatever pieces they come.
   * `sample(frame, channel)` is the file's own sample.
   */
  template <typename Sample>
  void add(uint32_t frames, Sample sample) {
    uint32_t at = 0;
    while (at < frames) {
      const uint32_t span = std::min(frames - at, stretch_ - filled_);
      for (uint32_t channel = 0; channel < channels_; ++channel) {
        float peak = peak_[channel];
        double power = power_[channel];
        for (uint32_t frame = at; frame < at + span; ++frame) {
          const auto size =
              std::fabs(static_cast<float>(sample(frame, channel)));
          peak = size > peak ? size : peak;
          power += static_cast<double>(size) * size;
        }
        peak_[channel] = peak;
        power_[channel] = power;
      }
      at += span;
      filled_ += span;
      if (filled_ == stretch_) {
        keep();
      }
    }
  }

  /** The decoder goes on from `frame`: what was read ahead is of nowhere. */
  void moved(uint64_t frame);

  /**
   * What was heard since the last time, up to `seconds` into the file: each
   * channel's highest peak and its RMS over all of it. False where nothing new
   * was, which is also a playhead that stands still. After a pause in the
   * asking only the last tenth of a second counts.
   */
  bool read(double seconds, ChannelReading* out);

  uint32_t channels() const { return channels_; }
  const std::array<uint32_t, kMostMeteredChannels>& speakers() const {
    return speakers_;
  }

 private:
  struct Stretch {
    /** The file's frame it ends before. */
    uint64_t end = 0;
    std::array<float, kMostMeteredChannels> peak{};
    std::array<float, kMostMeteredChannels> power{};
  };

  void keep();

  const uint32_t channels_;
  const std::array<uint32_t, kMostMeteredChannels> speakers_;
  const double sample_rate_;
  /** Frames in a stretch: a hundredth of a second. */
  const uint32_t stretch_;

  /* The stretch being filled. The decoding thread's alone. */
  uint32_t filled_ = 0;
  uint64_t frame_ = 0;
  std::array<float, kMostMeteredChannels> peak_{};
  std::array<double, kMostMeteredChannels> power_{};

  std::mutex mutex_;
  /** A ring, `kept_` of them written since the decoder last moved. */
  std::vector<Stretch> stretches_;
  uint64_t kept_ = 0;
  /** The frame everything before which has been read. */
  uint64_t told_ = 0;
};

#endif /* FLUIDEQ_CHANNEL_LEVELS_H */
