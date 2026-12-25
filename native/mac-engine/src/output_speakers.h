/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Where an output's speakers are, as macOS is set up.
 *
 * Read for two reasons. A film's channels are only there to be had from the
 * output's own stream. And Core Audio's stereo mix of an output with many
 * channels is quieter the more it has: 18 dB on one of sixteen (measured on a
 * Mac, 2026-12-25), so a song through an audio interface came out at an eighth
 * of its level. A stream wider than two is therefore taken as it is, whether
 * two of its channels are speakers or eight.
 *
 * What an app may send an output is what Audio MIDI Setup says it has: a film
 * in 5.1 reaches an output configured as 5.1 in its own channels, and one
 * configured as stereo already mixed to two. So this reads that setting
 * (`kAudioDevicePropertyPreferredChannelLayout`) beside the output's streams,
 * and finds the stream that carries the speakers, or the pair chosen for
 * stereo there (`kAudioDevicePropertyPreferredChannelsForStereo`).
 */
#ifndef FLUIDEQ_MAC_ENGINE_OUTPUT_SPEAKERS_H
#define FLUIDEQ_MAC_ENGINE_OUTPUT_SPEAKERS_H

#include <CoreAudio/CoreAudio.h>

#include <cstdint>
#include <vector>

#include "speaker_layout.h"

namespace fluideq_mac {

struct OutputSpeakers {
  /** The stereo mix unless one stream has them all; then the rest is read. */
  SpeakerLayout layout;
  /** The stream they are in, and the output's channel it begins at. */
  AudioObjectID stream = kAudioObjectUnknown;
  uint32_t first_channel = 0;
  bool operator==(const OutputSpeakers&) const = default;
};

/** Control thread. Plain stereo for an output that will not say. */
OutputSpeakers output_speakers(AudioObjectID device);

/**
 * The numbers a tap may know `stream` by on `device`, the likeliest first.
 *
 * Apple's header calls it "the index of the stream on the device" and does
 * not say of which list. An app that measured it on an interface with ten
 * inputs (FineTune, its issue 105) found it to be the list of every stream,
 * the inputs' first; others pass 0 to devices that have inputs as well. They
 * are the same number on an output without inputs. Where they differ the first
 * is out of range if it is wrong, on an output of one stream, and the tap's
 * own format says so either way (`SystemTap::open_tap`).
 */
std::vector<long> tap_stream_numbers(AudioObjectID device,
                                     AudioObjectID stream);

}  // namespace fluideq_mac

#endif  // FLUIDEQ_MAC_ENGINE_OUTPUT_SPEAKERS_H
