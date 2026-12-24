/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** A recorded room once prepared, shared by the file and the kernel builder. */
#ifndef FLUIDEQ_ROOM_RECORDING_INTERNAL_H
#define FLUIDEQ_ROOM_RECORDING_INTERNAL_H

#include <cstdint>
#include <memory>
#include <vector>

#include "fluideq/room.h"
#include "fluideq/room_recording.h"

struct RoomRecordingData {
  double rate = 0;
  uint32_t taps = 0;
  /** Seconds to fall 60 dB, read off the recording's own decay. */
  double decay_s = 0;
  /**
   * A hash of every sample: what tells one recording from another. A rack
   * whose Room compares equal to the one playing is not faded to, so a
   * recording left out of that comparison would be picked and never heard.
   */
  uint64_t content = 0;
  /** Empty for a speaker the room did not have. */
  std::vector<float> path[FEQ_ROOM_SPEAKERS][2];
  /** Where each speaker's first sound lands, in samples. */
  uint32_t onset[FEQ_ROOM_SPEAKERS] = {};
  bool has(int speaker) const { return !path[speaker][0].empty(); }
};

struct FeqRoomRecording {
  std::shared_ptr<const RoomRecordingData> data;
};

/**
 * CONTROL thread. One speaker of the recording into `left` and `right`
 * (`taps` samples each, overwritten), as the Room's dials leave it: `space`
 * scales everything after the direct sound and Ambience the late part of it;
 * Tail length and Tail tone shorten and soften that late part, and never add
 * to it. With all four fully open the recording comes back sample for sample.
 * A speaker the room did not have is played by the nearest ones it had, so a
 * 7.1 film through a stereo recording loses nothing.
 */
void room_recording_speaker(const RoomRecordingData& data,
                            const FeqRoomSettings& settings, int speaker,
                            double gain, float* left, float* right);

#endif  // FLUIDEQ_ROOM_RECORDING_INTERNAL_H
