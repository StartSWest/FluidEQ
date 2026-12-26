/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A recorded room's kernels, every speaker to both ears, convolved together.
 *
 * The Room's own kernels are 43 ms and run one `FeqConvolver` a path. A
 * recorded room lasts a second or two, in fourteen paths on a 7.1 output, and
 * run that way it cost three times the room it stands in for. What the paths
 * share is most of the work: one transform in for each speaker, whichever ear
 * it is for, and one out for both ears together, since what reaches an ear is
 * a sum and a sum can be taken before the transform. Fourteen paths take eight
 * transforms and not twenty-eight.
 *
 * Two of these play a room. The near one takes the first `kRoomTailStart`
 * samples in partitions of 512 and answers one partition late, as the Room's
 * convolver does. The far one takes the rest in partitions of 4096, eight
 * times fewer. A big partition has a big transform, and all of them on the one
 * callback that completes a partition would be a spike every 85 ms: its first
 * sample lies two partitions in, which leaves one whole partition of time
 * between having the input and owing the output, and `render` does the work in
 * step with it.
 */
#ifndef FLUIDEQ_ROOM_PATHS_H
#define FLUIDEQ_ROOM_PATHS_H

#include <cstdint>
#include <memory>
#include <vector>

#include "fluideq/room.h"

constexpr uint32_t kRoomTailPartition = 4096;
/** The lag of the first sample the far one plays; the near one has the rest. */
constexpr uint32_t kRoomTailStart = 2 * kRoomTailPartition;

class RoomPaths {
 public:
  using Kernels = std::vector<float>[FEQ_ROOM_MAX_CHANNELS][2];

  /**
   * CONTROL. `kernels[slot][ear]`, empty for a slot that is silent, in
   * partitions of `partition`, a power of two. `spread` gives the work a
   * partition's time and the answer that much later: two partitions, not one.
   * Null when there is nothing to play. Throws `std::bad_alloc`.
   */
  static std::unique_ptr<RoomPaths> create(const Kernels& kernels,
                                           uint32_t partition, bool spread,
                                           uint32_t max_frames);

  /** AUDIO: one source's block. Every source of a block before `render`. */
  void feed(uint32_t slot, const float* input, uint32_t frames);
  /** AUDIO, once a block: what the block hears of these, overwritten. */
  void render(float* left, float* right, uint32_t frames);
  /** AUDIO: forgets the past without touching its memory. */
  void reset();

 private:
  struct Slot {
    bool plays = false;
    /** The partition being filled, and what of the block runs past it. */
    std::vector<float> input;
    /** The partition being worked on. */
    std::vector<float> pending;
    /** `partitions_` spectra, each its real parts then its imaginary ones. */
    std::vector<float> past;
    /** Both ears' kernels, `partitions_` spectra each. */
    std::vector<float> kernel[2];
  };
  void begin();
  void step();
  void work_until(uint64_t target);
  void finish();
  void transform_in(const float* samples, uint32_t count, float* spectrum);

  uint32_t partition_ = 0;
  uint32_t bins_ = 0;
  uint32_t partitions_ = 0;
  uint32_t slots_ = 0;
  bool spread_ = false;
  Slot slot_[FEQ_ROOM_MAX_CHANNELS];
  /** Where in the partition the next sample lands. */
  uint32_t at_ = 0;
  uint32_t newest_ = 0;
  /** Partitions of the past that hold sound; the others are not multiplied. */
  uint32_t filled_ = 0;
  /* The job: transform every slot in, multiply, transform both ears out. */
  bool working_ = false;
  uint32_t step_ = 0, steps_ = 0;
  uint64_t done_ = 0, total_ = 0;
  std::vector<double> real_, imaginary_;
  std::vector<float> sum_[2];
  std::vector<float> playing_[2], overlap_[2];
};

#endif  // FLUIDEQ_ROOM_PATHS_H
