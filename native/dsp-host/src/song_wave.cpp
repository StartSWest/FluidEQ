/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "song_wave.h"

#include "background_work.h"
#include "decoders/any_decoder.h"
#include "parent_watch.h"

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstring>
#include <string>

#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif

namespace feq_host {

namespace {

/** A column to begin with: 5 ms, so a clip of a second or two has a shape. */
constexpr uint32_t kFirstColumnFrames = 256;

/** Frames asked of the decoder at a time, as the player asks. */
constexpr uint32_t kChunkFrames = FEQ_PLAYER_DECODE_CHUNK;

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
  const FeqDecoderOps ops = feq_decoder_ops();
  FeqDecoderInfo info{};
  info.channels = 2;
  void* handle = ops.open(ops.user, path, &info);
  if (handle == nullptr) {
    return {};
  }
  const SourceLayout layout = feq_decoder_layout(handle);
  const ChannelMap fold(layout, 2);
  if (fold.folds()) {
    // Opened again with its channels apart: each has a lane of its own, and
    // the first lane is folded here from the same samples.
    ops.close(ops.user, handle);
    info = FeqDecoderInfo{};
    info.channels = layout.channels;
    handle = ops.open(ops.user, path, &info);
    if (handle == nullptr) {
      return {};
    }
  }

  // The channels' lanes in the order the speakers are always listed in, front
  // to back, whatever order the format keeps them in.
  std::vector<uint32_t> apart(fold.folds() ? layout.channels : 0);
  for (uint32_t at = 0; at < apart.size(); ++at) {
    apart[at] = at;
  }
  std::sort(apart.begin(), apart.end(), [&](uint32_t one, uint32_t other) {
    return layout.speakers[one] < layout.speakers[other];
  });

  std::vector<float> storage(static_cast<size_t>(info.channels + 2) *
                             kChunkFrames);
  std::vector<float*> planes(info.channels);
  for (uint32_t channel = 0; channel < info.channels; ++channel) {
    planes[channel] = storage.data() + static_cast<size_t>(channel) *
                                           kChunkFrames;
  }
  float* heard[2] = {planes[0], planes[1]};
  if (fold.folds()) {
    heard[0] = storage.data() + static_cast<size_t>(info.channels) *
                                    kChunkFrames;
    heard[1] = heard[0] + kChunkFrames;
  }

  const auto lanes = static_cast<uint32_t>(1 + apart.size());
  SongWaveColumns columns(lanes);
  for (;;) {
    const uint32_t frames =
        ops.read(ops.user, handle, planes.data(), kChunkFrames);
    if (frames == 0) {
      break;
    }
    if (fold.folds()) {
      fold.write(heard, 0, frames, [&](uint32_t frame, uint32_t channel) {
        return planes[channel][frame];
      });
    }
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
      peak = size_of(planes[apart[lane - 1]][frame]);
      power = static_cast<double>(peak) * peak;
    });
  }
  ops.close(ops.user, handle);
  if (columns.count() == 0) {
    return {};
  }

  SongWaveHeader header{};
  header.magic = kSongWaveMagic;
  header.version = kSongWaveVersion;
  header.columns = columns.count();
  header.lanes = lanes;
  header.column_frames = columns.column_frames();
  header.sample_rate = info.sample_rate;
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
#ifdef _WIN32
  // As the host does for its own pipes: a newline in the CRT's text mode is
  // two bytes on the way out.
  _setmode(_fileno(stdin), _O_BINARY);
  _setmode(_fileno(stdout), _O_BINARY);
#endif
  // A long mix read for an app that has gone is work for nobody.
  feq_watch_parent(parent_pid, nullptr);
  feq_begin_background_work();

  std::string path;
  char part[1024];
  for (;;) {
    const size_t got = std::fread(part, 1, sizeof(part), stdin);
    path.append(part, got);
    if (got < sizeof(part)) {
      break;
    }
  }
  const std::vector<uint8_t> wave = read_song_wave(path.c_str());
  if (wave.empty() ||
      std::fwrite(wave.data(), 1, wave.size(), stdout) != wave.size() ||
      std::fflush(stdout) != 0) {
    return 1;
  }
  return 0;
}

}  // namespace feq_host
