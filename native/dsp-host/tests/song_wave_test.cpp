/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A song's columns: what is loud where, at any length, a lane a channel.
 */
#include "../src/song_wave.h"

#include "song_files.h"

#include <limits>

namespace {

using feq_host::SongWaveHeader;
using song_files::Channels;
using song_files::check;
using song_files::kRate;

constexpr double kPi = 3.14159265358979323846;

struct Wave {
  SongWaveHeader header{};
  std::vector<uint8_t> values;

  bool is_whole() const {
    return header.magic == feq_host::kSongWaveMagic &&
           values.size() ==
               static_cast<size_t>(header.lanes) * 2 * header.columns;
  }
  double value(uint32_t lane, uint32_t part, double seconds) const {
    const auto column = static_cast<uint32_t>(seconds * header.sample_rate /
                                              header.column_frames);
    return values[(static_cast<size_t>(lane) * 2 + part) * header.columns +
                  column] /
           255.0;
  }
  double peak(uint32_t lane, double seconds) const {
    return value(lane, 0, seconds);
  }
  double rms(uint32_t lane, double seconds) const {
    return value(lane, 1, seconds);
  }
};

Wave read(const std::string& path) {
  const std::vector<uint8_t> bytes = feq_host::read_song_wave(path.c_str());
  Wave wave;
  if (bytes.size() >= sizeof(wave.header)) {
    std::memcpy(&wave.header, bytes.data(), sizeof(wave.header));
    wave.values.assign(bytes.begin() + sizeof(wave.header), bytes.end());
  }
  return wave;
}

/** Silence, and a 1 kHz tone between two moments. */
std::vector<float> passage(double seconds, double from, double to,
                           double level) {
  std::vector<float> samples(static_cast<size_t>(seconds * kRate));
  for (size_t at = 0; at < samples.size(); ++at) {
    const double now = static_cast<double>(at) / kRate;
    if (now >= from && now < to) {
      samples[at] =
          static_cast<float>(level * std::sin(2.0 * kPi * 1000.0 * now));
    }
  }
  return samples;
}

/** Within a step of a byte, and what a tone's top falls between samples. */
bool about(double value, double wanted) {
  return std::fabs(value - wanted) < 0.006;
}

}  // namespace

int main() {
  const song_files::Folder folder("fluideq-song-wave-test");

  std::printf("a stereo song\n");
  for (const double seconds : {10.0, 47.0}) {
    // The left has a passage in the middle; the right never plays.
    const double from = seconds * 0.4;
    const double to = seconds * 0.6;
    const Channels song = {passage(seconds, from, to, 0.5),
                           passage(seconds, 0, 0, 0)};
    const Wave wave = read(folder.write("song.wav", song_files::wav(song, 3)));
    const std::string what = std::to_string(static_cast<int>(seconds)) + " s";
    check(wave.is_whole() && wave.header.lanes == 1, what + ": one lane");
    if (!wave.is_whole()) {
      continue;
    }
    check(wave.header.columns > feq_host::kSongWaveMostColumns / 2 &&
              wave.header.columns <= feq_host::kSongWaveMostColumns,
          what + ": " + std::to_string(wave.header.columns) + " columns");
    check(wave.header.frames == song[0].size() &&
              wave.header.sample_rate == kRate,
          what + ": every frame of it, at its own rate");
    check(wave.peak(0, from - 0.2) == 0.0 && wave.peak(0, to + 0.2) == 0.0,
          what + ": nothing before the passage nor after it");
    const double middle = seconds / 2;
    // Half of the power is the silent right's.
    check(about(wave.peak(0, middle), 0.5) && about(wave.rms(0, middle), 0.25),
          what + ": its peak and its RMS in the passage");
  }

  std::printf("a song in six channels\n");
  {
    Channels song;
    for (int channel = 0; channel < 6; ++channel) {
      song.push_back(passage(8, 0, 8, 0.1 * (channel + 1)));
    }
    const Wave wave = read(folder.write("six.wav", song_files::wav(song, 0x3F)));
    check(wave.is_whole() && wave.header.lanes == 7,
          "what is heard, and a lane for each");
    bool ok = wave.is_whole();
    for (uint32_t lane = 1; ok && lane <= 6; ++lane) {
      ok = wave.header.speakers[lane - 1] == 1u << (lane - 1) &&
           about(wave.peak(lane, 4), 0.1 * lane);
    }
    check(ok, "each lane its own channel's, with its speaker");
    // L 0.1, C 0.3 and Ls 0.5 on the left; R 0.2, C and Rs 0.6 on the right.
    const double part = std::sqrt(0.5);
    const double right = 0.2 + part * 0.3 + part * 0.6;
    check(ok && about(wave.peak(0, 4), right),
          "the first is the fold, at the level it is played");
    const Wave plain =
        read(folder.write("plain.wav", song_files::wav(song, 0)));
    check(plain.is_whole() && plain.header.lanes == 1,
          "no lanes for a file that does not name its speakers");
  }

  std::printf("Vorbis keeps its centre second\n");
  {
    const SourceLayout layout = vorbis_layout(6);
    const ChannelMap map(layout, 2);
    float left[6];
    float right[6];
    float* out[2] = {left, right};
    // One frame a channel, each with that channel alone at 1.
    map.write(out, 0, 6, [](uint32_t frame, uint32_t channel) {
      return frame == channel ? 1.0f : 0.0f;
    });
    check(left[1] == right[1] && left[1] > 0.2f && left[2] == 0.0f &&
              right[2] > 0.4f && left[5] == 0.0f && right[5] == 0.0f,
          "the second channel in both ears, the third in the right, no LFE");
  }

  std::printf("any length in the same room\n");
  {
    feq_host::SongWaveColumns columns(1);
    bool ok = true;
    uint64_t frames = 0;
    for (int part = 0; part < 9000; ++part) {
      columns.add(4099, [](uint32_t, uint32_t, float& peak, double& power) {
        peak = 0.5f;
        power = 0.25;
      });
      frames += 4099;
      ok = ok && columns.count() <= feq_host::kSongWaveMostColumns;
    }
    ok = ok && columns.frames() == frames &&
         columns.count() > feq_host::kSongWaveMostColumns / 2;
    for (uint32_t column = 0; ok && column < columns.count(); ++column) {
      ok = columns.peak(0, column) == 0.5f &&
           std::fabs(columns.rms(0, column) - 0.5f) < 1e-6f;
    }
    check(ok, "thirteen minutes in " + std::to_string(columns.count()) +
                  " columns, every one at its level, the last included");
  }

  std::printf("files that are no song\n");
  check(feq_host::read_song_wave("no such file.wav").empty(), "a missing one");
  check(feq_host::read_song_wave(
            folder.write("text.mp3", std::vector<uint8_t>(4096, 'x')).c_str())
            .empty(),
        "one that is not sound");
  {
    Channels song = {passage(2, 0, 2, 0.5), passage(2, 0, 2, 0.5)};
    song[0][kRate] = std::numeric_limits<float>::quiet_NaN();
    song[1][kRate + 1] = std::numeric_limits<float>::infinity();
    const Wave wave =
        read(folder.write("broken.wav", song_files::wav(song, 3)));
    check(wave.is_whole() && about(wave.peak(0, 1.0), 0.5) &&
              about(wave.rms(0, 1.0), std::sqrt(0.125)),
          "a sample that is not a number is not drawn");
  }
  return song_files::finish();
}
