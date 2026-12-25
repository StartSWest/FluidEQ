/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A 5.1 output through the Mac engine, from the app's files to the speakers
 * (issue 110).
 *
 * `speakers_test.cpp` holds which channel is which. This holds what the
 * engine makes of them: with the Room off each speaker plays its own channel,
 * equalised; with it on each is heard from its own side; the status says what
 * is coming in; and a film that starts after a song on the same output is
 * neither a hole in the sound nor a click.
 */
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <string>
#include <utility>
#include <vector>

#include "dsp_chain.h"
#include "dsp_chain_fixture.h"
#include "engine.h"
#include "posix_path.h"
#include "speaker_layout.h"
#include "test_configuration.h"

using fluideq_engine_test::kExciterEnabled;
using fluideq_engine_test::kPi;
using fluideq_engine_test::kRoomEnabled;
using fluideq_engine_test::reference_values;
using fluideq_engine_test::report;
using fluideq_mac::Engine;
using fluideq_mac::EngineFormat;
using fluideq_mac::speaker_layout;
using fluideq_mac::SpeakerLayout;
using fluideq_mac_test::Configuration;

namespace {

/** The Room's upmix, after its bass management: the wire's own order. */
constexpr size_t kMusicUpmix = kRoomEnabled + 25;

constexpr uint32_t kRate = 48000;
constexpr uint32_t kBlock = 480;
constexpr double kTone = 1000.0;
constexpr float kLevel = 0.1f;

/** Which of the engine's channels a speaker is, in 5.1. */
enum Speaker { kLeft, kRight, kCentre, kSub, kSideLeft, kSideRight };

const SpeakerLayout kFiveOne = speaker_layout(
    {kAudioChannelLabel_Left, kAudioChannelLabel_Right,
     kAudioChannelLabel_Center, kAudioChannelLabel_LFEScreen,
     kAudioChannelLabel_LeftSurround, kAudioChannelLabel_RightSurround});

/** An output of its own for every case: what one learns is not another's. */
struct Output {
  std::string id;
  fluideq_engine::Endpoint endpoint;
};
Output next_output() {
  static int made = 0;
  char id[37];
  std::snprintf(id, sizeof(id), "aaaaaaaa-1111-2222-3333-4444555566%02x",
                static_cast<unsigned>(++made));
  std::string upper = id;
  std::transform(upper.begin(), upper.end(), upper.begin(), [](char c) {
    return c >= 'a' && c <= 'f' ? static_cast<char>(c - 'a' + 'A') : c;
  });
  return {id, {fluideq_engine::wide_path("{" + upper + "}"), L"5.1"}};
}

/** A head that hears each side louder on that side, and nothing else. */
std::string head() {
  std::string text =
      "# FluidEQ room head v1 medium\nrate 48000 directions 24 taps 8\n";
  for (int direction = 0; direction < 24; ++direction) {
    const double side = 0.4 * std::sin(direction * 15.0 * kPi / 180.0);
    text += std::to_string(0.5 - side) + " 0 0 0 0 0 0 0 " +
            std::to_string(0.5 + side) + " 0 0 0 0 0 0 0\n";
  }
  return text;
}

std::vector<double> rack(bool room, bool upmix = false) {
  std::vector<double> values = reference_values();
  values[kExciterEnabled] = 0.0;  // harmonics of its own on the tone
  values[kRoomEnabled] = room ? 1.0 : 0.0;
  values[kMusicUpmix] = upmix ? 1.0 : 0.0;
  FeqChainSettings asked{};
  CHECK(fluideq_engine::decode_dsp_chain(values, &asked));
  CHECK((asked.room.enabled != 0) == room);
  CHECK((asked.room.music_upmix != 0) == upmix);
  return values;
}

void configure(const Configuration& config, const Output& output,
               const std::vector<double>& values) {
  config.write(
      "fluideq-dsp-" + output.id + ".txt",
      fluideq_engine_test::dsp_file(fluideq_engine_test::join(values)));
  config.write("fluideq-room-head-" + output.id + ".txt", head());
}

EngineFormat format(bool surround_playing,
                    const SpeakerLayout& layout = kFiveOne) {
  return {kRate, kBlock, layout, surround_playing};
}

/** The tone on the channels of `on`, for `blocks`, from `at` on. */
class Player {
 public:
  Player(Engine& engine, std::vector<uint32_t> on,
         uint32_t channels = kFiveOne.channels)
      : engine_(engine),
        on_(std::move(on)),
        rows_(channels, std::vector<float>(kBlock)) {
    for (std::vector<float>& row : rows_) {
      planar_.push_back(row.data());
    }
  }

  /** What each channel played; `heard`, if given, takes the left's samples. */
  std::vector<double> play(uint32_t blocks,
                           std::vector<float>* heard = nullptr) {
    std::vector<double> energy(rows_.size(), 0.0);
    for (uint32_t block = 0; block < blocks; ++block) {
      for (std::vector<float>& row : rows_) {
        std::fill(row.begin(), row.end(), 0.0f);
      }
      for (uint32_t frame = 0; frame < kBlock; ++frame, ++at_) {
        const auto tone = static_cast<float>(
            kLevel * std::sin(2.0 * kPi * kTone * at_ / kRate));
        for (const uint32_t channel : on_) {
          rows_[channel][frame] = tone;
        }
      }
      engine_.process(planar_.data(), kBlock);
      for (size_t channel = 0; channel < rows_.size(); ++channel) {
        for (const float value : rows_[channel]) {
          energy[channel] += static_cast<double>(value) * value;
        }
      }
      if (heard != nullptr) {
        heard->insert(heard->end(), rows_[0].begin(), rows_[0].end());
      }
    }
    for (double& one : energy) {
      one = 10.0 * std::log10(std::max(one / (blocks * kBlock), 1e-20));
    }
    return energy;
  }

 private:
  Engine& engine_;
  std::vector<uint32_t> on_;
  std::vector<std::vector<float>> rows_;
  std::vector<float*> planar_;
  uint64_t at_ = 0;
};

constexpr uint32_t kSettle = 100;  // a second, past every filter's start
constexpr uint32_t kMeasure = 50;
const double kToneDb = 20.0 * std::log10(kLevel / std::sqrt(2.0));

void with_the_room_off_each_speaker_plays_its_own_channel() {
  std::printf("the Room off: every speaker its own channel, equalised\n");
  for (uint32_t channel = 0; channel < kFiveOne.channels; ++channel) {
    Configuration config;
    const Output output = next_output();
    configure(config, output, rack(false));
    config.write("config.txt",
                 "Device: all\nFilter: ON PK Fc 1000 Hz Gain -6 dB Q 1\n");
    Engine engine(fluideq_engine::wide_path(config.root.string()), nullptr);
    CHECK(engine.reload(output.endpoint, format(true)).processing);
    CHECK(engine.facts().room == "off");
    Player player(engine, {channel});
    player.play(kSettle);
    const std::vector<double> heard = player.play(kMeasure);
    for (uint32_t other = 0; other < kFiveOne.channels; ++other) {
      if (other == channel) {
        CHECK(std::abs(heard[other] - (kToneDb - 6.0)) < 0.5);
      } else {
        CHECK(heard[other] < -110.0);
      }
    }
  }
}

/** The two ears for a tone from one speaker, in dB. */
std::pair<double, double> ears(uint32_t channel) {
  Configuration config;
  const Output output = next_output();
  configure(config, output, rack(true));
  Engine engine(fluideq_engine::wide_path(config.root.string()), nullptr);
  engine.reload(output.endpoint, format(true));
  CHECK(engine.facts().room == "5.1");
  Player player(engine, {channel});
  player.play(kSettle);
  const std::vector<double> heard = player.play(kMeasure);
  // Folded onto the two ears: nothing is left on the other speakers.
  for (size_t other = 2; other < heard.size(); ++other) {
    CHECK(heard[other] < -110.0);
  }
  std::printf("  channel %u: %.1f dB left, %.1f dB right\n", channel, heard[0],
              heard[1]);
  return {heard[0], heard[1]};
}

void with_the_room_on_each_speaker_is_heard_from_its_side() {
  std::printf("the Room on: every speaker from where it stands\n");
  const auto left = ears(kLeft);
  const auto right = ears(kRight);
  const auto centre = ears(kCentre);
  const auto side_left = ears(kSideLeft);
  const auto side_right = ears(kSideRight);
  CHECK(left.first > left.second + 3.0);
  CHECK(right.second > right.first + 3.0);
  CHECK(centre.first > -60.0 && std::abs(centre.first - centre.second) < 0.5);
  // Further round than the front, so further to its side.
  CHECK(side_left.first - side_left.second >
        left.first - left.second + 3.0);
  CHECK(side_right.second - side_right.first >
        right.second - right.first + 3.0);
}

void the_status_says_what_is_coming_in() {
  std::printf("the status: 5.1, stereo in front, stereo spread, off\n");
  Configuration config;
  const Output output = next_output();
  configure(config, output, rack(true));
  Engine engine(fluideq_engine::wide_path(config.root.string()), nullptr);
  // A song on a 5.1 output, then a film, then a song again.
  CHECK(engine.reload(output.endpoint, format(false)).rebuilt);
  CHECK(engine.facts().room == "front-stage");
  CHECK(!engine.reload(output.endpoint, format(false)).rebuilt);
  CHECK(engine.reload(output.endpoint, format(true)).rebuilt);
  CHECK(engine.facts().room == "5.1");
  CHECK(engine.reload(output.endpoint, format(false)).rebuilt);
  CHECK(engine.facts().room == "front-stage");
  // Spread round the room is stereo's alone.
  configure(config, output, rack(true, true));
  engine.reload(output.endpoint, format(false));
  CHECK(engine.facts().room == "music");
  engine.reload(output.endpoint, format(true));
  CHECK(engine.facts().room == "5.1");
  // 5.1 in the eight channels an HDMI output has.
  engine.release_all();
  const SpeakerLayout hdmi = speaker_layout(
      {kAudioChannelLabel_Left, kAudioChannelLabel_Right,
       kAudioChannelLabel_Center, kAudioChannelLabel_LFEScreen,
       kAudioChannelLabel_LeftSurround, kAudioChannelLabel_RightSurround,
       kAudioChannelLabel_Unused, kAudioChannelLabel_Unused});
  engine.reload(output.endpoint, format(true, hdmi));
  CHECK(engine.facts().room == "5.1");
  // An output of two channels, as it always was.
  engine.release_all();
  engine.reload(output.endpoint, {kRate, kBlock});
  CHECK(engine.facts().room == "music");
  // With the Room off nothing is spread or folded, so a film starting is no
  // reason to build anything.
  engine.release_all();
  configure(config, output, rack(false));
  CHECK(engine.reload(output.endpoint, format(false)).rebuilt);
  CHECK(engine.facts().room == "off");
  CHECK(!engine.reload(output.endpoint, format(true)).rebuilt);
}

void a_film_starting_after_a_song_leaves_no_hole() {
  std::printf("a film starting after a song, and ending\n");
  for (const bool surround_after : {true, false}) {
    // One engine is told the sound changed kind and one is not. The front
    // pair is heard the same either way, so they should not come apart.
    std::vector<float> switched, unbroken;
    for (std::vector<float>* const heard : {&switched, &unbroken}) {
      Configuration config;
      const Output output = next_output();
      configure(config, output, rack(true));
      Engine engine(fluideq_engine::wide_path(config.root.string()), nullptr);
      engine.reload(output.endpoint, format(!surround_after));
      Player player(engine, {kLeft, kRight});
      player.play(kSettle);
      if (heard == &switched) {
        CHECK(engine.reload(output.endpoint, format(surround_after)).rebuilt);
      }
      player.play(kSettle, heard);
      // The graphs crossed over from are let go of once they have crossed.
      engine.reload(output.endpoint,
                    format(heard == &switched ? surround_after
                                              : !surround_after));
    }
    double apart = 0.0;
    double loudest = 0.0;
    for (size_t at = 0; at < unbroken.size(); ++at) {
      apart = std::max(
          apart, std::abs(static_cast<double>(switched[at]) - unbroken[at]));
      loudest = std::max(loudest, std::abs(static_cast<double>(unbroken[at])));
    }
    std::printf("  to %s: %.6f apart, of %.3f playing\n",
                surround_after ? "5.1" : "stereo", apart, loudest);
    CHECK(loudest > 0.02);
    CHECK(apart < loudest / 100);
  }
}

}  // namespace

int main() {
  std::printf("a 5.1 output through the engine\n\n");
  with_the_room_off_each_speaker_plays_its_own_channel();
  with_the_room_on_each_speaker_is_heard_from_its_side();
  the_status_says_what_is_coming_in();
  a_film_starting_after_a_song_leaves_no_hole();
  return report();
}
