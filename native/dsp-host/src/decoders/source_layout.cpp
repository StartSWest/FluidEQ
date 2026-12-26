/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "source_layout.h"

#include <algorithm>
#include <cmath>
#include <initializer_list>

namespace {

constexpr uint32_t FL = FEQ_SPEAKER_FRONT_LEFT;
constexpr uint32_t FR = FEQ_SPEAKER_FRONT_RIGHT;
constexpr uint32_t FC = FEQ_SPEAKER_FRONT_CENTER;
constexpr uint32_t LFE = FEQ_SPEAKER_LFE;
constexpr uint32_t BL = FEQ_SPEAKER_BACK_LEFT;
constexpr uint32_t BR = FEQ_SPEAKER_BACK_RIGHT;
constexpr uint32_t BC = FEQ_SPEAKER_BACK_CENTER;
constexpr uint32_t SL = FEQ_SPEAKER_SIDE_LEFT;
constexpr uint32_t SR = FEQ_SPEAKER_SIDE_RIGHT;

constexpr uint32_t kKnownSpeakers =
    FL | FR | FC | LFE | BL | BR | FEQ_SPEAKER_FRONT_LEFT_OF_CENTER |
    FEQ_SPEAKER_FRONT_RIGHT_OF_CENTER | BC | SL | SR;

SourceLayout unknown(uint32_t channels) {
  SourceLayout layout;
  layout.channels = channels;
  return layout;
}

SourceLayout ordered(std::initializer_list<uint32_t> speakers) {
  SourceLayout layout;
  layout.channels = static_cast<uint32_t>(speakers.size());
  std::copy(speakers.begin(), speakers.end(), layout.speakers.begin());
  return layout;
}

/** What one speaker gives the left and the right. */
struct Share {
  double left;
  double right;
};

Share share_of(uint32_t speaker) {
  // -3 dB, BS.775's coefficient for the centre and the surrounds.
  const double part = std::sqrt(0.5);
  switch (speaker) {
    case FL:
    case FEQ_SPEAKER_FRONT_LEFT_OF_CENTER:
      return {1.0, 0.0};
    case FR:
    case FEQ_SPEAKER_FRONT_RIGHT_OF_CENTER:
      return {0.0, 1.0};
    case FC:
      return {part, part};
    case BL:
    case SL:
      return {part, 0.0};
    case BR:
    case SR:
      return {0.0, part};
    case BC:
      // One surround for both sides: split at equal power, then -3 dB as any.
      return {0.5, 0.5};
    default:
      return {0.0, 0.0};
  }
}

}  // namespace

SourceLayout layout_from_mask(uint32_t channels, uint32_t mask) {
  if (channels > kMaxLayoutChannels || (mask & ~kKnownSpeakers) != 0) {
    return unknown(channels);
  }
  SourceLayout layout;
  layout.channels = channels;
  uint32_t named = 0;
  for (uint32_t bit = 1; bit <= SR; bit <<= 1) {
    if ((mask & bit) == 0) {
      continue;
    }
    if (named == channels) {
      return unknown(channels);
    }
    layout.speakers[named++] = bit;
  }
  return named == channels ? layout : unknown(channels);
}

SourceLayout flac_layout(uint32_t channels) {
  switch (channels) {
    case 1:
      return ordered({FC});
    case 2:
      return ordered({FL, FR});
    case 3:
      return ordered({FL, FR, FC});
    case 4:
      return ordered({FL, FR, BL, BR});
    case 5:
      return ordered({FL, FR, FC, BL, BR});
    case 6:
      return ordered({FL, FR, FC, LFE, BL, BR});
    case 7:
      return ordered({FL, FR, FC, LFE, BC, SL, SR});
    case 8:
      return ordered({FL, FR, FC, LFE, BL, BR, SL, SR});
    default:
      return unknown(channels);
  }
}

SourceLayout vorbis_layout(uint32_t channels) {
  switch (channels) {
    case 1:
      return ordered({FC});
    case 2:
      return ordered({FL, FR});
    case 3:
      return ordered({FL, FC, FR});
    case 4:
      return ordered({FL, FR, BL, BR});
    case 5:
      return ordered({FL, FC, FR, BL, BR});
    case 6:
      return ordered({FL, FC, FR, BL, BR, LFE});
    case 7:
      return ordered({FL, FC, FR, SL, SR, BC, LFE});
    case 8:
      return ordered({FL, FC, FR, SL, SR, BL, BR, LFE});
    default:
      return unknown(channels);
  }
}

ChannelMap::ChannelMap(const SourceLayout& layout, uint32_t out_channels)
    : source_channels_(layout.channels), out_channels_(out_channels) {
  if (layout.channels <= 2 || layout.channels <= out_channels ||
      out_channels > 2 || !layout.is_known()) {
    return;
  }
  double left = 0.0;
  double right = 0.0;
  for (uint32_t channel = 0; channel < layout.channels; ++channel) {
    const Share share = share_of(layout.speakers[channel]);
    gains_[0][channel] = share.left;
    gains_[1][channel] = share.right;
    left += share.left;
    right += share.right;
  }
  // At least 1: a layout with no front pair cannot reach full scale, and its
  // song is played at its own level like any other, never raised.
  most_ = std::max({1.0, left, right});
  folds_ = left > 0.0 || right > 0.0;
}
