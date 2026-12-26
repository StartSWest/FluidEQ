/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "room_recording_file.h"

#include <cstring>
#include <vector>

namespace fluideq_engine {

namespace {

constexpr char kMagic[] = "FEQROOM1";
constexpr size_t kMagicBytes = 8;
constexpr size_t kKeyAt = 8;
constexpr size_t kSummedFrom = 12;
constexpr size_t kHeaderBytes = 24;

uint32_t word_at(const std::string& bytes, size_t at) {
  uint32_t word = 0;
  std::memcpy(&word, bytes.data() + at, sizeof(word));
  return word;
}

/**
 * FNV-1a over what follows the key, moved clear of the numbers the built-in
 * rooms have on the wire and kept inside a positive `int`.
 */
uint32_t key_of(const std::string& bytes) {
  uint32_t hash = 2166136261u;
  for (size_t at = kSummedFrom; at < bytes.size(); ++at) {
    hash = (hash ^ static_cast<unsigned char>(bytes[at])) * 16777619u;
  }
  constexpr uint32_t kFirst = 0x10000u;
  return kFirst + hash % (0x7fffffffu - kFirst);
}

}  // namespace

std::optional<uint32_t> room_recording_key(const std::string& bytes) {
  if (bytes.size() <= kHeaderBytes ||
      std::memcmp(bytes.data(), kMagic, kMagicBytes) != 0) {
    return std::nullopt;
  }
  return word_at(bytes, kKeyAt);
}

std::shared_ptr<const FeqRoomRecording> parse_room_recording(
    const std::string& bytes, double stream_rate) {
  const std::optional<uint32_t> key = room_recording_key(bytes);
  if (!key || bytes.size() > static_cast<size_t>(kMaxRoomRecordingBytes) ||
      *key != key_of(bytes)) {
    return nullptr;
  }
  const uint32_t rate = word_at(bytes, 12);
  const uint32_t taps = word_at(bytes, 16);
  const uint32_t mask = word_at(bytes, 20);
  size_t paths = 0;
  for (int speaker = 0; speaker < FEQ_ROOM_SPEAKERS; ++speaker) {
    paths += ((mask >> speaker) & 1u) != 0u ? 2u : 0u;
  }
  // Counted against what is really there before a sample of it is read; in 64
  // bits, where no `taps` a file can state overflows.
  if (taps == 0 || paths == 0 || (mask >> FEQ_ROOM_SPEAKERS) != 0u ||
      static_cast<uint64_t>(taps) * paths * sizeof(float) !=
          bytes.size() - kHeaderBytes) {
    return nullptr;
  }
  std::vector<float> samples(static_cast<size_t>(taps) * paths);
  std::memcpy(samples.data(), bytes.data() + kHeaderBytes,
              samples.size() * sizeof(float));
  const float* pointers[2 * FEQ_ROOM_SPEAKERS] = {};
  const float* next = samples.data();
  for (int speaker = 0; speaker < FEQ_ROOM_SPEAKERS; ++speaker) {
    if (((mask >> speaker) & 1u) == 0u) continue;
    for (int ear = 0; ear < 2; ++ear, next += taps) {
      pointers[2 * speaker + ear] = next;
    }
  }
  FeqRoomRecording* const prepared = feq_room_recording_create(
      static_cast<double>(rate), stream_rate, taps, pointers);
  if (prepared == nullptr) return nullptr;
  // A function, not a lambda: a lambda's type would carry this file's path into
  // the engine (`engine-native.md`).
  return std::shared_ptr<const FeqRoomRecording>(prepared,
                                                 &feq_room_recording_destroy);
}

}  // namespace fluideq_engine
