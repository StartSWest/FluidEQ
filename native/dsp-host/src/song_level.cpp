/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "song_level.h"

#include "decoders/fold_level.h"
#include "fluideq/loudness.h"
#include "whole_song.h"

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <memory>

namespace feq_host {

namespace {

/**
 * `programmeEdges.ts`, step for step: the first and the last run of three
 * 20 ms windows at -60 dBFS RMS or over. What the figures are for is there.
 */
class ProgrammeEdges {
 public:
  explicit ProgrammeEdges(uint32_t sample_rate, uint32_t channels)
      : rate_(sample_rate),
        channels_(channels),
        window_frames_(std::max<uint64_t>(
            1, static_cast<uint64_t>(std::lround(sample_rate * 0.02)))) {}

  void feed(const float* const* heard, uint32_t frames) {
    for (uint32_t frame = 0; frame < frames; ++frame) {
      for (uint32_t channel = 0; channel < channels_; ++channel) {
        const double sample = heard[channel][frame];
        energy_ += sample * sample;
      }
      ++total_frames_;
      if (++frames_in_window_ == window_frames_) {
        close_window();
      }
    }
  }

  void finish(SongLevel& level) {
    if (frames_in_window_ > 0) {
      close_window();
    }
    // Nothing over the threshold: the whole file is the programme.
    level.lead_in_ms = is_audible_ ? to_ms(first_audible_) : 0.0;
    level.end_ms = to_ms(is_audible_ ? last_audible_ : total_frames_);
  }

 private:
  static constexpr uint64_t kRunWindows = 3;

  double to_ms(uint64_t frames) const {
    return std::floor(static_cast<double>(frames) * 1000.0 / rate_ + 0.5);
  }

  void close_window() {
    const double rms = std::sqrt(
        energy_ / static_cast<double>(frames_in_window_ * channels_));
    const uint64_t end = total_frames_;
    const uint64_t start = end - frames_in_window_;
    energy_ = 0.0;
    frames_in_window_ = 0;
    if (!(rms >= 0.001)) {
      run_ = 0;
      return;
    }
    if (++run_ < kRunWindows) {
      return;
    }
    if (!is_audible_) {
      is_audible_ = true;
      first_audible_ = start - (kRunWindows - 1) * window_frames_;
    }
    last_audible_ = end;
  }

  uint32_t rate_;
  uint32_t channels_;
  uint64_t window_frames_;
  double energy_ = 0.0;
  uint64_t frames_in_window_ = 0;
  uint64_t total_frames_ = 0;
  uint64_t run_ = 0;
  bool is_audible_ = false;
  uint64_t first_audible_ = 0;
  uint64_t last_audible_ = 0;
};

struct AnalyzerDelete {
  void operator()(FeqLoudnessAnalyzer* analyzer) const {
    feq_loudness_destroy(analyzer);
  }
};

}  // namespace

std::optional<SongLevel> read_song_level(const char* path) {
  WholeSong song(path);
  if (!song.is_open()) {
    return std::nullopt;
  }
  // A mono file is measured once, not as the pair it is played as: that is
  // the window's reading of it too.
  const uint32_t channels = song.layout().channels == 1 ? 1u : 2u;
  const std::unique_ptr<FeqLoudnessAnalyzer, AnalyzerDelete> analyzer(
      feq_loudness_create(song.sample_rate(), channels));
  if (analyzer == nullptr) {
    return std::nullopt;
  }
  ProgrammeEdges edges(song.sample_rate(), channels);
  bool is_empty = true;
  while (const uint32_t frames = song.next()) {
    feq_loudness_feed(analyzer.get(), song.heard(), frames);
    edges.feed(song.heard(), frames);
    is_empty = false;
  }
  if (is_empty) {
    return std::nullopt;
  }
  const FeqLoudnessResult result = feq_loudness_finish(analyzer.get());
  SongLevel level{};
  level.fold_trim_db =
      song.folds() ? fold_trim_db(result.true_peak_dbtp, song.most()) : 0.0;
  const auto played = [&level](double measured) {
    return std::max(FEQ_LOUDNESS_SILENCE_DB, measured + level.fold_trim_db);
  };
  level.integrated_lufs = played(result.integrated_lufs);
  level.true_peak_dbtp = played(result.true_peak_dbtp);
  level.max_short_term_lufs = played(result.max_short_term_lufs);
  edges.finish(level);
  return level;
}

std::string song_level_json(const SongLevel& level) {
  char text[512];
  const int size = std::snprintf(
      text, sizeof(text),
      "{\"integratedLufs\":%.17g,\"truePeakDbtp\":%.17g,"
      "\"maxShortTermLufs\":%.17g,\"foldTrimDb\":%.17g,"
      "\"leadInMs\":%.0f,\"endMs\":%.0f}\n",
      level.integrated_lufs, level.true_peak_dbtp, level.max_short_term_lufs,
      level.fold_trim_db, level.lead_in_ms, level.end_ms);
  return std::string(text, static_cast<size_t>(size));
}

int run_song_level(uint32_t parent_pid) {
  const std::string path = begin_whole_song(parent_pid);
  const std::optional<SongLevel> level = read_song_level(path.c_str());
  if (!level) {
    return 1;
  }
  const std::string json = song_level_json(*level);
  return answer_whole_song(json.data(), json.size());
}

}  // namespace feq_host
