/* FluidEQ — GPL-3.0-or-later. Throwaway: never merged. */
// What a real output says of itself, what a tap of each of its streams is,
// a tone on chosen channels, and what each channel of a loopback output heard.
#include <CoreAudio/CoreAudio.h>
#include <algorithm>
#include <cmath>
#include <cstddef>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <memory>
#include <string>
#include <vector>
#import <CoreAudio/AudioHardwareTapping.h>
#import <CoreAudio/CATapDescription.h>
#import <Foundation/Foundation.h>
#include <dispatch/dispatch.h>

static AudioObjectPropertyAddress at(AudioObjectPropertySelector what,
    AudioObjectPropertyScope scope = kAudioObjectPropertyScopeGlobal) {
  return {what, scope, kAudioObjectPropertyElementMain};
}
static std::vector<char> bytes(AudioObjectID object, AudioObjectPropertyAddress where) {
  UInt32 size = 0;
  if (AudioObjectGetPropertyDataSize(object, &where, 0, nullptr, &size) != noErr) return {};
  std::vector<char> out(size + 16);
  if (AudioObjectGetPropertyData(object, &where, 0, nullptr, &size, out.data()) != noErr) return {};
  out.resize(size);
  return out;
}
static NSString* text(AudioObjectID object, AudioObjectPropertySelector what) {
  auto where = at(what);
  CFStringRef value = nullptr;
  UInt32 size = sizeof(value);
  if (AudioObjectGetPropertyData(object, &where, 0, nullptr, &size, &value) != noErr || !value) return @"";
  return (__bridge_transfer NSString*)value;
}
static std::vector<AudioObjectID> objects(AudioObjectID object, AudioObjectPropertyAddress where) {
  const auto raw = bytes(object, where);
  std::vector<AudioObjectID> out(raw.size() / sizeof(AudioObjectID));
  std::memcpy(out.data(), raw.data(), out.size() * sizeof(AudioObjectID));
  return out;
}
static AudioObjectID named(const char* name) {
  for (const auto device : objects(kAudioObjectSystemObject, at(kAudioHardwarePropertyDevices)))
    if ([text(device, kAudioObjectPropertyName) isEqualToString:[NSString stringWithUTF8String:name]]) return device;
  std::printf("no device called %s\n", name);
  std::exit(3);
}
static void labels(AudioObjectID device) {
  const auto raw = bytes(device, at(kAudioDevicePropertyPreferredChannelLayout, kAudioObjectPropertyScopeOutput));
  if (raw.size() < offsetof(AudioChannelLayout, mChannelDescriptions)) { std::printf("  layout: none (%zu bytes)\n", raw.size()); return; }
  const auto* layout = reinterpret_cast<const AudioChannelLayout*>(raw.data());
  std::printf("  layout: tag 0x%x, %u labels:", unsigned(layout->mChannelLayoutTag), unsigned(layout->mNumberChannelDescriptions));
  const AudioChannelDescription* each = layout->mChannelDescriptions;
  for (UInt32 i = 0; i < layout->mNumberChannelDescriptions; ++i) std::printf(" %u", unsigned(each[i].mChannelLabel));
  std::printf("\n");
}
static void list() {
  for (const auto device : objects(kAudioObjectSystemObject, at(kAudioHardwarePropertyDevices))) {
    std::printf("%s (%s)\n", [text(device, kAudioObjectPropertyName) UTF8String], [text(device, kAudioDevicePropertyDeviceUID) UTF8String]);
    unsigned number = 0;
    for (const auto stream : objects(device, at(kAudioDevicePropertyStreams))) {
      UInt32 direction = 9, first = 0, size = sizeof(UInt32);
      auto where = at(kAudioStreamPropertyDirection);
      AudioObjectGetPropertyData(stream, &where, 0, nullptr, &size, &direction);
      where = at(kAudioStreamPropertyStartingChannel); size = sizeof(UInt32);
      AudioObjectGetPropertyData(stream, &where, 0, nullptr, &size, &first);
      AudioStreamBasicDescription format{};
      where = at(kAudioStreamPropertyVirtualFormat); size = sizeof(format);
      AudioObjectGetPropertyData(stream, &where, 0, nullptr, &size, &format);
      std::printf("  stream %u of all: %s, %u channels from %u, %.0f Hz\n", number++, direction == 0 ? "OUTPUT" : "input",
                  unsigned(format.mChannelsPerFrame), unsigned(first), format.mSampleRate);
    }
    if (!objects(device, at(kAudioDevicePropertyStreams, kAudioObjectPropertyScopeOutput)).empty()) labels(device);
  }
}
static void taps(AudioObjectID device) {
  for (long number = 0; number < 4; ++number) {
    CATapDescription* what = [[CATapDescription alloc] initExcludingProcesses:@[]
        andDeviceUID:text(device, kAudioDevicePropertyDeviceUID) withStream:number];
    what.privateTap = YES;
    AudioObjectID tap = kAudioObjectUnknown;
    const OSStatus made = AudioHardwareCreateProcessTap(what, &tap);
    AudioStreamBasicDescription format{};
    UInt32 size = sizeof(format);
    auto where = at(kAudioTapPropertyFormat);
    const OSStatus said = tap ? AudioObjectGetPropertyData(tap, &where, 0, nullptr, &size, &format) : -1;
    std::printf("tap of stream %ld: made %d, object %u, format %d, %u channels, %.0f Hz, flags 0x%x\n", number, int(made),
                unsigned(tap), int(said), unsigned(format.mChannelsPerFrame), format.mSampleRate, unsigned(format.mFormatFlags));
    if (tap) AudioHardwareDestroyProcessTap(tap);
  }
}
static void set_labels(AudioObjectID device, const std::vector<UInt32>& wanted, UInt32 channels) {
  const size_t size = offsetof(AudioChannelLayout, mChannelDescriptions) + channels * sizeof(AudioChannelDescription);
  std::vector<char> raw(size + 16, 0);
  auto* layout = reinterpret_cast<AudioChannelLayout*>(raw.data());
  layout->mChannelLayoutTag = kAudioChannelLayoutTag_UseChannelDescriptions;
  layout->mNumberChannelDescriptions = channels;
  AudioChannelDescription* each = layout->mChannelDescriptions;
  for (UInt32 i = 0; i < channels; ++i) each[i].mChannelLabel = i < wanted.size() ? wanted[i] : kAudioChannelLabel_Unknown;
  auto where = at(kAudioDevicePropertyPreferredChannelLayout, kAudioObjectPropertyScopeOutput);
  std::printf("set the speakers: %d\n", int(AudioObjectSetPropertyData(device, &where, 0, nullptr, UInt32(size), raw.data())));
  labels(device);
}

struct Tone { std::vector<UInt32> on; double phase = 0, step = 0; };
static OSStatus play(AudioObjectID, const AudioTimeStamp*, const AudioBufferList*, const AudioTimeStamp*,
                     AudioBufferList* out, const AudioTimeStamp*, void* context) {
  auto& tone = *static_cast<Tone*>(context);
  UInt32 base = 0;
  double phase = tone.phase;
  for (UInt32 b = 0; b < out->mNumberBuffers; ++b) {
    AudioBuffer& buffer = out->mBuffers[b];
    const UInt32 n = buffer.mNumberChannels, frames = buffer.mDataByteSize / (n * sizeof(float));
    auto* samples = static_cast<float*>(buffer.mData);
    std::memset(samples, 0, buffer.mDataByteSize);
    phase = tone.phase;
    for (UInt32 f = 0; f < frames; ++f, phase += tone.step)
      for (const UInt32 c : tone.on) if (c >= base && c < base + n) samples[f * n + c - base] = float(0.1 * std::sin(phase));
    base += n;
  }
  tone.phase = std::fmod(phase, 6.283185307179586);
  return noErr;
}
struct Heard { std::vector<double> energy; uint64_t skip = 24000, want = 48000, frames = 0; dispatch_semaphore_t done; };
static OSStatus record(AudioObjectID, const AudioTimeStamp*, const AudioBufferList* in, const AudioTimeStamp*,
                       AudioBufferList* out, const AudioTimeStamp*, void* context) {
  auto& heard = *static_cast<Heard*>(context);
  for (UInt32 b = 0; out != nullptr && b < out->mNumberBuffers; ++b)
    std::memset(out->mBuffers[b].mData, 0, out->mBuffers[b].mDataByteSize);
  if (in == nullptr || in->mNumberBuffers == 0) return noErr;
  UInt32 base = 0, frames = 0;
  for (UInt32 b = 0; b < in->mNumberBuffers; ++b) {
    const AudioBuffer& buffer = in->mBuffers[b];
    const UInt32 n = buffer.mNumberChannels;
    frames = buffer.mDataByteSize / (n * sizeof(float));
    const auto* samples = static_cast<const float*>(buffer.mData);
    if (samples && heard.frames >= heard.skip && heard.frames < heard.skip + heard.want)
      for (UInt32 f = 0; f < frames; ++f) for (UInt32 c = 0; c < n; ++c)
        if (base + c < heard.energy.size()) heard.energy[base + c] += double(samples[f * n + c]) * samples[f * n + c];
    base += n;
  }
  const bool before = heard.frames < heard.skip + heard.want;
  heard.frames += frames;
  if (before && heard.frames >= heard.skip + heard.want) dispatch_semaphore_signal(heard.done);
  return noErr;
}
static std::vector<UInt32> numbers(const char* list) {
  std::vector<UInt32> out;
  for (const char* p = list; *p;) { out.push_back(UInt32(std::strtoul(p, const_cast<char**>(&p), 10))); if (*p == ',') ++p; }
  return out;
}
int main(int argc, char** argv) {
  @autoreleasepool {
    std::setvbuf(stdout, nullptr, _IOLBF, 0);
    const std::string what = argc > 1 ? argv[1] : "list";
    if (what == "list") { list(); return 0; }
    const AudioObjectID device = named(argv[2]);
    if (what == "taps") { taps(device); return 0; }
    if (what == "pair") {
      UInt32 two[2] = {UInt32(std::atoi(argv[3])), UInt32(std::atoi(argv[4]))};
      auto where = at(kAudioDevicePropertyPreferredChannelsForStereo, kAudioObjectPropertyScopeOutput);
      std::printf("set the pair: %d\n", int(AudioObjectSetPropertyData(device, &where, 0, nullptr, sizeof(two), two)));
      return 0;
    }
    if (what == "speakers") { set_labels(device, numbers(argv[3]), UInt32(std::atoi(argv[4]))); return 0; }
    AudioDeviceIOProcID proc = nullptr;
    if (what == "play") {
      auto where = at(kAudioDevicePropertyNominalSampleRate);
      Float64 rate = 48000; UInt32 size = sizeof(rate);
      AudioObjectGetPropertyData(device, &where, 0, nullptr, &size, &rate);
      static Tone tone; tone.on = numbers(argv[3]); tone.step = 6.283185307179586 * 1000.0 / rate;
      std::printf("play: proc %d\n", int(AudioDeviceCreateIOProcID(device, play, &tone, &proc)));
      // An app that was open already: each line starts it, or stops it.
      for (bool on = false; std::getchar() != EOF;) {
        on = !on;
        std::printf("%s %d\n", on ? "start" : "stop", int(on ? AudioDeviceStart(device, proc) : AudioDeviceStop(device, proc)));
      }
      return 0;
    }
    if (what == "record") {
      static Heard heard; heard.energy.assign(size_t(std::atoi(argv[3])), 0.0); heard.done = dispatch_semaphore_create(0);
      const OSStatus made = AudioDeviceCreateIOProcID(device, record, &heard, &proc);
      const OSStatus started = AudioDeviceStart(device, proc);
      if (made != noErr || started != noErr) { std::printf("record: %d %d\n", int(made), int(started)); return 4; }
      dispatch_semaphore_wait(heard.done, DISPATCH_TIME_FOREVER);
      AudioDeviceStop(device, proc);
      // In dB over the tone as it is played (0.1 of full scale).
      for (const double one : heard.energy) std::printf("%.1f ", 10.0 * std::log10(std::max(one / double(heard.want), 1e-16) / 0.005));
      std::printf("\n");
      return 0;
    }
  }
  return 2;
}
