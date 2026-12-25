/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * An output's speakers, from macOS's words into the shared engine's.
 *
 * macOS says what each channel of an output is with a label, in any order a
 * driver or Audio MIDI Setup's Configure Speakers puts them. The engine takes
 * Windows' channel mask, and its channels in the mask's own order
 * (`channel_layout.h`): the subwoofer the rack leaves alone, the speaker of
 * the Room each channel feeds and a band kept to one speaker are all read
 * from that. So the engine's channels are the output's put in that order, and
 * this says which is which, for reading the sound and for playing it.
 */
#ifndef FLUIDEQ_MAC_ENGINE_SPEAKER_LAYOUT_H
#define FLUIDEQ_MAC_ENGINE_SPEAKER_LAYOUT_H

#include <CoreAudio/CoreAudio.h>

#include <array>
#include <cstdint>
#include <string>
#include <vector>

namespace fluideq_mac {

/** The front pair: what a stereo mix of every app is. */
constexpr uint32_t kStereoChannels = 2;

/** The widest stream whose channels are taken apart. */
constexpr uint32_t kMostChannels = 64;

/**
 * A stream's channels, sorted into rows: first the speakers the engine has a
 * channel for, in the mask's order; then the ones that are nobody's; then the
 * speakers it has no place for.
 *
 * Only the first are the engine's. Its Room takes a stream of speakers it
 * knows and no other: one channel more and it stands aside for all of them,
 * so as to lose nothing (`room_build_kernels`), and an HDMI output set up as
 * 5.1 has eight channels. The app that filled the others is silenced with the
 * rest all the same, so the second kind is played as it came and the third is
 * heard from the speakers nearest it.
 */
struct SpeakerLayout {
  /** The engine's channels: the speakers, or the two of the stereo mix. */
  uint32_t channels = kStereoChannels;
  /** Which speakers, a bit each. 0 is the stereo mix, whatever the output. */
  unsigned long mask = 0;
  /** The channels that are nobody's and pass by the engine. */
  uint32_t passing = 0;
  /** All of the stream's channels, the folded ones included. */
  uint32_t width = kStereoChannels;
  /** Which of the stream's channels each row is. */
  std::array<uint8_t, kMostChannels> stream_channel{0, 1};
  /**
   * For the rows after the passing ones, the two rows it is added to and at
   * what gain: one of them twice, at half, where one speaker is the nearest.
   */
  struct Fold {
    std::array<uint8_t, 2> to{};
    float gain = 0.0f;
    bool operator==(const Fold&) const = default;
  };
  std::array<Fold, kMostChannels> folds{};

  /** Taken apart, speaker by speaker, rather than mixed to stereo. */
  bool surround() const noexcept { return mask != 0; }
  bool operator==(const SpeakerLayout&) const = default;
};

/**
 * The layout of a stream whose channels have these labels, in its own order.
 *
 * Surround only when macOS names a left, a right and at least one speaker
 * more besides a subwoofer. An interface with eight outputs and two speakers
 * on it is stereo: its other outputs are not speakers around anybody.
 *
 * One pair behind the front is the Room's sides, by whichever of its names
 * macOS has it: that is where 5.1 puts them. Of more, the one nearest the
 * front is the sides and the furthest the rears.
 */
SpeakerLayout speaker_layout(const std::vector<AudioChannelLabel>& labels);

/** `5.1`, `7.1` or `surround` (stereo for the stereo mix), for the log. */
std::string layout_word(const SpeakerLayout& layout);

}  // namespace fluideq_mac

#endif  // FLUIDEQ_MAC_ENGINE_SPEAKER_LAYOUT_H
