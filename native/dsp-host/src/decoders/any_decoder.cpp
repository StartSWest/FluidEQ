/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "any_decoder.h"

#include <memory>

#include "compressed_decoder.h"
#include "fold_level.h"
#include "media_decoder.h"
#include "pcm_decoder.h"

namespace {

/**
 * Which decoder opened a given file, remembered for as long as it is open.
 *
 * The two decoders have separate handles and separate function tables, and the
 * player holds one `void*` per deck with no room for a tag. Rather than widen
 * its interface for something only this file cares about, the handle is
 * wrapped: one small allocation per open, freed on close.
 */
struct AnyDecoder {
  FeqDecoderOps ops;
  void* handle;
  SourceLayout layout;
  /** Only for a file the decoder folds; every other is read straight. */
  std::unique_ptr<FoldLevel> level;
  /** Each of its channels, where whoever opened it asked for them. */
  std::shared_ptr<ChannelLevels> channels;
};

AnyDecoder* opened(const FeqDecoderOps& ops, void* handle,
                   const SourceLayout& layout, const FeqDecoderInfo& info,
                   void (*watch)(void*, ChannelLevels*), const void* user) {
  auto* any = new AnyDecoder{ops, handle, layout, nullptr, nullptr};
  const ChannelMap map(layout, info.channels);
  if (map.folds()) {
    const auto* next = static_cast<const FeqFileToOpen*>(user);
    any->level = std::make_unique<FoldLevel>(
        info, map.most(), next == nullptr ? 0.0 : next->fold_trim_db);
    if (next != nullptr && next->channels != nullptr) {
      any->channels = std::make_shared<ChannelLevels>(
          layout.channels, layout.speakers, info.sample_rate);
      watch(handle, any->channels.get());
      *next->channels = any->channels;
    }
  }
  return any;
}

void* any_open(void* user, const char* path, FeqDecoderInfo* info) {
  /**
   * PCM first, compressed second, and the order is not arbitrary.
   *
   * The PCM reader recognises its formats by a magic number at a fixed offset
   * and refuses everything else immediately. The compressed one ends by
   * offering the file to dr_mp3, which scans for a frame header — and an
   * unlucky WAV can contain a byte pattern that looks like one. Asking the
   * strict reader first means that never comes up.
   */
  const FeqDecoderOps pcm = feq_pcm_decoder_ops();
  FeqDecoderInfo asked = *info;
  void* handle = pcm.open(pcm.user, path, info);
  if (handle != nullptr) {
    return opened(pcm, handle, feq_pcm_layout(handle), *info,
                  feq_pcm_watch_channels, user);
  }

  // `open` may have written into `info` before failing, so the request is
  // restored rather than passed on in whatever state it was left.
  *info = asked;
  const FeqDecoderOps compressed = feq_compressed_decoder_ops();
  handle = compressed.open(compressed.user, path, info);
  if (handle != nullptr) {
    return opened(compressed, handle, feq_compressed_layout(handle), *info,
                  feq_compressed_watch_channels, user);
  }

  /**
   * Last, because it is the only one that can be absent.
   *
   * The platform decoder covers what no vendored library could without a
   * licence or a patent problem — the MPEG-4 family and WMA — but it exists
   * only where the operating system provides it, and its `open` is null
   * everywhere else. Asking it after the two that are always compiled in means
   * a machine without one behaves exactly like a file none of them can read.
   */
  *info = asked;
  const FeqDecoderOps platform = feq_media_decoder_ops();
  if (platform.open == nullptr) {
    return nullptr;
  }
  handle = platform.open(platform.user, path, info);
  if (handle != nullptr) {
    return opened(platform, handle, feq_media_layout(handle), *info,
                  feq_media_watch_channels, user);
  }
  return nullptr;
}

void any_close(void* /*user*/, void* handle) {
  auto* any = static_cast<AnyDecoder*>(handle);
  if (any == nullptr) {
    return;
  }
  any->ops.close(any->ops.user, any->handle);
  delete any;
}

uint32_t any_read(void* /*user*/, void* handle, float* const* channels,
                  uint32_t frames) {
  auto* any = static_cast<AnyDecoder*>(handle);
  if (any == nullptr) {
    return 0;
  }
  return any->level != nullptr
             ? any->level->read(any->ops, any->handle, channels, frames)
             : any->ops.read(any->ops.user, any->handle, channels, frames);
}

int any_seek(void* /*user*/, void* handle, uint64_t frame) {
  auto* any = static_cast<AnyDecoder*>(handle);
  if (any == nullptr ||
      any->ops.seek(any->ops.user, any->handle, frame) == 0) {
    return 0;
  }
  if (any->level != nullptr) {
    any->level->moved();
  }
  if (any->channels != nullptr) {
    any->channels->moved(frame);
  }
  return 1;
}

}  // namespace

FeqDecoderOps feq_decoder_ops(const FeqFileToOpen* next) {
  FeqDecoderOps ops{};
  // The table's `user` is for whoever fills it in, and this one only reads.
  ops.user = const_cast<FeqFileToOpen*>(next);
  ops.open = any_open;
  ops.close = any_close;
  ops.read = any_read;
  ops.seek = any_seek;
  return ops;
}

SourceLayout feq_decoder_layout(void* handle) {
  return static_cast<AnyDecoder*>(handle)->layout;
}
