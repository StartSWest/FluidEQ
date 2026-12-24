/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A recorded room's file. The one read here was written by the app's own
 * encoder and stands byte for byte in its test too (`roomLayout.test.ts`): a
 * layout the two sides disagreed about would not fail, it would play one ear
 * in the other.
 */

#include "../src/room_recording_file.h"

#include <cstdio>
#include <cstring>
#include <string>

using fluideq_engine::parse_room_recording;
using fluideq_engine::room_recording_key;

namespace {

int g_failures = 0;

void check(bool ok, const char* what) {
  std::printf("  %s %s\n", ok ? "ok  " : "FAIL", what);
  if (!ok) ++g_failures;
}

constexpr uint32_t kKey = 67007710u;
const char* const kWritten =
    "464551524f4f4d31de74fe0380bb00000600000007000000000000000000403f0000003f"
    "0000803e0000003e0000000000000000000000000000803e0000003e0000803d00000000"
    "00000000000000000000803e0000003e0000803d00000000000000000000403f0000003f"
    "0000803e0000003e00000000000000000000003f0000803e000000000000000000000000"
    "000000000000003f0000803e000000000000000000000000";

std::string from_hex(const char* hex) {
  std::string out;
  for (size_t at = 0; hex[at] != '\0'; at += 2) {
    unsigned value = 0;
    const char pair[3] = {hex[at], hex[at + 1], '\0'};
    // Two digits of a constant above: it cannot fail.
    if (sscanf_s(pair, "%2x", &value) != 1) break;
    out.push_back(static_cast<char>(value));
  }
  return out;
}

void put(std::string& bytes, size_t at, uint32_t word) {
  std::memcpy(bytes.data() + at, &word, sizeof(word));
}

/** The checksum again, so that what is refused is the field and not the sum. */
std::string summed(std::string bytes) {
  uint32_t hash = 2166136261u;
  for (size_t at = 12; at < bytes.size(); ++at)
    hash = (hash ^ static_cast<unsigned char>(bytes[at])) * 16777619u;
  put(bytes, 8, 0x10000u + hash % (0x7fffffffu - 0x10000u));
  return bytes;
}

}  // namespace

int main() {
  const std::string good = from_hex(kWritten);
  std::printf("a room the app wrote\n");
  check(good.size() == 168, "is the bytes the app's test pins");
  check(room_recording_key(good) == kKey, "states its key");
  const auto room = parse_room_recording(good, 48000);
  check(room != nullptr, "is read");
  check(feq_room_recording_speakers(room.get()) == 7u,
        "with its three speakers");
  check(parse_room_recording(good, 192000) != nullptr,
        "and prepared for a faster output");
  check(summed(good) == good, "the test sums as the app does");

  std::printf("a damaged one\n");
  std::string bad = good;
  bad[60] ^= 1;
  check(parse_room_recording(bad, 48000) == nullptr, "one bit changed");
  bool any = false;
  for (size_t length = 0; length < good.size(); ++length)
    any = any || parse_room_recording(good.substr(0, length), 48000) ||
          parse_room_recording(summed(good.substr(0, length < 24 ? 24 : length)),
                               48000);
  check(!any, "cut short anywhere");
  check(parse_room_recording(summed(good + "abcd"), 48000) == nullptr,
        "with more behind it");
  bad = good;
  put(bad, 16, 0xffffffffu);
  check(parse_room_recording(summed(bad), 48000) == nullptr,
        "stating four thousand million samples");
  bad = good;
  put(bad, 16, 0u);
  check(parse_room_recording(summed(bad), 48000) == nullptr, "stating none");
  bad = good;
  put(bad, 20, 0x80000007u);
  check(parse_room_recording(summed(bad), 48000) == nullptr,
        "with a speaker there is not");
  bad = good;
  put(bad, 20, 0u);
  check(parse_room_recording(summed(bad), 48000) == nullptr, "with nobody");
  bad = good;
  put(bad, 12, 0u);
  check(parse_room_recording(summed(bad), 48000) == nullptr, "at no rate");
  check(!room_recording_key("# FluidEQ room head v1 medium\nrate 44100\n"),
        "a head's file is no room");
  check(!room_recording_key(""), "nor is an empty one");

  std::printf("\n%d check(s) failed\n", g_failures);
  return g_failures == 0 ? 0 : 1;
}
