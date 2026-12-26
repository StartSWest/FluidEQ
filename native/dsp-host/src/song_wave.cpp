/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "song_wave.h"

#include "whole_song.h"

#include <algorithm>
#include <cmath>
#include <cstring>
#include <string>

namespace feq_host {

namespace {

/** A column to begin with: 5 ms, so a clip of a second or two has a shape. */
constexpr uint32_t kFirstColumnFrames = 256;

/** 0 to 1 in a byte. A float file may go over, and is drawn at the top. */
uint8_t to_byte(float value) {
  const float held = std::min(1.0f, std::max(0.0f, value));
  return static_cast<uint8_t>(std::lround(held * 255.0f));
}

/** A sample's size; nothing for one that is not a number, or not a sample. */
float size_of(float sample) {
  const float size = std::fabs(sample);
  return size <= 1e6f ? size : 0.0f;
}

}  // namespace

SongWaveColumns::SongWaveColumns(uint32_t lanes)
    : lanes_(lanes),
      column_frames_(kFirstColumnFrames),
      columns_(static_cast<size_t>(lanes) * kSongWaveMostColumns) {}

void SongWaveColumns::make_room() {
  if (count_ > 0 && filled_ < column_frames_) {
    return;
  }
  if (count_ == kSongWaveMostColumns) {
    constexpr uint32_t half = kSongWaveMostColumns / 2;
    for (uint32_t lane = 0; lane < lanes_; ++lane) {
      Column* row = columns_.data() + slot(lane, 0);
      for (uint32_t at = 0; at < half; ++at) {
        const Column& first = row[2 * at];
        const Column& second = row[2 * at + 1];
        row[at] = Column{std::max(first.peak, second.peak),
                         first.power + second.power};
      }
      std::fill(row + half, row + kSongWaveMostColumns, Column{});
    }
    count_ = half;
    column_frames_ *= 2;
  }
  ++count_;
  filled_ = 0;
}

float SongWaveColumns::peak(uint32_t lane, uint32_t column) const {
  return columns_[slot(lane, column)].peak;
}

float SongWaveColumns::rms(uint32_t lane, uint32_t column) const {
  const uint32_t frames = column + 1 == count_ ? filled_ : column_frames_;
  return static_cast<float>(
      std::sqrt(columns_[slot(lane, column)].power / frames));
}

std::vector<uint8_t> read_song_wave(const char* path) {
  WholeSong song(path);
  if (!song.is_open()) {
    return {};
  }
  // The channels' lanes in the order the speakers are always listed in, front
  // to back, whatever order the format keeps them in.
  const SourceLayout& layout = song.layout();
  std::vector<uint32_t> apart(song.folds() ? layout.channels : 0);
  for (uint32_t at = 0; at < apart.size(); ++at) {
    apart[at] = at;
  }
  std::sort(apart.begin(), apart.end(), [&](uint32_t one, uint32_t other) {
    return layout.speakers[one] < layout.speakers[other];
  });

  const auto lanes = static_cast<uint32_t>(1 + apart.size());
  SongWaveColumns columns(lanes);
  const float* const* heard = song.heard();
  while (const uint32_t frames = song.next()) {
    columns.add(frames, [&](uint32_t lane, uint32_t frame, float& peak,
                            double& power) {
      if (lane == 0) {
        const float left = size_of(heard[0][frame]);
        const float right = size_of(heard[1][frame]);
        peak = std::max(left, right);
        power = 0.5 * (static_cast<double>(left) * left +
                       static_cast<double>(right) * right);
        return;
      }
      peak = size_of(song.channel(apart[lane - 1])[frame]);
      power = static_cast<double>(peak) * peak;
    });
  }
  if (columns.count() == 0) {
    return {};
  }

  SongWaveHeader header{};
  header.magic = kSongWaveMagic;
  header.version = kSongWaveVersion;
  header.columns = columns.count();
  header.lanes = lanes;
  header.column_frames = columns.column_frames();
  header.sample_rate = song.sample_rate();
  header.frames = columns.frames();
  for (size_t at = 0; at < apart.size(); ++at) {
    header.speakers[at] = layout.speakers[apart[at]];
  }
  std::vector<uint8_t> wave(sizeof(header) + static_cast<size_t>(lanes) * 2 *
                                                 columns.count());
  std::memcpy(wave.data(), &header, sizeof(header));
  uint8_t* at = wave.data() + sizeof(header);
  for (uint32_t lane = 0; lane < lanes; ++lane) {
    for (uint32_t column = 0; column < columns.count(); ++column) {
      *at++ = to_byte(columns.peak(lane, column));
    }
    for (uint32_t column = 0; column < columns.count(); ++column) {
      *at++ = to_byte(columns.rms(lane, column));
    }
  }
  return wave;
}

int run_song_wave(uint32_t parent_pid) {
  const std::string path = begin_whole_song(parent_pid);
  const std::vector<uint8_t> wave = read_song_wave(path.c_str());
  return answer_whole_song(wave.data(), wave.size());
}

}  // namespace feq_host
