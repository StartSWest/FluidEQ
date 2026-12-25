/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * An output's speakers, from macOS's labels to the engine's channels and
 * back to the output (issue 110).
 *
 * The engine once had two channels whatever the output was: a 5.1 film
 * reached it already mixed to stereo, and the Room had a front stage to make
 * of it. What is held here is everything about that which needs no device:
 * which channel is which, that each is read from its own place and played
 * back into it, and that stereo on such an output is still known for stereo.
 */

#include <bit>
#include <cstdint>
#include <cstdio>
#include <vector>

#include "channel_layout.h"
#include "cycle_buffers.h"
#include "speaker_layout.h"
#include "surround_sound.h"
#include "tap_input.h"
#include "tap_output.h"

using fluideq_mac::find_tap;
using fluideq_mac::play;
using fluideq_mac::read_speakers;
using fluideq_mac::speaker_layout;
using fluideq_mac::SpeakerLayout;
using fluideq_mac::stereo_layout;
using fluideq_mac::SurroundSound;
using fluideq_mac_test::Cycle;
using fluideq_mac_test::kFrames;
using fluideq_mac_test::kStale;
using fluideq_mac_test::sample;
using fluideq_mac_test::Stream;

namespace {

constexpr AudioChannelLabel kL = kAudioChannelLabel_Left;
constexpr AudioChannelLabel kR = kAudioChannelLabel_Right;
constexpr AudioChannelLabel kC = kAudioChannelLabel_Center;
constexpr AudioChannelLabel kSub = kAudioChannelLabel_LFEScreen;
constexpr AudioChannelLabel kLs = kAudioChannelLabel_LeftSurround;
constexpr AudioChannelLabel kRs = kAudioChannelLabel_RightSurround;
constexpr AudioChannelLabel kLsd = kAudioChannelLabel_LeftSurroundDirect;
constexpr AudioChannelLabel kRsd = kAudioChannelLabel_RightSurroundDirect;
constexpr AudioChannelLabel kRls = kAudioChannelLabel_RearSurroundLeft;
constexpr AudioChannelLabel kRrs = kAudioChannelLabel_RearSurroundRight;
constexpr AudioChannelLabel kNobody = kAudioChannelLabel_Unknown;
constexpr AudioChannelLabel kUnused = kAudioChannelLabel_Unused;

const std::vector<AudioChannelLabel> kFiveOne = {kL, kR, kC, kSub, kLs, kRs};
const std::vector<AudioChannelLabel> kSevenOne = {kL,  kR,  kC,   kSub,
                                                  kLs, kRs, kRls, kRrs};

/**
 * The label the engine takes each speaker of the Room from, asked of the
 * shared engine itself (`speaker_of_channel`): FL FR C SL SR RL RR, then the
 * subwoofer. What macOS calls it is compared, so a pair crossed over between
 * the two systems' orders shows as the wrong name.
 */
std::vector<AudioChannelLabel> heard_by(
    const std::vector<AudioChannelLabel>& labels) {
  const SpeakerLayout layout = speaker_layout(labels);
  const auto count = static_cast<unsigned short>(layout.channels);
  // Every channel the engine is given is a speaker or the subwoofer: the Room
  // stands aside for a stream with one that is neither.
  CHECK(std::popcount(layout.mask) == static_cast<int>(layout.channels));
  std::vector<AudioChannelLabel> out(8, kNobody);
  for (uint32_t channel = 0; channel < layout.channels; ++channel) {
    const int speaker =
        fluideq_engine::speaker_of_channel(layout.mask, count, channel);
    if (speaker >= 0) {
      out[static_cast<size_t>(speaker)] =
          labels[layout.stream_channel[channel]];
    }
  }
  const int sub = fluideq_engine::lfe_channel_of(layout.mask, count);
  if (sub >= 0) {
    out[7] = labels[layout.stream_channel[static_cast<size_t>(sub)]];
  }
  return out;
}

using Labels = std::vector<AudioChannelLabel>;

void every_speaker_is_the_rooms_own() {
  std::printf("each speaker macOS names is the Room's own, in any order\n");
  const Labels five = {kL, kR, kC, kLs, kRs, kNobody, kNobody, kSub};
  CHECK(heard_by(kFiveOne) == five);
  // Apple's other orders of the same six (MPEG 5.1 B, C and D).
  CHECK(heard_by({kL, kR, kLs, kRs, kC, kSub}) == five);
  CHECK(heard_by({kL, kC, kR, kLs, kRs, kSub}) == five);
  CHECK(heard_by({kC, kL, kR, kLs, kRs, kSub}) == five);
  // Two pairs: the surrounds are at the sides, the rears behind.
  const Labels seven = {kL, kR, kC, kLs, kRs, kRls, kRrs, kSub};
  CHECK(heard_by(kSevenOne) == seven);
  CHECK(heard_by({kL, kR, kC, kSub, kRls, kRrs, kLs, kRs}) == seven);
  // The surrounds are the pair behind where there is a direct one beside.
  CHECK(heard_by({kL, kR, kC, kSub, kLs, kRs, kLsd, kRsd}) ==
        Labels{kL, kR, kC, kLsd, kRsd, kLs, kRs, kSub});
  // One pair is the sides, whichever name it goes by.
  CHECK(heard_by({kL, kR, kC, kSub, kRls, kRrs}) ==
        Labels{kL, kR, kC, kRls, kRrs, kNobody, kNobody, kSub});
  CHECK(heard_by({kL, kR, kLs, kRs}) ==
        Labels{kL, kR, kNobody, kLs, kRs, kNobody, kNobody, kNobody});
}

/** 5.1 on the first six of an output of `channels`. */
Labels wide(size_t channels) {
  Labels labels = kFiveOne;
  labels.resize(channels, kUnused);
  return labels;
}

void outputs_without_speakers_around_are_stereo() {
  std::printf("an output with two speakers is a stereo mix, however wide\n");
  const Labels stereo[] = {
      {},
      {kL, kR},
      {kNobody, kNobody},
      // An interface: two speakers and six outputs that are nobody's.
      {kL, kR, kNobody, kNobody, kNobody, kNobody, kNobody, kNobody},
      {kL, kR, kUnused, kUnused, kUnused, kUnused},
      // 2.1: a subwoofer is no speaker around anybody.
      {kL, kR, kSub},
      // Half a pair, and no front pair at all.
      {kL, kR, kLs},
      {kC, kSub, kLs, kRs},
      // Wider than is taken apart.
      wide(65),
  };
  for (const Labels& labels : stereo) {
    CHECK(speaker_layout(labels) == SpeakerLayout{});
  }
  CHECK(!SpeakerLayout{}.surround() && SpeakerLayout{}.channels == 2);
}

void the_engine_is_given_speakers_and_nothing_else() {
  std::printf("the engine has the speakers alone, however wide the output\n");
  // An HDMI output of eight channels set up as 5.1, and an interface.
  for (const size_t channels : {size_t{8}, size_t{24}, size_t{64}}) {
    const SpeakerLayout layout = speaker_layout(wide(channels));
    CHECK(layout.channels == 6 && layout.width == channels);
    CHECK(layout.passing == channels - 6);
    CHECK(layout.mask == speaker_layout(kFiveOne).mask);
  }
}

/** What each of the engine's channels hears of the last label, in 5.1 order. */
std::vector<float> folded(const Labels& labels) {
  const SpeakerLayout layout = speaker_layout(labels);
  CHECK(layout.passing == 0 && layout.width == layout.channels + 1);
  std::vector<float> heard(layout.channels, 0.0f);
  const SpeakerLayout::Fold& fold = layout.folds[layout.channels];
  CHECK(labels[layout.stream_channel[layout.channels]] == labels.back());
  for (const uint8_t to : fold.to) {
    heard[to] += fold.gain;
  }
  return heard;
}

void a_speaker_the_room_has_not_is_heard_from_its_neighbours() {
  std::printf("a height or a back centre is heard from its neighbours\n");
  constexpr float kEach = 0.70710678f;
  const auto beside = [](const Labels& labels, AudioChannelLabel one) {
    Labels all = labels;
    all.push_back(one);
    return folded(all);
  };
  using Heard = std::vector<float>;
  // The engine's 5.1: left, right, centre, subwoofer, the two sides.
  CHECK(beside(kFiveOne, kAudioChannelLabel_CenterSurround) ==
        Heard{0, 0, 0, 0, kEach, kEach});
  CHECK(beside(kFiveOne, kAudioChannelLabel_LeftCenter) ==
        Heard{kEach, 0, kEach, 0, 0, 0});
  CHECK(beside(kFiveOne, kAudioChannelLabel_VerticalHeightRight) ==
        Heard{0, 1, 0, 0, 0, 0});
  CHECK(beside(kFiveOne, kAudioChannelLabel_LeftTopMiddle) ==
        Heard{0, 0, 0, 0, 1, 0});
  CHECK(beside(kFiveOne, kAudioChannelLabel_LFE2) == Heard{0, 0, 0, 1, 0, 0});
  // And its 7.1: the rears come before the sides.
  CHECK(beside(kSevenOne, kAudioChannelLabel_LeftTopRear) ==
        Heard{0, 0, 0, 0, 1, 0, 0, 0});
  // No centre to lean on: both sides of it.
  CHECK(beside({kL, kR, kLs, kRs}, kAudioChannelLabel_VerticalHeightCenter) ==
        Heard{kEach, kEach, 0, 0});
  // The middle pair of three is heard from the sides, not lost.
  const SpeakerLayout three = speaker_layout(
      {kL, kR, kC, kSub, kLs, kRs, kLsd, kRsd, kRls, kRrs});
  CHECK(three.channels == 8 && three.passing == 0 && three.width == 10);
  CHECK(three.stream_channel[8] == 4 && three.stream_channel[9] == 5);
  CHECK(three.folds[8].to[0] == 6 && three.folds[9].to[0] == 7);
}

/** The layout's rows after one cycle. */
std::vector<std::vector<float>> read(const std::vector<Stream>& streams,
                                     const SpeakerLayout& layout) {
  Cycle input(streams);
  std::vector<std::vector<float>> rows(layout.width,
                                       std::vector<float>(kFrames, kStale));
  std::vector<float*> planar;
  for (std::vector<float>& row : rows) {
    planar.push_back(row.data());
  }
  read_speakers(input.get(), find_tap(input.get(), layout.width), layout,
                kFrames, planar.data());
  return rows;
}

/** Every row holds the stream's own channel for it, `first` into the input. */
bool each_is_its_own(const std::vector<std::vector<float>>& rows,
                     const SpeakerLayout& layout, uint32_t first) {
  for (uint32_t row = 0; row < layout.width; ++row) {
    for (uint32_t frame = 0; frame < kFrames; ++frame) {
      if (rows[row][frame] !=
          sample(first + layout.stream_channel[row], frame)) {
        return false;
      }
    }
  }
  return true;
}

bool silent(const std::vector<std::vector<float>>& rows) {
  for (const std::vector<float>& row : rows) {
    for (const float value : row) {
      if (value != 0.0f) {
        return false;
      }
    }
  }
  return true;
}

void each_channel_is_read_from_its_own_place() {
  std::printf("each speaker is read from its own channel, past any input\n");
  const SpeakerLayout five = speaker_layout(kFiveOne);
  const SpeakerLayout crossed = speaker_layout({kC, kL, kR, kLs, kRs, kSub});
  const SpeakerLayout seven = speaker_layout(kSevenOne);
  CHECK(each_is_its_own(read({{6}}, five), five, 0));
  CHECK(each_is_its_own(read({{6}}, crossed), crossed, 0));
  CHECK(each_is_its_own(read({{8}}, seven), seven, 0));
  // The interface of issue 111, with surround on it.
  CHECK(each_is_its_own(read({{14}, {6}}, five), five, 14));
  CHECK(each_is_its_own(read({{2}, {2}, {2}, {6}}, five), five, 6));
  const SpeakerLayout hdmi = speaker_layout(wide(8));
  CHECK(each_is_its_own(read({{8}}, hdmi), hdmi, 0));
  {
    // A back centre over the two sides, at the power it had.
    Labels labels = kFiveOne;
    labels.push_back(kAudioChannelLabel_CenterSurround);
    const auto rows = read({{7}}, speaker_layout(labels));
    CHECK(rows[4][2] == sample(4, 2) + 0.70710678f * sample(6, 2));
    CHECK(rows[5][2] == sample(5, 2) + 0.70710678f * sample(6, 2));
    CHECK(rows[0][2] == sample(0, 2));
  }

  std::printf("a cycle that is not the output's own is silence\n");
  // The output going back to stereo under the tap: the last six channels are
  // then four of the interface's inputs, and a microphone may be on one.
  CHECK(silent(read({{14}, {2}}, five)));
  CHECK(silent(read({{2}, {2}, {2}}, five)));
  CHECK(silent(read({{2}}, five)));
  CHECK(silent(read({}, five)));
  CHECK(silent(read({{6, false}}, five)));
}

/** What the output plays of a layout's channels, each a value of its own. */
Cycle played(const std::vector<Stream>& streams, const SpeakerLayout& layout,
             uint32_t first_channel) {
  Cycle output(streams);
  std::vector<std::vector<float>> rows(layout.width);
  std::vector<float*> planar;
  for (uint32_t row = 0; row < layout.width; ++row) {
    for (uint32_t frame = 0; frame < kFrames; ++frame) {
      // Named by the stream's channel it came from, a thousand up from what
      // the output's buffers were left holding.
      rows[row].push_back(1000.0f + sample(layout.stream_channel[row], frame));
    }
    planar.push_back(rows[row].data());
  }
  play(output.get(), planar.data(), kFrames, layout, first_channel);
  return output;
}

/** `wanted[n]` is the tap's channel heard on the output's n, or -1. */
bool plays(const Cycle& output, const std::vector<int>& wanted) {
  for (uint32_t channel = 0; channel < wanted.size(); ++channel) {
    for (uint32_t frame = 0; frame < kFrames; ++frame) {
      const float expected =
          wanted[channel] < 0
              ? 0.0f
              : 1000.0f +
                    sample(static_cast<uint32_t>(wanted[channel]), frame);
      if (output.at(channel, frame) != expected) {
        std::printf("  output %u, frame %u: %g, wanted %g\n", channel, frame,
                    static_cast<double>(output.at(channel, frame)),
                    static_cast<double>(expected));
        return false;
      }
    }
  }
  return true;
}

void each_channel_plays_where_it_came_from() {
  std::printf("each speaker plays on the channel it came from\n");
  CHECK(plays(played({{6}}, speaker_layout(kFiveOne), 0), {0, 1, 2, 3, 4, 5}));
  CHECK(plays(played({{6}}, speaker_layout({kC, kL, kR, kLs, kRs, kSub}), 0),
              {0, 1, 2, 3, 4, 5}));
  CHECK(plays(played({{8}}, speaker_layout(kSevenOne), 0),
              {0, 1, 2, 3, 4, 5, 6, 7}));
  // Speakers on the output's second stream, and the first left alone.
  CHECK(plays(played({{2}, {6}}, speaker_layout(kFiveOne), 2),
              {-1, -1, 0, 1, 2, 3, 4, 5}));
  // The channels that are nobody's as they came; a height is silent, its
  // sound being in the speakers under it.
  CHECK(plays(played({{8}}, speaker_layout(wide(8)), 0),
              {0, 1, 2, 3, 4, 5, 6, 7}));
  constexpr AudioChannelLabel kHeight = kAudioChannelLabel_VerticalHeightLeft;
  CHECK(plays(played({{7}},
                     speaker_layout({kL, kR, kHeight, kC, kSub, kLs, kRs}), 0),
              {0, 1, -1, 3, 4, 5, 6}));
  // An output that lost its other channels meanwhile plays the two it has.
  CHECK(plays(played({{2}}, speaker_layout(kFiveOne), 0), {0, 1}));

  std::printf("a stereo mix plays on the first two, and silence on the rest\n");
  CHECK(plays(played({{2}}, {}, 0), {0, 1}));
  CHECK(plays(played({{1}, {1}}, {}, 0), {0, 1}));
  CHECK(plays(played({{8}}, {}, 0), {0, 1, -1, -1, -1, -1, -1, -1}));

  std::printf("two speakers of a wider output are the two chosen there\n");
  CHECK(!stereo_layout(2, 0, 1).own_stream());
  CHECK(!stereo_layout(8, 0, 8).own_stream() &&
        !stereo_layout(8, 3, 3).own_stream());
  const SpeakerLayout chosen = stereo_layout(8, 2, 3);
  CHECK(chosen.own_stream() && !chosen.surround());
  CHECK(chosen.channels == 2 && chosen.mask == 0 && chosen.passing == 6);
  CHECK(chosen.stream_channel[0] == 2 && chosen.stream_channel[1] == 3);
  // Every channel back where it was, the engine's two among them.
  CHECK(plays(played({{8}}, chosen, 0), {0, 1, 2, 3, 4, 5, 6, 7}));
  CHECK(each_is_its_own(read({{14}, {8}}, chosen), chosen, 14));

  const Cycle mono = played({{1}}, {}, 0);
  CHECK(mono.at(0, 3) ==
        0.5f * (2000.0f + sample(0, 3) + sample(1, 3)));
}

/** Blocks of sound on some channels of a 5.1 stream, and what is heard. */
class Listener {
 public:
  Listener() { sound_.start(kSecond, 6); }

  /** `seconds` with the loudest sample of each channel at `level`. */
  int changes(double seconds, const std::vector<float>& level) {
    std::vector<std::vector<float>> rows;
    std::vector<const float*> planar;
    for (const float one : level) {
      rows.emplace_back(kBlock, 0.0f);
      rows.back()[kBlock / 2] = -one;
    }
    for (const std::vector<float>& row : rows) {
      planar.push_back(row.data());
    }
    int changes = 0;
    for (uint32_t at = 0; at < seconds * kSecond; at += kBlock) {
      changes += sound_.hear(planar.data(), kBlock) ? 1 : 0;
    }
    return changes;
  }
  bool surround() const { return sound_.playing(); }

 private:
  static constexpr uint32_t kSecond = 48000;
  static constexpr uint32_t kBlock = 480;
  SurroundSound sound_;
};

void stereo_is_told_from_surround_by_what_is_heard() {
  const std::vector<float> nothing(6, 0.0f);
  const std::vector<float> song = {0.5f, 0.5f, 0, 0, 0, 0};
  std::printf("a song on a 5.1 output is stereo, and stays it\n");
  {
    Listener listener;
    CHECK(listener.changes(60, song) == 0 && !listener.surround());
    CHECK(listener.changes(60, nothing) == 0 && !listener.surround());
    // The noise an idle channel may carry, under the engine's own floor.
    CHECK(listener.changes(5, {0.5f, 0.5f, 1e-6f, 0, 0, 1e-6f}) == 0);
  }
  std::printf("any speaker past the front pair makes it surround at once\n");
  for (size_t channel = 2; channel < 6; ++channel) {
    Listener listener;
    std::vector<float> film = nothing;
    film[channel] = 0.01f;
    CHECK(listener.changes(0.01, film) == 1 && listener.surround());
    CHECK(listener.changes(60, film) == 0);
  }
  std::printf("a film's quiet shots keep it, and a song after it ends it\n");
  {
    Listener listener;
    listener.changes(1, {0.5f, 0.5f, 0.2f, 0.1f, 0.2f, 0.2f});
    CHECK(listener.changes(9, song) == 0 && listener.surround());
    // The other speakers again: the count starts from nothing.
    CHECK(listener.changes(0.01, {0, 0, 0, 0, 0.01f, 0}) == 0);
    CHECK(listener.changes(9, song) == 0 && listener.surround());
    // Silence is neither, however long.
    CHECK(listener.changes(600, nothing) == 0 && listener.surround());
    CHECK(listener.changes(2, song) == 1 && !listener.surround());
  }
  std::printf("a stereo mix is never asked\n");
  {
    SurroundSound sound;
    sound.start(48000, 2);
    const std::vector<float> loud(480, 0.5f);
    const float* const planar[] = {loud.data(), loud.data()};
    CHECK(!sound.hear(planar, 480) && !sound.playing());
  }
}

}  // namespace

int main() {
  std::printf("an output's speakers\n\n");
  every_speaker_is_the_rooms_own();
  outputs_without_speakers_around_are_stereo();
  the_engine_is_given_speakers_and_nothing_else();
  a_speaker_the_room_has_not_is_heard_from_its_neighbours();
  each_channel_is_read_from_its_own_place();
  each_channel_plays_where_it_came_from();
  stereo_is_told_from_surround_by_what_is_heard();
  return fluideq_mac_test::report();
}
