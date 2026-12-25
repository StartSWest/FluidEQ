/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "speaker_layout.h"

#include <algorithm>
#include <bit>
#include <iterator>

namespace fluideq_mac {

namespace {

// Windows' speaker positions (mmreg.h), spelled here for the same reason
// `channel_layout.cpp` spells them: there is no Windows header to include.
constexpr unsigned long kFrontLeft = 0x1;
constexpr unsigned long kFrontRight = 0x2;
constexpr unsigned long kFrontCentre = 0x4;
constexpr unsigned long kLowFrequency = 0x8;
constexpr unsigned long kBackLeft = 0x10;
constexpr unsigned long kBackRight = 0x20;
constexpr unsigned long kSideLeft = 0x200;
constexpr unsigned long kSideRight = 0x400;

constexpr unsigned long kFiveOne = kFrontLeft | kFrontRight | kFrontCentre |
                                   kLowFrequency | kSideLeft | kSideRight;
constexpr unsigned long kSevenOne = kFiveOne | kBackLeft | kBackRight;

/** The pairs behind the front, from the nearest it to the furthest. */
constexpr AudioChannelLabel kPairs[][2] = {
    {kAudioChannelLabel_LeftSurroundDirect,
     kAudioChannelLabel_RightSurroundDirect},
    {kAudioChannelLabel_LeftSurround, kAudioChannelLabel_RightSurround},
    {kAudioChannelLabel_RearSurroundLeft, kAudioChannelLabel_RearSurroundRight},
};

/**
 * Where a speaker the Room has none for is heard from. The three pairs are
 * here for the middle one of three, and for one that is missing its other
 * side.
 */
struct Nearest {
  AudioChannelLabel label;
  unsigned long speakers;
};
constexpr Nearest kNearest[] = {
    {kAudioChannelLabel_LeftCenter, kFrontLeft | kFrontCentre},
    {kAudioChannelLabel_RightCenter, kFrontRight | kFrontCentre},
    {kAudioChannelLabel_LeftWide, kFrontLeft | kSideLeft},
    {kAudioChannelLabel_RightWide, kFrontRight | kSideRight},
    {kAudioChannelLabel_LeftSurroundDirect, kSideLeft},
    {kAudioChannelLabel_RightSurroundDirect, kSideRight},
    {kAudioChannelLabel_LeftSurround, kSideLeft},
    {kAudioChannelLabel_RightSurround, kSideRight},
    {kAudioChannelLabel_RearSurroundLeft, kBackLeft},
    {kAudioChannelLabel_RearSurroundRight, kBackRight},
    {kAudioChannelLabel_CenterSurround, kBackLeft | kBackRight},
    {kAudioChannelLabel_CenterSurroundDirect, kBackLeft | kBackRight},
    {kAudioChannelLabel_VerticalHeightLeft, kFrontLeft},
    {kAudioChannelLabel_VerticalHeightCenter, kFrontCentre},
    {kAudioChannelLabel_VerticalHeightRight, kFrontRight},
    {kAudioChannelLabel_LeftTopMiddle, kSideLeft},
    {kAudioChannelLabel_TopCenterSurround, kSideLeft | kSideRight},
    {kAudioChannelLabel_RightTopMiddle, kSideRight},
    {kAudioChannelLabel_TopBackLeft, kBackLeft},
    {kAudioChannelLabel_TopBackCenter, kBackLeft | kBackRight},
    {kAudioChannelLabel_TopBackRight, kBackRight},
    {kAudioChannelLabel_LeftTopRear, kBackLeft},
    {kAudioChannelLabel_CenterTopRear, kBackLeft | kBackRight},
    {kAudioChannelLabel_RightTopRear, kBackRight},
    {kAudioChannelLabel_LFE2, kLowFrequency},
};

/** Those this layout has, one place further forward for each it has not. */
unsigned long nearest_in(unsigned long mask, AudioChannelLabel label) {
  const auto* const found =
      std::find_if(std::begin(kNearest), std::end(kNearest),
                   [label](const Nearest& at) { return at.label == label; });
  if (found == std::end(kNearest)) {
    return 0;
  }
  unsigned long to = found->speakers;
  const auto instead = [&to, mask](unsigned long speaker, unsigned long other) {
    if ((to & speaker) != 0 && (mask & speaker) == 0) {
      to = (to & ~speaker) | other;
    }
  };
  instead(kBackLeft, kSideLeft);
  instead(kBackRight, kSideRight);
  instead(kSideLeft, kFrontLeft);
  instead(kSideRight, kFrontRight);
  constexpr unsigned long kFront = kFrontLeft | kFrontRight;
  instead(kFrontCentre, (to & kFront) != 0 ? 0 : kFront);
  return to & mask;
}

/** The row of a speaker the mask has. */
uint8_t row_of(unsigned long mask, unsigned long speaker) {
  return static_cast<uint8_t>(std::popcount(mask & (speaker - 1)));
}

}  // namespace

SpeakerLayout speaker_layout(const std::vector<AudioChannelLabel>& labels) {
  if (labels.size() <= kStereoChannels || labels.size() > kMostChannels) {
    return {};
  }
  const auto has = [&labels](AudioChannelLabel label) {
    return std::find(labels.begin(), labels.end(), label) != labels.end();
  };
  if (!has(kAudioChannelLabel_Left) || !has(kAudioChannelLabel_Right)) {
    return {};
  }

  // In the order of the mask's bits, which is the order the channels go in.
  struct Place {
    unsigned long bit;
    AudioChannelLabel label;
  };
  std::vector<Place> places = {{kFrontLeft, kAudioChannelLabel_Left},
                               {kFrontRight, kAudioChannelLabel_Right}};
  if (has(kAudioChannelLabel_Center)) {
    places.push_back({kFrontCentre, kAudioChannelLabel_Center});
  }
  if (has(kAudioChannelLabel_LFEScreen)) {
    places.push_back({kLowFrequency, kAudioChannelLabel_LFEScreen});
  }
  std::vector<const AudioChannelLabel*> pairs;
  for (const auto& pair : kPairs) {
    if (has(pair[0]) && has(pair[1])) {
      pairs.push_back(pair);
    }
  }
  if (pairs.size() > 1) {
    places.push_back({kBackLeft, pairs.back()[0]});
    places.push_back({kBackRight, pairs.back()[1]});
  }
  if (!pairs.empty()) {
    places.push_back({kSideLeft, pairs.front()[0]});
    places.push_back({kSideRight, pairs.front()[1]});
  }

  SpeakerLayout layout;
  std::array<bool, kMostChannels> placed{};
  uint32_t next = 0;
  for (const Place& place : places) {
    const auto at = static_cast<size_t>(std::distance(
        labels.begin(), std::find(labels.begin(), labels.end(), place.label)));
    layout.mask |= place.bit;
    layout.stream_channel[next++] = static_cast<uint8_t>(at);
    placed[at] = true;
  }
  if (std::popcount(layout.mask & ~kLowFrequency) < 3) {
    return {};
  }
  layout.channels = next;
  layout.width = static_cast<uint32_t>(labels.size());
  for (size_t at = 0; at < labels.size(); ++at) {
    if (!placed[at] && nearest_in(layout.mask, labels[at]) == 0) {
      layout.stream_channel[next++] = static_cast<uint8_t>(at);
      placed[at] = true;
    }
  }
  layout.passing = next - layout.channels;
  for (size_t at = 0; at < labels.size(); ++at) {
    if (placed[at]) {
      continue;
    }
    // Between two speakers it keeps the power it had, not the level.
    const unsigned long to = nearest_in(layout.mask, labels[at]);
    const unsigned long first = std::bit_floor(to);
    const unsigned long other = to == first ? first : to & ~first;
    SpeakerLayout::Fold& fold = layout.folds[next];
    fold.to = {row_of(layout.mask, first), row_of(layout.mask, other)};
    fold.gain = to == first ? 0.5f : 0.70710678f;
    layout.stream_channel[next++] = static_cast<uint8_t>(at);
  }
  return layout;
}

SpeakerLayout stereo_layout(uint32_t width, uint32_t left, uint32_t right) {
  if (width <= kStereoChannels || width > kMostChannels || left >= width ||
      right >= width || left == right) {
    return {};
  }
  SpeakerLayout layout;
  layout.width = width;
  layout.passing = width - kStereoChannels;
  layout.stream_channel[0] = static_cast<uint8_t>(left);
  layout.stream_channel[1] = static_cast<uint8_t>(right);
  uint32_t next = kStereoChannels;
  for (uint32_t channel = 0; channel < width; ++channel) {
    if (channel != left && channel != right) {
      layout.stream_channel[next++] = static_cast<uint8_t>(channel);
    }
  }
  return layout;
}

std::string layout_word(const SpeakerLayout& layout) {
  return !layout.surround()         ? "stereo"
         : layout.mask == kFiveOne  ? "5.1"
         : layout.mask == kSevenOne ? "7.1"
                                    : "surround";
}

}  // namespace fluideq_mac
