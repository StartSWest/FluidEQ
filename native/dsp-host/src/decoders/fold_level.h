/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * How loud a file with more than two channels is played.
 *
 * Its fold (`ChannelMap`) is the song's own stereo mix, and the sum of six or
 * eight channels may go over full scale. It used to be scaled for the most it
 * could ever add up to, whatever the file held: 7.7 dB off every 5.1 song and
 * 9.9 dB off every 7.1 one. Real channels hardly ever peak in step: the 7.1
 * song this was found on reaches -2.0 dBTP at its own level and was played
 * at -11.9, ten decibels under the same music in stereo (Ivan, 2026-12-25).
 *
 * So the fold is played at its own level, and under it only by what the
 * song's own peaks ask. A song that has been measured (`song_level.h`) says how
 * far on being loaded, and plays at that one gain from its first sample to its
 * last. One that has not is read a second ahead of what is played: the gain
 * comes down to a peak over that second, is there before the peak is, and
 * stays, because a gain that came back up would be a volume change of its own.
 * Nothing goes over full scale, known or not, and the gain never goes under
 * the old scale, which is all that channels within full scale can need.
 */
#ifndef FLUIDEQ_FOLD_LEVEL_H
#define FLUIDEQ_FOLD_LEVEL_H

#include <cstdint>
#include <vector>

#include "fluideq/player.h"
#include "fluideq/primitives.h"

/**
 * What a fold is played at for its true peak, in dB: nothing up to full scale,
 * the peak's excess over it, and at most the excess of `most`, the greatest
 * sum the fold can make (`ChannelMap::most`).
 */
double fold_trim_db(double true_peak_dbtp, double most);

/** A decoder that folds, read through its level. The decoder thread's alone. */
class FoldLevel {
 public:
  /** `trim_db` is what the song is known to need; 0 where nothing is known. */
  FoldLevel(const FeqDecoderInfo& info, double most, double trim_db);

  /** As `FeqDecoderOps::read`: fewer frames than asked for is the end. */
  uint32_t read(const FeqDecoderOps& ops, void* handle, float* const* out,
                uint32_t frames);

  /**
   * The decoder was moved: what was read ahead belongs to where it was. The
   * gain the song has asked for so far stays.
   */
  void moved();

 private:
  /** One frame read ahead: the gain that holds it and all before it. */
  double gain_at(uint64_t frame) const;
  void read_ahead(const FeqDecoderOps& ops, void* handle, uint64_t until);
  void hold(double peak);

  uint32_t channels_;
  uint32_t ahead_;
  size_t capacity_;
  double lowest_;
  double gain_;
  std::vector<FeqTruePeak> detectors_;
  std::vector<float> chunk_;
  std::vector<float*> chunk_planes_;
  /** Rings of `capacity_`: the samples of each channel, and their gains. */
  std::vector<float> samples_;
  std::vector<double> gains_;
  uint64_t decoded_ = 0;
  uint64_t played_ = 0;
  /** The gains of the second ahead, added up. */
  double sum_ = 0.0;
  bool summed_ = false;
  bool ended_ = false;
};

#endif /* FLUIDEQ_FOLD_LEVEL_H */
