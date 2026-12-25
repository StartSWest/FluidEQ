/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

// First of all, and that order is load-bearing: the engine's configuration
// names a filter type `NO` (a notch), and Objective-C defines `NO` as a macro
// — which even `<CoreAudio/CoreAudio.h>` brings in when compiled as
// Objective-C++. Parsed before any of them, the engine's headers never see it.
#include "engine.h"

#include "system_tap.h"

#include <algorithm>

#include "output_devices.h"
#include "tap_input.h"
#include "tap_output.h"

#import <CoreAudio/AudioHardwareTapping.h>
#import <CoreAudio/CATapDescription.h>
#import <Foundation/Foundation.h>

namespace fluideq_mac {

namespace {

/**
 * The scratch the I/O thread may use, in frames per channel. A device's own
 * range is asked for first; these bound what it says, because the scratch is
 * allocated before the first cycle and never after.
 */
constexpr uint32_t kMinCapacity = 512;
constexpr uint32_t kMaxCapacity = 16384;

std::string status_text(OSStatus status) {
  return std::to_string(static_cast<long>(status));
}

/** What the tap hands over; no channels when it would not say. */
AudioStreamBasicDescription format_of_tap(AudioObjectID tap) noexcept {
  AudioObjectPropertyAddress where{};
  where.mSelector = kAudioTapPropertyFormat;
  where.mScope = kAudioObjectPropertyScopeGlobal;
  where.mElement = kAudioObjectPropertyElementMain;
  AudioStreamBasicDescription format{};
  UInt32 size = sizeof(format);
  if (AudioObjectGetPropertyData(tap, &where, 0, nullptr, &size, &format) !=
      noErr) {
    return AudioStreamBasicDescription{};
  }
  return format;
}

/** In place of a stream's number: everything played, mixed to stereo. */
constexpr long kStereoMix = -1;

/**
 * A tap of every process but this one: of what they send one stream of the
 * output, by the tap's own number for it, or `kStereoMix`.
 */
CATapDescription* describe_tap(AudioObjectID self, NSString* output_id,
                               long stream) {
  CATapDescription* description =
      stream == kStereoMix
          ? [[CATapDescription alloc]
                initStereoGlobalTapButExcludeProcesses:@[ @(self) ]]
          : [[CATapDescription alloc] initExcludingProcesses:@[ @(self) ]
                                                andDeviceUID:output_id
                                                  withStream:stream];
  description.name = @"FluidEQ Engine";
  description.UUID = [NSUUID UUID];
  // Private: the tap is this process's alone, invisible to every other app.
  description.privateTap = YES;
  // Silenced only while read. If this process stops reading — it quit, it
  // crashed, it was told to stop — the originals are heard again at once.
  description.muteBehavior = CATapMutedWhenTapped;
  return description;
}

}  // namespace

SystemTap::SystemTap(Engine& engine, std::function<void()> news)
    : engine_(engine), news_(std::move(news)) {}

SystemTap::~SystemTap() { stop(); }

double SystemTap::sample_rate() const noexcept {
  return aggregate_ == kAudioObjectUnknown ? 0.0
                                           : nominal_sample_rate(aggregate_);
}

std::string SystemTap::inputs() const {
  std::string out;
  for (const uint32_t channels : input_stream_channels(aggregate_)) {
    out += (out.empty() ? "" : ", ") + std::to_string(channels);
  }
  return out.empty() ? "unsaid" : out;
}

bool SystemTap::open(AudioObjectID output, const SpeakerLayout& layout,
                     long stream, std::string& error) {
  @autoreleasepool {
    // Left out of the tap, or the engine's own output would be tapped, played
    // again, tapped again: a feedback loop at full volume. Refused outright
    // rather than started without it.
    const AudioObjectID self = own_process_object();
    if (self == kAudioObjectUnknown) {
      error = "this process could not be identified to Core Audio, so it "
              "could not be left out of its own tap";
      return false;
    }
    const std::string output_uid = device_uid(output);
    if (output_uid.empty()) {
      error = "the output device has no identifier";
      return false;
    }
    NSString* output_id = [NSString stringWithUTF8String:output_uid.c_str()];

    CATapDescription* description = describe_tap(self, output_id, stream);
    OSStatus status = AudioHardwareCreateProcessTap(description, &tap_);
    if (status != noErr || tap_ == kAudioObjectUnknown) {
      tap_ = kAudioObjectUnknown;
      error = "the system audio tap could not be created (status " +
              status_text(status) + ")";
      return false;
    }
    // How many channels the tap adds to the engine's device is what finds
    // them there (`tap_input.h`). A stereo mix that would not say is one of
    // two. A tap of the output's stream has to have that stream's channels,
    // or it is a tap of another one (`tap_stream_numbers`).
    tap_channels_ = format_of_tap(tap_).mChannelsPerFrame;
    if (tap_channels_ == 0 && !layout.surround()) {
      tap_channels_ = kStereoChannels;
    }
    if (layout.surround() && tap_channels_ != layout.width) {
      error = "the tap has " + std::to_string(tap_channels_) +
              " channels where the output has " + std::to_string(layout.width);
      close();
      return false;
    }

    NSString* aggregate_id = [NSString
        stringWithFormat:@"com.gigabytz.fluideq.engine.%@",
                         [[NSUUID UUID] UUIDString]];
    NSDictionary* composition = @{
      @(kAudioAggregateDeviceNameKey) : @"FluidEQ Engine",
      @(kAudioAggregateDeviceUIDKey) : aggregate_id,
      @(kAudioAggregateDeviceMainSubDeviceKey) : output_id,
      @(kAudioAggregateDeviceIsPrivateKey) : @YES,
      @(kAudioAggregateDeviceIsStackedKey) : @NO,
      // Starting the device waits for the tap's first sound. It is only
      // started while some app plays, which a stereo mix of everything then
      // hears. A tap of this output alone may not — the app may be playing to
      // another — and the start would hold this thread until one did.
      @(kAudioAggregateDeviceTapAutoStartKey) : @(!layout.surround()),
      @(kAudioAggregateDeviceSubDeviceListKey) :
          @[ @{@(kAudioSubDeviceUIDKey) : output_id} ],
      @(kAudioAggregateDeviceTapListKey) : @[ @{
        @(kAudioSubTapUIDKey) : description.UUID.UUIDString,
        // The tap runs on the output's clock rather than its own, so the two
        // cannot drift apart over an evening of listening.
        @(kAudioSubTapDriftCompensationKey) : @YES,
      } ],
    };
    status = AudioHardwareCreateAggregateDevice(
        (__bridge CFDictionaryRef)composition, &aggregate_);
    if (status != noErr || aggregate_ == kAudioObjectUnknown) {
      aggregate_ = kAudioObjectUnknown;
      error = "the engine's audio device could not be created (status " +
              status_text(status) + ")";
      close();
      return false;
    }
  }
  layout_ = layout;
  return true;
}

void SystemTap::close() noexcept {
  // The device before the tap it is built on.
  if (aggregate_ != kAudioObjectUnknown) {
    AudioHardwareDestroyAggregateDevice(aggregate_);
    aggregate_ = kAudioObjectUnknown;
  }
  if (tap_ != kAudioObjectUnknown) {
    AudioHardwareDestroyProcessTap(tap_);
    tap_ = kAudioObjectUnknown;
  }
}

bool SystemTap::start(AudioObjectID output, const OutputSpeakers& speakers,
                      std::string& error) {
  stop();
  bool opened = false;
  if (speakers.layout.surround()) {
    std::string why = "its stream has no number";
    for (const long stream : tap_stream_numbers(output, speakers.stream)) {
      opened = open(output, speakers.layout, stream, why);
      if (opened) {
        first_channel_ = speakers.first_channel;
        note_ = "each speaker has a channel of its own, from stream " +
                std::to_string(stream);
        break;
      }
    }
    if (!opened) {
      note_ = "taken as a stereo mix, because " + why;
    }
  }
  if (!opened && !open(output, SpeakerLayout{}, kStereoMix, error)) {
    return false;
  }

  const uint32_t range = max_buffer_frames(aggregate_);
  capacity_ = std::clamp(range == 0 ? 4096u : range, kMinCapacity,
                         kMaxCapacity);
  scratch_.assign(static_cast<size_t>(capacity_) * layout_.width, 0.0f);
  for (uint32_t row = 0; row < layout_.width; ++row) {
    planar_[row] = scratch_.data() + static_cast<size_t>(row) * capacity_;
  }
  carried_.store(false, std::memory_order_relaxed);
  const double clock = sample_rate();
  surround_.start(static_cast<uint32_t>(
                      clock > 0.0 ? clock : nominal_sample_rate(output)),
                  layout_.channels);

  const OSStatus status =
      AudioDeviceCreateIOProcID(aggregate_, &SystemTap::io_proc, this, &proc_);
  if (status != noErr || proc_ == nullptr) {
    proc_ = nullptr;
    stop();
    error = "the engine's audio callback could not be installed (status " +
            status_text(status) + ")";
    return false;
  }
  output_ = output;
  return true;
}

bool SystemTap::resume(std::string& error) {
  if (playing_ || aggregate_ == kAudioObjectUnknown || proc_ == nullptr) {
    return playing_;
  }
  const OSStatus status = AudioDeviceStart(aggregate_, proc_);
  if (status != noErr) {
    error = "the engine's audio device would not start (status " +
            status_text(status) + ")";
    return false;
  }
  playing_ = true;
  return true;
}

void SystemTap::pause() noexcept {
  if (!playing_) {
    return;
  }
  // Returns only once the I/O thread is out of the callback.
  AudioDeviceStop(aggregate_, proc_);
  playing_ = false;
}

void SystemTap::stop() noexcept {
  if (aggregate_ != kAudioObjectUnknown && proc_ != nullptr) {
    // Both return only once the I/O thread is out of the callback, which is
    // what lets the caller free the graphs the callback was running.
    pause();
    AudioDeviceDestroyIOProcID(aggregate_, proc_);
    proc_ = nullptr;
  }
  close();
  layout_ = SpeakerLayout{};
  first_channel_ = 0;
  note_.clear();
  output_ = kAudioObjectUnknown;
}

OSStatus SystemTap::io_proc(AudioObjectID device, const AudioTimeStamp* now,
                            const AudioBufferList* input,
                            const AudioTimeStamp* input_time,
                            AudioBufferList* output,
                            const AudioTimeStamp* output_time,
                            void* context) {
  (void)device;
  (void)now;
  (void)input_time;
  (void)output_time;
  static_cast<SystemTap*>(context)->render(input, output);
  return noErr;
}

void SystemTap::render(const AudioBufferList* input,
                       AudioBufferList* output) noexcept {
  if (output == nullptr || output->mNumberBuffers == 0) {
    return;
  }
  // The cycle's length, from the first output stream. The HAL's I/O buffers
  // are 32-bit float in every stream, interleaved within a stream.
  const uint32_t frames = std::min(frames_in(output->mBuffers[0]), capacity_);

  // The music alone: an interface's own inputs arrive ahead of it.
  const TapInput tap = find_tap(input, tap_channels_);
  if (layout_.surround()) {
    read_speakers(input, tap, layout_, frames, planar_.data());
  } else {
    read_tap(input, tap, frames, planar_[0], planar_[1], 1);
  }

  bool news = surround_.hear(planar_.data(), frames);
  // Once per start, and the scan stops at the first sample that settles it,
  // so the cost falls away as soon as music starts.
  if (!carried_.load(std::memory_order_relaxed)) {
    for (uint32_t row = 0; row < layout_.width; ++row) {
      if (has_sound(planar_[row], frames)) {
        carried_.store(true, std::memory_order_relaxed);
        news = true;
        break;
      }
    }
  }
  if (news && news_) {
    news_();
  }

  engine_.process(planar_.data(), frames);
  play(output, planar_.data(), frames, layout_, first_channel_);
}

}  // namespace fluideq_mac
