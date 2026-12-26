/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A song measured by the process of its own is measured as it is played.
 *
 * Every wide song here stands beside the same music in stereo, which is its
 * fold written to a file of two channels: the two have to read the same.
 */
#include "../src/decoders/any_decoder.h"
#include "../src/song_level.h"

#include "song_files.h"

#include <algorithm>

namespace {

using feq_host::SongLevel;
using feq_host::read_song_level;
using song_files::Channels;
using song_files::check;
using song_files::kRate;

constexpr double kPi = 3.14159265358979323846;
constexpr uint32_t kFiveOne = 0x3F;
constexpr uint32_t kSevenOne = 0x63F;
const double kFiveOneMost = 1.0 + 2.0 * std::sqrt(0.5);

std::vector<float> tone(double hertz, double level, double seconds) {
  std::vector<float> samples(static_cast<size_t>(seconds * kRate));
  for (size_t at = 0; at < samples.size(); ++at) {
    samples[at] = static_cast<float>(
        level * std::sin(2.0 * kPi * hertz * static_cast<double>(at) / kRate));
  }
  return samples;
}

Channels fold_of(const Channels& song, uint32_t mask) {
  const auto count = static_cast<uint32_t>(song.size());
  const ChannelMap map(layout_from_mask(count, mask), 2);
  Channels sides(2, std::vector<float>(song[0].size()));
  float* out[2] = {sides[0].data(), sides[1].data()};
  map.write(out, 0, static_cast<uint32_t>(song[0].size()),
            [&](uint32_t frame, uint32_t channel) {
              return song[channel][frame];
            });
  return sides;
}

bool near_to(double value, double wanted, double off_by = 1e-9) {
  return std::fabs(value - wanted) <= off_by;
}

/** The loudness of a song `trim_db` under another, and its peak. */
bool reads(const SongLevel& level, const SongLevel& other, double trim_db) {
  return near_to(level.integrated_lufs, other.integrated_lufs + trim_db) &&
         near_to(level.max_short_term_lufs,
                 other.max_short_term_lufs + trim_db) &&
         near_to(level.true_peak_dbtp, other.true_peak_dbtp + trim_db) &&
         level.lead_in_ms == other.lead_in_ms && level.end_ms == other.end_ms;
}

/** The loudest sample the player's decoder gives, told what was measured. */
float loudest_played(const std::string& path, double trim_db) {
  const FeqFileToOpen next{trim_db};
  const FeqDecoderOps ops = feq_decoder_ops(&next);
  FeqDecoderInfo info{};
  info.channels = 2;
  void* handle = ops.open(ops.user, path.c_str(), &info);
  if (handle == nullptr) {
    return -1.0f;
  }
  std::vector<float> left(4096);
  std::vector<float> right(4096);
  float* planes[2] = {left.data(), right.data()};
  float most = 0.0f;
  while (const uint32_t got = ops.read(ops.user, handle, planes, 4096)) {
    for (uint32_t frame = 0; frame < got; ++frame) {
      most = std::max({most, std::fabs(left[frame]), std::fabs(right[frame])});
    }
  }
  ops.close(ops.user, handle);
  return most;
}

}  // namespace

int main() {
  const song_files::Folder folder("fluideq-song-level-test");
  const auto level_of = [&](const char* name, const Channels& song,
                            uint32_t mask) {
    return read_song_level(
        folder.write(name, song_files::wav(song, mask)).c_str());
  };

  std::printf("a wide song that fits\n");
  {
    Channels song;
    for (int channel = 0; channel < 8; ++channel) {
      song.push_back(tone(300.0 + 170.0 * channel, 0.1, 5));
    }
    const auto wide = level_of("wide.wav", song, kSevenOne);
    const auto stereo =
        level_of("stereo.wav", fold_of(song, kSevenOne), 0x3);
    check(wide && stereo && reads(*wide, *stereo, 0.0),
          "7.1 reads as the same music in stereo");
    check(wide && wide->fold_trim_db == 0.0, "nothing is taken off it");
    // The control: the channels are heard, or two of them would do.
    const auto front = level_of("front.wav", {song[0], song[1]}, 0x3);
    check(wide && front &&
              wide->integrated_lufs > front->integrated_lufs + 2.0,
          "louder than its front pair alone");
  }

  std::printf("one that does not\n");
  {
    // 0.6 in step is 1.45 on each side.
    const Channels song(6, tone(500, 0.6, 5));
    const std::string path =
        folder.write("over.wav", song_files::wav(song, kFiveOne));
    const auto wide = read_song_level(path.c_str());
    const auto stereo = level_of("over2.wav", fold_of(song, kFiveOne), 0x3);
    const double over = 20.0 * std::log10(0.6 * kFiveOneMost);
    check(wide && near_to(wide->fold_trim_db, -over, 0.05),
          "is taken down by what it goes over");
    check(wide && stereo && reads(*wide, *stereo, wide->fold_trim_db),
          "and measured as it then plays");
    check(wide && near_to(wide->true_peak_dbtp, 0.0),
          "at full scale, where its loudest peak is");
    const float most =
        wide ? loudest_played(path, wide->fold_trim_db) : -1.0f;
    check(most <= 1.0f && most > 0.98f, "which is what the player plays");
  }

  std::printf("one and two channels, and a layout nobody stated\n");
  {
    const std::vector<float> samples = tone(1000, 0.25, 5);
    const auto pair = level_of("pair.wav", {samples, samples}, 0x3);
    const auto single = level_of("single.wav", {samples}, 0x4);
    // A 1 kHz sine at -12.04 dBFS on two channels, and on one.
    check(pair && near_to(pair->integrated_lufs, -12.04, 0.05),
          "a stereo tone is at its level");
    check(single && near_to(single->integrated_lufs, -15.05, 0.05),
          "a mono one is measured once");
    const auto unnamed = level_of("unnamed.wav", Channels(6, samples), 0);
    check(unnamed && pair && reads(*unnamed, *pair, 0.0) &&
              unnamed->fold_trim_db == 0.0,
          "six channels with no names are the first two, as they are played");
  }

  std::printf("where the music is\n");
  {
    std::vector<float> samples(static_cast<size_t>(kRate) * 6);
    const std::vector<float> music = tone(440, 0.5, 3);
    std::copy(music.begin(), music.end(),
              samples.begin() + static_cast<size_t>(kRate) * 1);
    // A click in the silence after it is not music.
    samples[static_cast<size_t>(kRate) * 5] = 1.0f;
    const auto level = level_of("edges.wav", Channels(6, samples), kFiveOne);
    check(level && level->lead_in_ms == 1000.0 && level->end_ms == 4000.0,
          "from the first second to the fourth of six");
    const auto silent = level_of(
        "silent.wav", Channels(6, std::vector<float>(kRate)), kFiveOne);
    check(silent && silent->lead_in_ms == 0.0 && silent->end_ms == 1000.0 &&
              silent->integrated_lufs == -120.0 &&
              silent->true_peak_dbtp == -120.0,
          "all of a silent one, at the floor of the scale");
  }

  std::printf("what is written, and read by trackLevelReader.test.ts\n");
  check(feq_host::song_level_json(
            SongLevel{-18.25, -0.5, -15.125, -1.5, 1000.0, 180000.0}) ==
            "{\"integratedLufs\":-18.25,\"truePeakDbtp\":-0.5,"
            "\"maxShortTermLufs\":-15.125,\"foldTrimDb\":-1.5,"
            "\"leadInMs\":1000,\"endMs\":180000}\n",
        "one object, its numbers as they are");

  std::printf("files that are no song\n");
  check(!read_song_level("no such file.wav"), "a missing one");
  check(!read_song_level(
            folder.write("text.mp3", std::vector<uint8_t>(4096, 'x')).c_str()),
        "one that is not sound");
  return song_files::finish();
}
