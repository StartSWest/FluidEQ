/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A song's own channels are read one by one, and shown when they are heard.
 *
 * Every channel holds a value of its own that no other has, and all of them
 * change half way, so that a reading says which channel it is of and which
 * half of the song. The files go through the player itself: its read-ahead is
 * what a reading has to be held back for, and beside "not before it is heard"
 * is the same second asked for early, which the decoder already had.
 */
#include "../src/decoders/any_decoder.h"
#include "../src/decoders/channel_levels.h"
#include "../src/decoders/media_decoder.h"

#include "song_files.h"

#include <algorithm>
#include <memory>

namespace {

using song_files::Channels;
using song_files::check;
using song_files::kRate;

constexpr uint32_t kFiveOne = 0x3F;
constexpr uint32_t kBlock = 480;
constexpr double kChange = 1.5;
constexpr double kLength = 4.0;

/** FL FR FC LFE BL BR, each on its own, in the first half and the second. */
const std::vector<float> kFirst = {0.50f, 0.40f, 0.80f, 0.20f, 0.10f, 0.05f};
const std::vector<float> kThen = {0.05f, 0.10f, 0.20f, 0.80f, 0.40f, 0.50f};

Channels song_of(size_t count) {
  Channels song(count, std::vector<float>(static_cast<size_t>(kLength * kRate)));
  for (size_t channel = 0; channel < count; ++channel) {
    for (size_t frame = 0; frame < song[channel].size(); ++frame) {
      const auto& half = frame < kChange * kRate ? kFirst : kThen;
      // Its sign turns every frame: a level is not of one side of zero.
      song[channel][frame] =
          frame % 2 == 0 ? half[channel] : -half[channel];
    }
  }
  return song;
}

bool is(const ChannelReading& reading, const std::vector<float>& levels) {
  bool same = reading.channels == levels.size();
  for (size_t channel = 0; same && channel < levels.size(); ++channel) {
    same = std::fabs(reading.peak[channel] - levels[channel]) < 1e-3f &&
           std::fabs(reading.rms[channel] - levels[channel]) < 1e-3f;
  }
  return same;
}

/** A song on the player's deck, played a block at a time. */
class Playing {
 public:
  explicit Playing(const std::string& path) {
    next_.channels = &levels;
    const FeqDecoderOps ops = feq_decoder_ops(&next_);
    player_ = feq_player_create(kRate, 2, kBlock, kRate * 2, &ops);
    loaded = feq_player_load(player_, 0, path.c_str()) != 0;
    feq_player_select(player_, 0);
    feq_player_set_playing(player_, 1);
    feq_player_pump(player_);
  }
  ~Playing() { feq_player_destroy(player_); }
  Playing(const Playing&) = delete;
  Playing& operator=(const Playing&) = delete;

  double seconds() const { return feq_player_position_seconds(player_, 0); }

  void play_until(double until) {
    std::vector<float> left(kBlock);
    std::vector<float> right(kBlock);
    float* planes[2] = {left.data(), right.data()};
    while (seconds() < until && feq_player_deck_state(player_, 0) ==
                                    FEQ_DECK_READY) {
      feq_player_render(player_, planes, kBlock);
      feq_player_pump(player_);
    }
  }

  void seek(double to) {
    feq_player_seek(player_, 0, to);
    feq_player_pump(player_);
  }

  bool loaded = false;
  std::shared_ptr<ChannelLevels> levels;

 private:
  FeqFileToOpen next_;
  FeqPlayer* player_ = nullptr;
};

void through_the_player(const std::string& path, const std::string& what) {
  std::printf("%s\n", what.c_str());
  Playing song(path);
  check(song.loaded && song.levels != nullptr, "hands over its levels");
  if (song.levels == nullptr) {
    return;
  }
  check(song.levels->channels() == 6 &&
            song.levels->speakers()[2] == FEQ_SPEAKER_FRONT_CENTER &&
            song.levels->speakers()[3] == FEQ_SPEAKER_LFE,
        "with the speaker of each");

  ChannelReading reading;
  song.play_until(1.0);
  check(song.levels->read(song.seconds(), &reading) && is(reading, kFirst),
        "each channel at its own level");
  check(!song.levels->read(song.seconds(), &reading),
        "a playhead that stands still has nothing new");
  song.play_until(kChange - 0.05);
  check(song.levels->read(song.seconds(), &reading) && is(reading, kFirst),
        "the second half is not shown before it is heard");
  song.play_until(kChange + 0.3);
  check(song.levels->read(song.seconds(), &reading) && is(reading, kThen),
        "and is once it is");

  song.seek(0.5);
  check(!song.levels->read(0.5, &reading), "a seek drops what was read ahead");
  song.play_until(0.9);
  check(song.levels->read(song.seconds(), &reading) && is(reading, kFirst),
        "and is read from where it lands");
}

/** The control of "not before it is heard": the decoder had it all along. */
void ahead(const std::string& path) {
  std::printf("the read-ahead\n");
  Playing song(path);
  ChannelReading reading;
  check(song.seconds() < 0.01 && song.levels != nullptr &&
            song.levels->read(kChange + 0.3, &reading) && is(reading, kThen),
        "the second half is there before a block has been played");
}

/** Media Foundation hands its samples over in pieces of any length. */
void in_pieces() {
  std::printf("in pieces\n");
  const Channels song = song_of(6);
  std::array<uint32_t, kMostMeteredChannels> speakers{};
  ChannelLevels whole(6, speakers, kRate);
  ChannelLevels pieces(6, speakers, kRate);
  const auto frames = static_cast<uint32_t>(2.0 * kRate);
  whole.add(frames, [&](uint32_t frame, uint32_t channel) {
    return song[channel][frame];
  });
  uint32_t at = 0;
  uint32_t size = 1;
  while (at < frames) {
    const uint32_t span = std::min(size, frames - at);
    pieces.add(span, [&](uint32_t frame, uint32_t channel) {
      return song[channel][at + frame];
    });
    at += span;
    size = size % 1499 + 7;
  }
  bool same = true;
  uint32_t readings = 0;
  for (double when = 0.05; when < 2.0; when += 0.037) {
    ChannelReading one;
    ChannelReading other;
    const bool here = whole.read(when, &one);
    same = same && here == pieces.read(when, &other) &&
           one.peak == other.peak && one.rms == other.rms;
    readings += here ? 1 : 0;
  }
  check(same && readings > 50, "the same readings as in one piece");
}

/** RMS is what it is called, on something whose peak is not its RMS. */
void a_sine() {
  std::printf("a sine\n");
  ChannelLevels levels(1, {}, kRate);
  levels.add(kRate, [](uint32_t frame, uint32_t /*channel*/) {
    return 0.5 * std::sin(2.0 * 3.14159265358979 * 1000.0 * frame / kRate);
  });
  ChannelReading reading;
  check(levels.read(0.9, &reading) &&
            std::fabs(reading.peak[0] - 0.5f) < 0.002f &&
            std::fabs(reading.rms[0] - 0.353553f) < 0.001f,
        "peaks at 0.5 and has an RMS of 0.354");
}

void nobody_else(const song_files::Folder& folder) {
  std::printf("what has no channels to show\n");
  Channels pair = song_of(6);
  pair.resize(2);
  const Playing stereo(folder.write("stereo.wav", song_files::wav(pair, 0x3)));
  check(stereo.loaded && stereo.levels == nullptr, "a stereo song");
  const Playing unnamed(
      folder.write("unnamed.wav", song_files::wav(song_of(6), 0)));
  check(unnamed.loaded && unnamed.levels == nullptr,
        "six channels whose file does not say which they are");
  const Playing missing((folder.write("not.wav", {1, 2, 3})));
  check(!missing.loaded && missing.levels == nullptr,
        "a file that will not open");
}

}  // namespace

int main() {
  const song_files::Folder folder("fluideq-channel-levels-test");
  const Channels song = song_of(6);
  const std::string wav =
      folder.write("song.wav", song_files::wav(song, kFiveOne));
  through_the_player(wav, "a 5.1 WAV");
  through_the_player(folder.write("song.flac", song_files::flac(song)),
                     "a 5.1 FLAC");
  ahead(wav);
  in_pieces();
  a_sine();
  nobody_else(folder);
#ifdef _WIN32
  std::printf("by Windows' own decoder\n");
  const FeqDecoderOps media = feq_media_decoder_ops();
  FeqDecoderInfo info{};
  info.channels = 2;
  void* handle = media.open(media.user, wav.c_str(), &info);
  check(handle != nullptr, "opens it");
  if (handle != nullptr) {
    const SourceLayout layout = feq_media_layout(handle);
    ChannelLevels levels(layout.channels, layout.speakers, info.sample_rate);
    feq_media_watch_channels(handle, &levels);
    std::vector<float> left(kRate);
    std::vector<float> right(kRate);
    float* planes[2] = {left.data(), right.data()};
    media.read(media.user, handle, planes, kRate);
    media.close(media.user, handle);
    ChannelReading reading;
    check(levels.read(0.9, &reading) && is(reading, kFirst),
          "each channel at its own level");
  }
#endif
  return song_files::finish();
}
