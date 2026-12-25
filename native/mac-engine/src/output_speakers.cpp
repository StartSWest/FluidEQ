/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "output_speakers.h"

#include <AudioToolbox/AudioFormat.h>

#include <algorithm>
#include <cstddef>
#include <iterator>
#include <memory>

namespace fluideq_mac {

namespace {

AudioObjectPropertyAddress address(AudioObjectPropertySelector selector,
                                   AudioObjectPropertyScope scope) {
  AudioObjectPropertyAddress out{};
  out.mSelector = selector;
  out.mScope = scope;
  out.mElement = kAudioObjectPropertyElementMain;
  return out;
}

/** A channel layout and how much of it there is: it ends in an array. */
struct Layout {
  std::unique_ptr<std::max_align_t[]> bytes;
  UInt32 size = 0;

  explicit Layout(UInt32 wanted)
      : bytes(std::make_unique<std::max_align_t[]>(
            wanted / sizeof(std::max_align_t) + 1)),
        size(wanted) {}
  AudioChannelLayout* get() const {
    return reinterpret_cast<AudioChannelLayout*>(bytes.get());
  }
  bool named() const { return size >= sizeof(AudioChannelLayout); }
};

/**
 * What a layout given by its name or as bits is, channel by channel. Apple's
 * own table, rather than a second one here of every name it has.
 */
Layout spelled_out(const AudioChannelLayout& layout) {
  const bool bits =
      layout.mChannelLayoutTag == kAudioChannelLayoutTag_UseChannelBitmap;
  const AudioFormatPropertyID which =
      bits ? kAudioFormatProperty_ChannelLayoutForBitmap
           : kAudioFormatProperty_ChannelLayoutForTag;
  const UInt32 name = bits ? static_cast<UInt32>(layout.mChannelBitmap)
                           : layout.mChannelLayoutTag;
  UInt32 size = 0;
  if (AudioFormatGetPropertyInfo(which, sizeof(name), &name, &size) != noErr) {
    return Layout(0);
  }
  Layout out(size);
  if (AudioFormatGetProperty(which, sizeof(name), &name, &out.size,
                             out.get()) != noErr) {
    return Layout(0);
  }
  return out;
}

/** What each of the output's channels is, from its first; empty if unsaid. */
std::vector<AudioChannelLabel> labels_of(AudioObjectID device) {
  AudioObjectPropertyAddress where =
      address(kAudioDevicePropertyPreferredChannelLayout,
              kAudioObjectPropertyScopeOutput);
  UInt32 size = 0;
  if (AudioObjectGetPropertyDataSize(device, &where, 0, nullptr, &size) !=
      noErr) {
    return {};
  }
  Layout layout(size);
  // Named by a tag alone it has no descriptions, and is shorter than one.
  if (size < offsetof(AudioChannelLayout, mChannelDescriptions) ||
      AudioObjectGetPropertyData(device, &where, 0, nullptr, &layout.size,
                                 layout.get()) != noErr) {
    return {};
  }
  if (layout.get()->mChannelLayoutTag !=
      kAudioChannelLayoutTag_UseChannelDescriptions) {
    layout = spelled_out(*layout.get());
  }
  if (!layout.named()) {
    return {};
  }
  const size_t room =
      (layout.size - offsetof(AudioChannelLayout, mChannelDescriptions)) /
      sizeof(AudioChannelDescription);
  const size_t count =
      std::min<size_t>(room, layout.get()->mNumberChannelDescriptions);
  const AudioChannelDescription* const described =
      layout.get()->mChannelDescriptions;
  std::vector<AudioChannelLabel> labels;
  for (size_t at = 0; at < count; ++at) {
    labels.push_back(described[at].mChannelLabel);
  }
  return labels;
}

std::vector<AudioObjectID> streams_of(AudioObjectID device,
                                      AudioObjectPropertyScope scope) {
  AudioObjectPropertyAddress where =
      address(kAudioDevicePropertyStreams, scope);
  UInt32 size = 0;
  if (AudioObjectGetPropertyDataSize(device, &where, 0, nullptr, &size) !=
      noErr) {
    return {};
  }
  std::vector<AudioObjectID> streams(size / sizeof(AudioObjectID));
  if (streams.empty() ||
      AudioObjectGetPropertyData(device, &where, 0, nullptr, &size,
                                 streams.data()) != noErr) {
    return {};
  }
  streams.resize(size / sizeof(AudioObjectID));
  return streams;
}

template <typename Value>
bool read(AudioObjectID object, AudioObjectPropertySelector selector,
          Value& out) {
  AudioObjectPropertyAddress where =
      address(selector, kAudioObjectPropertyScopeGlobal);
  UInt32 size = sizeof(out);
  return AudioObjectGetPropertyData(object, &where, 0, nullptr, &size, &out) ==
         noErr;
}

}  // namespace

OutputSpeakers output_speakers(AudioObjectID device) {
  const std::vector<AudioChannelLabel> labels = labels_of(device);
  // Counted from 1, over the whole output; the first two where it will not say.
  UInt32 pair[2] = {1, 2};
  AudioObjectPropertyAddress where =
      address(kAudioDevicePropertyPreferredChannelsForStereo,
              kAudioObjectPropertyScopeOutput);
  UInt32 size = sizeof(pair);
  if (AudioObjectGetPropertyData(device, &where, 0, nullptr, &size, pair) !=
      noErr) {
    pair[0] = 1;
    pair[1] = 2;
  }
  OutputSpeakers stereo;
  for (const AudioObjectID stream :
       streams_of(device, kAudioObjectPropertyScopeOutput)) {
    AudioStreamBasicDescription format{};
    UInt32 first = 0;
    // The first element of the output it is, counted from 1.
    if (!read(stream, kAudioStreamPropertyVirtualFormat, format) ||
        !read(stream, kAudioStreamPropertyStartingChannel, first) ||
        first == 0) {
      continue;
    }
    const UInt32 width = format.mChannelsPerFrame;
    std::vector<AudioChannelLabel> own;
    for (UInt32 at = 0; at < width; ++at) {
      const size_t channel = static_cast<size_t>(first) - 1 + at;
      own.push_back(channel < labels.size() ? labels[channel]
                                            : kAudioChannelLabel_Unknown);
    }
    const SpeakerLayout layout = speaker_layout(own);
    if (layout.surround()) {
      return {layout, stream, first - 1};
    }
    if (!stereo.layout.own_stream() && pair[0] >= first && pair[1] >= first) {
      const SpeakerLayout two =
          stereo_layout(width, pair[0] - first, pair[1] - first);
      if (two.own_stream()) {
        stereo = {two, stream, first - 1};
      }
    }
  }
  return stereo;
}

std::vector<long> tap_stream_numbers(AudioObjectID device,
                                     AudioObjectID stream) {
  std::vector<long> numbers;
  for (const AudioObjectPropertyScope scope :
       {kAudioObjectPropertyScopeGlobal, kAudioObjectPropertyScopeOutput}) {
    const std::vector<AudioObjectID> streams = streams_of(device, scope);
    const auto found = std::find(streams.begin(), streams.end(), stream);
    if (found == streams.end()) {
      continue;
    }
    const auto number =
        static_cast<long>(std::distance(streams.begin(), found));
    if (std::find(numbers.begin(), numbers.end(), number) == numbers.end()) {
      numbers.push_back(number);
    }
  }
  return numbers;
}

}  // namespace fluideq_mac
