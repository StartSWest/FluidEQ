/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A RECORDED ROOM: what a listener's two ears got from every speaker of a real
 * room (a BRIR), played by the Room in place of its own head and walls.
 *
 * The recording is prepared once for the rate of an output and then shared:
 * converted, its common silence taken off, levelled to the sound with the Room
 * off, and cut where nothing is left to hear. Every rack change rebuilds the
 * Room, and none of that work depends on the rack.
 *
 * Whatever comes in was a file somebody downloaded. Lengths, rates and values
 * are checked here even though the readers check them too: this is the last
 * door before an allocation inside Windows' own audio process.
 */
#ifndef FLUIDEQ_ROOM_RECORDING_H
#define FLUIDEQ_ROOM_RECORDING_H

#include <stdint.h>

#include "fluideq/room.h"

#ifdef __cplusplus
extern "C" {
#endif

/** Longer than this at its own rate is no room, and is refused. */
#define FEQ_ROOM_RECORDING_MAX_SECONDS 6

typedef struct FeqRoomRecording FeqRoomRecording;

/**
 * The rate a recorded room renders at for an output at `stream_rate`: 44.1 or
 * 48 kHz, of which every rate the Room plays is a whole multiple, or 0 for one
 * it does not play. `room_rate.h` converts between the two.
 */
double feq_room_recording_rate(double stream_rate);

/**
 * CONTROL thread. `paths` holds 14 pointers of `taps` samples: for each
 * speaker in the Room's order (FL, FR, C, SL, SR, RL, RR) the left ear, then
 * the right; both null where the room had no such speaker. The front pair has
 * to be there. `stream_rate` is the output's, as `feq_room_create` takes it.
 * Null when the recording is refused.
 */
FeqRoomRecording* feq_room_recording_create(double source_rate,
                                            double stream_rate, uint32_t taps,
                                            const float* const* paths);
/** The rooms that play it keep their own hold on it. */
void feq_room_recording_destroy(FeqRoomRecording* recording);

/** One bit a speaker, in the Room's order. */
uint32_t feq_room_recording_speakers(const FeqRoomRecording* recording);
/** Its length once prepared, and the time its sound takes to fall 60 dB. */
double feq_room_recording_seconds(const FeqRoomRecording* recording);
double feq_room_recording_decay(const FeqRoomRecording* recording);

/**
 * CONTROL thread. Rebuilds the kernels if the room is configured; null takes
 * the recording away. Played while `renderer_version` is
 * `FEQ_ROOM_RECORDED`, and refused (0) when it was prepared for another rate.
 */
int feq_room_set_recording(FeqRoom* room, const FeqRoomRecording* recording);

/** The `renderer_version` that plays a recording. */
#define FEQ_ROOM_RECORDED 3

#ifdef __cplusplus
}
#endif

#endif  // FLUIDEQ_ROOM_RECORDING_H
