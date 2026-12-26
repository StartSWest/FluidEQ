/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A recorded room as the app writes it beside the rack, or keeps it.
 *
 * `fluideq-room-recording-<guid>.txt` for the engine and `<key>.fqroom` for
 * the Library host are the same bytes (`src/common/dsp/roomRecording.ts`,
 * pinned to this by a test on each side), little-endian:
 *
 *   8 bytes  `FEQROOM1`
 *   u32      the room's key, a checksum of everything after it
 *   u32      sample rate
 *   u32      samples in every path
 *   u32      one bit a speaker, in the Room's order
 *   f32      for each of those speakers its left ear, then its right
 *
 * The rack names the room it plays by that key, in the slot a built-in room's
 * number stands in. So a rack and a room written one after the other are never
 * played together by mistake, and a damaged file is not played at all.
 */
#ifndef FLUIDEQ_ENGINE_ROOM_RECORDING_FILE_H
#define FLUIDEQ_ENGINE_ROOM_RECORDING_FILE_H

#include <cstdint>
#include <memory>
#include <optional>
#include <string>

#include "fluideq/room_recording.h"

namespace fluideq_engine {

/** The endpoint suffix is added by `endpoint_config_name`. */
inline constexpr const wchar_t* kRoomRecordingFileStem =
    L"fluideq-room-recording";

/** Seven speakers for two and a half seconds at 96 kHz, and some room. */
inline constexpr long long kMaxRoomRecordingBytes = 16LL * 1024 * 1024;

/** The key its header states, unchecked: enough to know it is another room. */
std::optional<uint32_t> room_recording_key(const std::string& bytes);

/**
 * The recording prepared for an output at `stream_rate`, or null for a file
 * that is damaged, incomplete, or holds no room the Room can play.
 */
std::shared_ptr<const FeqRoomRecording> parse_room_recording(
    const std::string& bytes, double stream_rate);

}  // namespace fluideq_engine

#endif  // FLUIDEQ_ENGINE_ROOM_RECORDING_FILE_H
