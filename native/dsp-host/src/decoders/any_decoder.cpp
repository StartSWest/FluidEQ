/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "any_decoder.h"

#include "compressed_decoder.h"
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
};

void* any_open(void* /*user*/, const char* path, FeqDecoderInfo* info) {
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
    return new AnyDecoder{pcm, handle, feq_pcm_layout(handle)};
  }

  // `open` may have written into `info` before failing, so the request is
  // restored rather than passed on in whatever state it was left.
  *info = asked;
  const FeqDecoderOps compressed = feq_compressed_decoder_ops();
  handle = compressed.open(compressed.user, path, info);
  if (handle != nullptr) {
    return new AnyDecoder{compressed, handle, feq_compressed_layout(handle)};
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
    return new AnyDecoder{platform, handle, feq_media_layout(handle)};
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
  return any == nullptr
             ? 0
             : any->ops.read(any->ops.user, any->handle, channels, frames);
}

int any_seek(void* /*user*/, void* handle, uint64_t frame) {
  auto* any = static_cast<AnyDecoder*>(handle);
  return any == nullptr ? 0 : any->ops.seek(any->ops.user, any->handle, frame);
}

}  // namespace

FeqDecoderOps feq_decoder_ops(void) {
  FeqDecoderOps ops{};
  ops.user = nullptr;
  ops.open = any_open;
  ops.close = any_close;
  ops.read = any_read;
  ops.seek = any_seek;
  return ops;
}

SourceLayout feq_decoder_layout(void* handle) {
  return static_cast<AnyDecoder*>(handle)->layout;
}
