/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Which speaker each channel of a file was mixed for, and what the player's
 * two channels take from them.
 *
 * The player is stereo, and every decoder used to hand it the first two
 * channels of the file and drop the rest: a 5.1 song lost its centre, which
 * is where the voice is. A fold-down needs the layout, and the layout is the
 * file's to say, in a different way per format:
 *
 *   WAV    the channel mask of WAVE_FORMAT_EXTENSIBLE; a plain header with
 *          more than two channels says nothing, and AIFF never does
 *   FLAC   its own fixed order per channel count, unless the file carries a
 *          WAVEFORMATEXTENSIBLE_CHANNEL_MASK tag
 *   Vorbis its own fixed order, which is not WAVE's: a 5.1 stream is
 *          L C R Ls Rs LFE, so its second channel is the centre
 *   others the mask Media Foundation gives with the format
 *
 * A layout nobody stated stays as it was, the first channels as they come:
 * guessing one would put a rear channel in the middle of the picture for a
 * file that only meant four microphones.
 */
#ifndef FLUIDEQ_SOURCE_LAYOUT_H
#define FLUIDEQ_SOURCE_LAYOUT_H

#include <array>
#include <cstdint>

#include "channel_levels.h"

/** The widest layout that is folded: 7.1, the widest FLAC and Vorbis name. */
constexpr uint32_t kMaxLayoutChannels = 8;

/** WAVE's speaker bits, for the eleven positions the fold knows. */
enum FeqSpeaker : uint32_t {
  FEQ_SPEAKER_FRONT_LEFT = 0x1,
  FEQ_SPEAKER_FRONT_RIGHT = 0x2,
  FEQ_SPEAKER_FRONT_CENTER = 0x4,
  FEQ_SPEAKER_LFE = 0x8,
  FEQ_SPEAKER_BACK_LEFT = 0x10,
  FEQ_SPEAKER_BACK_RIGHT = 0x20,
  FEQ_SPEAKER_FRONT_LEFT_OF_CENTER = 0x40,
  FEQ_SPEAKER_FRONT_RIGHT_OF_CENTER = 0x80,
  FEQ_SPEAKER_BACK_CENTER = 0x100,
  FEQ_SPEAKER_SIDE_LEFT = 0x200,
  FEQ_SPEAKER_SIDE_RIGHT = 0x400
};

struct SourceLayout {
  uint32_t channels = 0;
  /** One speaker bit per channel, in the order the decoder delivers them. All
   * zero when the file did not say. */
  std::array<uint32_t, kMaxLayoutChannels> speakers{};

  bool is_known() const { return channels > 0 && speakers[0] != 0; }
};

/**
 * From a WAVE channel mask: the lowest bit is the first channel.
 *
 * Known only when the mask names exactly as many speakers as there are
 * channels, every one of them in the list above. A mask that disagrees with
 * its own file is a header nobody checked.
 */
SourceLayout layout_from_mask(uint32_t channels, uint32_t mask);

/** FLAC's own order for a channel count, from the format's specification. */
SourceLayout flac_layout(uint32_t channels);

/** Vorbis' own order for a channel count, from the Vorbis I specification. */
SourceLayout vorbis_layout(uint32_t channels);

/**
 * The file's channels onto the ones the player asked for.
 *
 * Mono goes to every channel, and a file with no more channels than were
 * asked for goes across as it is: those two are copies, sample for sample.
 * So is a wider file whose layout is unknown, its first channels.
 *
 * A known wider layout is folded by ITU-R BS.775: the front pair whole, the
 * centre and each surround at -3 dB on its side, a single back centre split
 * between both, and no LFE, which carries effects a pair of speakers was never
 * meant to play. That is the song's own level, and its sum may go over full
 * scale, up to `most`: how it is played without doing so is `FoldLevel`'s
 * (`fold_level.h`), which every file the player opens is read through. The
 * Library's analysis folds the same way (`stereoFold.ts`).
 *
 * The Room in the Library's player stands on the same two channels, as its
 * front pair (`apply_room_head`): it is given the fold, so the centre is heard
 * between the two and the surrounds come from the front. Each channel in its
 * own place in the Room would take a player that carries more than two.
 */
class ChannelMap {
 public:
  ChannelMap() = default;
  ChannelMap(const SourceLayout& layout, uint32_t out_channels);

  bool folds() const { return folds_; }

  /** What the fold reaches with every channel at full scale in step. */
  double most() const { return most_; }

  /** Whose readings of each channel the fold keeps, if anybody's. */
  void watch(ChannelLevels* levels) { levels_ = levels; }

  /**
   * `frames` frames into `out`, from `offset` on. `sample(frame, channel)` is
   * the file's own sample, in whatever width the decoder has it.
   */
  template <typename Sample>
  void write(float* const* out, uint32_t offset, uint32_t frames,
             Sample sample) const {
    if (!folds_) {
      for (uint32_t frame = 0; frame < frames; ++frame) {
        for (uint32_t channel = 0; channel < out_channels_; ++channel) {
          const uint32_t from =
              source_channels_ == 1
                  ? 0
                  : (channel < source_channels_ ? channel
                                                : source_channels_ - 1);
          out[channel][offset + frame] =
              static_cast<float>(sample(frame, from));
        }
      }
      return;
    }
    if (levels_ != nullptr) {
      levels_->add(frames, sample);
    }
    for (uint32_t frame = 0; frame < frames; ++frame) {
      double left = 0.0;
      double right = 0.0;
      for (uint32_t channel = 0; channel < source_channels_; ++channel) {
        const double value = static_cast<double>(sample(frame, channel));
        left += gains_[0][channel] * value;
        right += gains_[1][channel] * value;
      }
      if (out_channels_ == 1) {
        out[0][offset + frame] = static_cast<float>((left + right) * 0.5);
      } else {
        out[0][offset + frame] = static_cast<float>(left);
        out[1][offset + frame] = static_cast<float>(right);
      }
    }
  }

 private:
  uint32_t source_channels_ = 0;
  uint32_t out_channels_ = 0;
  bool folds_ = false;
  double most_ = 1.0;
  ChannelLevels* levels_ = nullptr;
  std::array<std::array<double, kMaxLayoutChannels>, 2> gains_{};
};

#endif /* FLUIDEQ_SOURCE_LAYOUT_H */
