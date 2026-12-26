/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A song read from end to end by a process of its own, which is what
 * `--song-wave` and `--song-level` have in common.
 *
 * The process opens no output, builds no chain and speaks none of the host's
 * protocol, so the song that is playing keeps its own host to itself, stopping
 * the reading is ending the process, and whatever a decoder does with a broken
 * file happens where nothing is playing.
 */
#ifndef FLUIDEQ_HOST_WHOLE_SONG_H
#define FLUIDEQ_HOST_WHOLE_SONG_H

#include <cstdint>
#include <string>
#include <vector>

#include "decoders/any_decoder.h"

namespace feq_host {

/**
 * One file, its channels as they are and as they are heard: its own one or
 * two, or for a file with more the fold the player plays (`ChannelMap`), at
 * its own level. By the player's own decoders, so what is read here of a song
 * is what is played of it.
 */
class WholeSong {
 public:
  explicit WholeSong(const char* path);
  ~WholeSong();
  WholeSong(const WholeSong&) = delete;
  WholeSong& operator=(const WholeSong&) = delete;

  bool is_open() const { return handle_ != nullptr; }
  bool folds() const { return fold_.folds(); }
  /** What the fold could reach at most; 1 for a file that is not folded. */
  double most() const { return fold_.most(); }
  const SourceLayout& layout() const { return layout_; }
  uint32_t sample_rate() const { return info_.sample_rate; }

  /** The next frames, or none at the end of the file. */
  uint32_t next();
  /** Both sides of what is heard; the same one twice for a mono file. */
  const float* const* heard() const { return heard_; }
  /** One of the file's own channels, of a file that is folded. */
  const float* channel(uint32_t index) const { return planes_[index]; }

 private:
  FeqDecoderOps ops_;
  FeqDecoderInfo info_{};
  void* handle_ = nullptr;
  SourceLayout layout_;
  ChannelMap fold_;
  std::vector<float> storage_;
  std::vector<float*> planes_;
  float* heard_[2] = {nullptr, nullptr};
};

/**
 * The process's own start: under normal priority, gone with its parent, and
 * the song's path from stdin as UTF-8, up to its end. A `main` on Windows is
 * given its arguments in the machine's code page, which has no way to spell
 * half of a music folder.
 */
std::string begin_whole_song(uint32_t parent_pid);

/** All of it on stdout. The process's exit code: 1 for nothing to say. */
int answer_whole_song(const void* bytes, size_t size);

}  // namespace feq_host

#endif /* FLUIDEQ_HOST_WHOLE_SONG_H */
