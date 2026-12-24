/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A whole song as a couple of thousand columns, for the Library's position bar.
 *
 * `FluidEQ-DSP --song-wave` is this and nothing else: a process that reads one
 * file from end to end, writes a few kilobytes and leaves. It opens no output,
 * builds no chain and speaks none of the host's protocol, so the song that is
 * playing keeps its own host to itself, stopping the reading is ending the
 * process, and whatever a decoder does with a broken file happens where
 * nothing is playing.
 *
 * The file's path comes in on stdin as UTF-8, up to its end. A `main` on
 * Windows is given its arguments in the machine's code page, which has no way
 * to spell half of a music folder.
 *
 * Nothing is written for a file that cannot be read, and the exit code says so.
 */
#ifndef FLUIDEQ_HOST_SONG_WAVE_H
#define FLUIDEQ_HOST_SONG_WAVE_H

#include <cstdint>
#include <vector>

#include "decoders/source_layout.h"

namespace feq_host {

/** A finished wave has between half of this and all of it. */
constexpr uint32_t kSongWaveMostColumns = 2048;

/**
 * Peaks and power gathered into columns, for a length nobody has to know.
 *
 * What a file says of its own length is the file's word, and a stream says
 * nothing. So the columns start short, and each time they fill up every two
 * become one: a three-second jingle and an hour's mix come out the same size,
 * in one pass, and the memory is the same for both.
 */
class SongWaveColumns {
 public:
  explicit SongWaveColumns(uint32_t lanes);

  /**
   * `frames` frames more. `sample(lane, frame, peak, power)` says how loud
   * that lane is there.
   */
  template <typename Sample>
  void add(uint32_t frames, Sample sample) {
    uint32_t at = 0;
    while (at < frames) {
      make_room();
      const uint32_t room = column_frames_ - filled_;
      const uint32_t span = room < frames - at ? room : frames - at;
      for (uint32_t lane = 0; lane < lanes_; ++lane) {
        Column& column = columns_[slot(lane, count_ - 1)];
        for (uint32_t frame = at; frame < at + span; ++frame) {
          float peak = 0.0f;
          double power = 0.0;
          sample(lane, frame, peak, power);
          if (peak > column.peak) {
            column.peak = peak;
          }
          column.power += power;
        }
      }
      filled_ += span;
      at += span;
      frames_ += span;
    }
  }

  uint32_t count() const { return count_; }
  uint32_t column_frames() const { return column_frames_; }
  uint64_t frames() const { return frames_; }
  float peak(uint32_t lane, uint32_t column) const;
  float rms(uint32_t lane, uint32_t column) const;

 private:
  struct Column {
    float peak = 0.0f;
    double power = 0.0;
  };

  size_t slot(uint32_t lane, uint32_t column) const {
    return static_cast<size_t>(lane) * kSongWaveMostColumns + column;
  }
  /** Leaves the last column with room in it, halving them all if it must. */
  void make_room();

  uint32_t lanes_;
  uint32_t count_ = 0;
  uint32_t column_frames_;
  /** Frames in the last column. */
  uint32_t filled_ = 0;
  uint64_t frames_ = 0;
  std::vector<Column> columns_;
};

/** What is written on stdout, followed by each lane's peaks and its RMS. */
struct SongWaveHeader {
  uint32_t magic;
  uint32_t version;
  uint32_t columns;
  /** One for what is heard, and one more a channel for a file that is folded. */
  uint32_t lanes;
  /** Frames a column covers; the last one may have fewer. */
  uint32_t column_frames;
  uint32_t sample_rate;
  uint64_t frames;
  /** The speaker of each lane past the first, as WAVE's bits. */
  uint32_t speakers[kMaxLayoutChannels];
};

constexpr uint32_t kSongWaveMagic = 0x57514546u; /* FEQW */
constexpr uint32_t kSongWaveVersion = 1;

/** Header and columns, or nothing for a file that cannot be read. */
std::vector<uint8_t> read_song_wave(const char* path);

/** The process's whole life under `--song-wave`. Its exit code. */
int run_song_wave(uint32_t parent_pid);

}  // namespace feq_host

#endif /* FLUIDEQ_HOST_SONG_WAVE_H */
