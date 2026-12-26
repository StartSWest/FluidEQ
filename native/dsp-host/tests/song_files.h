/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Song files written by hand, for the tests of what the host reads.
 *
 * Written here rather than kept as fixtures so that each test says what is in
 * its file: which speaker each channel is for, and what plays in it. The FLAC
 * ones hold their samples uncompressed, which the format allows and which
 * takes a page instead of an encoder.
 */
#ifndef FLUIDEQ_SONG_FILES_H
#define FLUIDEQ_SONG_FILES_H

#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <filesystem>
#include <fstream>
#include <string>
#include <system_error>
#include <vector>

namespace song_files {

constexpr uint32_t kRate = 48000;

inline int g_failures = 0;

inline void check(bool ok, const std::string& what) {
  std::printf("  %-4s %s\n", ok ? "ok" : "FAIL", what.c_str());
  if (!ok) {
    ++g_failures;
  }
}

inline int finish() {
  if (g_failures == 0) {
    std::printf("\nall checks passed\n");
    return 0;
  }
  std::printf("\n%d check(s) failed\n", g_failures);
  return 1;
}

/** A folder of the test's own, gone with it. */
class Folder {
 public:
  explicit Folder(const char* name)
      : at_(std::filesystem::temp_directory_path() / name) {
    std::filesystem::remove_all(at_);
    std::filesystem::create_directories(at_);
  }
  ~Folder() {
    std::error_code ignored;
    std::filesystem::remove_all(at_, ignored);
  }
  Folder(const Folder&) = delete;
  Folder& operator=(const Folder&) = delete;

  std::string write(const char* name, const std::vector<uint8_t>& bytes) const {
    const std::filesystem::path file = at_ / name;
    std::ofstream out(file, std::ios::binary);
    out.write(reinterpret_cast<const char*>(bytes.data()),
              static_cast<std::streamsize>(bytes.size()));
    return file.string();
  }

 private:
  std::filesystem::path at_;
};

/** One vector a channel, all of one length. */
using Channels = std::vector<std::vector<float>>;

inline void put(std::vector<uint8_t>& into, const char* text) {
  while (*text != '\0') {
    into.push_back(static_cast<uint8_t>(*text++));
  }
}

inline void put_le(std::vector<uint8_t>& into, uint64_t value, int bytes) {
  for (int at = 0; at < bytes; ++at) {
    into.push_back(static_cast<uint8_t>((value >> (8 * at)) & 0xFF));
  }
}

inline void put_be(std::vector<uint8_t>& into, uint64_t value, int bytes) {
  for (int at = bytes - 1; at >= 0; --at) {
    into.push_back(static_cast<uint8_t>((value >> (8 * at)) & 0xFF));
  }
}

inline int16_t to_int16(float sample) {
  return static_cast<int16_t>(std::lround(sample * 32767.0f));
}

/** 32-bit float WAV, or 16-bit. `mask` 0 is a header that says nothing. */
inline std::vector<uint8_t> wav(const Channels& channels, uint32_t mask,
                                bool is_float = true) {
  const auto count = static_cast<uint32_t>(channels.size());
  const size_t frames = channels[0].size();
  const uint32_t width = is_float ? 4 : 2;
  const auto bytes = static_cast<uint32_t>(frames * count * width);
  std::vector<uint8_t> out;
  put(out, "RIFF");
  put_le(out, 60 + bytes, 4);
  put(out, "WAVEfmt ");
  put_le(out, 40, 4);
  put_le(out, 0xFFFE, 2);
  put_le(out, count, 2);
  put_le(out, kRate, 4);
  put_le(out, kRate * count * width, 4);
  put_le(out, count * width, 2);
  put_le(out, width * 8, 2);
  put_le(out, 22, 2);
  put_le(out, width * 8, 2);
  put_le(out, mask, 4);
  // The format's own GUID: the tag, and a tail every format shares.
  put_le(out, is_float ? 3 : 1, 2);
  for (const int part : {0x00, 0x00, 0x00, 0x00, 0x10, 0x00, 0x80, 0x00, 0x00,
                         0xAA, 0x00, 0x38, 0x9B, 0x71}) {
    out.push_back(static_cast<uint8_t>(part));
  }
  put(out, "data");
  put_le(out, bytes, 4);
  for (size_t frame = 0; frame < frames; ++frame) {
    for (const auto& channel : channels) {
      if (is_float) {
        uint32_t bits = 0;
        static_assert(sizeof(bits) == sizeof(float));
        std::memcpy(&bits, &channel[frame], sizeof(bits));
        put_le(out, bits, 4);
      } else {
        put_le(out, static_cast<uint16_t>(to_int16(channel[frame])), 2);
      }
    }
  }
  return out;
}

inline uint8_t crc8(const uint8_t* at, size_t bytes) {
  uint8_t crc = 0;
  for (size_t index = 0; index < bytes; ++index) {
    crc = static_cast<uint8_t>(crc ^ at[index]);
    for (int bit = 0; bit < 8; ++bit) {
      crc = static_cast<uint8_t>((crc & 0x80) != 0 ? (crc << 1) ^ 0x07
                                                   : crc << 1);
    }
  }
  return crc;
}

inline uint16_t crc16(const uint8_t* at, size_t bytes) {
  uint16_t crc = 0;
  for (size_t index = 0; index < bytes; ++index) {
    crc = static_cast<uint16_t>(crc ^ (at[index] << 8));
    for (int bit = 0; bit < 8; ++bit) {
      crc = static_cast<uint16_t>((crc & 0x8000) != 0 ? (crc << 1) ^ 0x8005
                                                      : crc << 1);
    }
  }
  return crc;
}

/** 16-bit FLAC. `mask_tag` is the text of its channel-mask tag, if it has one.
 * At most 127 blocks of 4096, which one byte of frame number counts. */
inline std::vector<uint8_t> flac(const Channels& channels,
                                 const std::string& mask_tag = {}) {
  constexpr size_t kBlock = 4096;
  const size_t frames = channels[0].size();
  std::vector<uint8_t> out;
  put(out, "fLaC");
  out.push_back(mask_tag.empty() ? 0x80 : 0x00);
  put_be(out, 34, 3);
  put_be(out, kBlock, 2);
  put_be(out, kBlock, 2);
  put_be(out, 0, 6);
  // 20 bits of rate, 3 of channels less one, 5 of bits less one, 36 of length.
  put_be(out,
         (static_cast<uint64_t>(kRate) << 44) |
             (static_cast<uint64_t>(channels.size() - 1) << 41) |
             (static_cast<uint64_t>(15) << 36) | static_cast<uint64_t>(frames),
         8);
  put_be(out, 0, 8);
  put_be(out, 0, 8);
  if (!mask_tag.empty()) {
    const std::string comment = "WAVEFORMATEXTENSIBLE_CHANNEL_MASK=" + mask_tag;
    out.push_back(0x84);
    put_be(out, 4 + 4 + 4 + comment.size(), 3);
    put_le(out, 0, 4);
    put_le(out, 1, 4);
    put_le(out, comment.size(), 4);
    put(out, comment.c_str());
  }
  uint8_t number = 0;
  for (size_t from = 0; from < frames; from += kBlock) {
    const size_t span = frames - from < kBlock ? frames - from : kBlock;
    const size_t start = out.size();
    put_be(out, 0xFFF8, 2);
    out.push_back(0x70);
    out.push_back(static_cast<uint8_t>(((channels.size() - 1) << 4) | 0x08));
    out.push_back(number++);
    put_be(out, span - 1, 2);
    out.push_back(crc8(out.data() + start, out.size() - start));
    for (const auto& channel : channels) {
      out.push_back(0x02);
      for (size_t at = 0; at < span; ++at) {
        put_be(out, static_cast<uint16_t>(to_int16(channel[from + at])), 2);
      }
    }
    put_be(out, crc16(out.data() + start, out.size() - start), 2);
  }
  return out;
}

}  // namespace song_files

#endif /* FLUIDEQ_SONG_FILES_H */
