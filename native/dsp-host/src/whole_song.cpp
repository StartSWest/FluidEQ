/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "whole_song.h"

#include "background_work.h"
#include "parent_watch.h"

#include <cstdio>

#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif

namespace feq_host {

namespace {

/** Frames asked of the decoder at a time, as the player asks. */
constexpr uint32_t kChunkFrames = FEQ_PLAYER_DECODE_CHUNK;

}  // namespace

WholeSong::WholeSong(const char* path) : ops_(feq_decoder_ops()) {
  info_.channels = 2;
  handle_ = ops_.open(ops_.user, path, &info_);
  if (handle_ == nullptr) {
    return;
  }
  layout_ = feq_decoder_layout(handle_);
  fold_ = ChannelMap(layout_, 2);
  if (fold_.folds()) {
    // Opened again with its channels apart, and folded here from them.
    ops_.close(ops_.user, handle_);
    info_ = FeqDecoderInfo{};
    info_.channels = layout_.channels;
    handle_ = ops_.open(ops_.user, path, &info_);
    if (handle_ == nullptr) {
      return;
    }
  }
  storage_.resize(static_cast<size_t>(info_.channels + 2) * kChunkFrames);
  planes_.resize(info_.channels);
  for (uint32_t channel = 0; channel < info_.channels; ++channel) {
    planes_[channel] =
        storage_.data() + static_cast<size_t>(channel) * kChunkFrames;
  }
  heard_[0] = planes_[0];
  heard_[1] = planes_[1];
  if (fold_.folds()) {
    heard_[0] =
        storage_.data() + static_cast<size_t>(info_.channels) * kChunkFrames;
    heard_[1] = heard_[0] + kChunkFrames;
  }
}

WholeSong::~WholeSong() {
  if (handle_ != nullptr) {
    ops_.close(ops_.user, handle_);
  }
}

uint32_t WholeSong::next() {
  const uint32_t frames =
      ops_.read(ops_.user, handle_, planes_.data(), kChunkFrames);
  if (fold_.folds()) {
    fold_.write(heard_, 0, frames, [this](uint32_t frame, uint32_t channel) {
      return planes_[channel][frame];
    });
  }
  return frames;
}

std::string begin_whole_song(uint32_t parent_pid) {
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
      return path;
    }
  }
}

int answer_whole_song(const void* bytes, size_t size) {
  return size > 0 && std::fwrite(bytes, 1, size, stdout) == size &&
                 std::fflush(stdout) == 0
             ? 0
             : 1;
}

}  // namespace feq_host
