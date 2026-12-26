/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Each channel of a 5.1 or 7.1 output, from the audio thread to the display.
 *
 * Every channel is given a value no other has, so a level says whose it is.
 */
#include "../src/channel_meter.h"

#include <atomic>
#include <cmath>
#include <cstdio>
#include <cstring>
#include <thread>
#include <vector>

namespace {

using fluideq_engine::channel_packet;
using fluideq_engine::ChannelMeter;
using fluideq_engine::ChannelMeterReading;

int failures = 0;

void check(bool ok, const char* what) {
  std::printf("  %-4s %s\n", ok ? "ok" : "FAIL", what);
  if (!ok) ++failures;
}

constexpr uint32_t kFrames = 480;

/** A block whose channel `c` holds `levels[c]`, its sign turning. */
std::vector<float> block_of(const std::vector<float>& levels) {
  std::vector<float> samples(levels.size() * kFrames);
  for (uint32_t frame = 0; frame < kFrames; ++frame) {
    for (size_t channel = 0; channel < levels.size(); ++channel) {
      samples[frame * levels.size() + channel] =
          frame % 2 == 0 ? levels[channel] : -levels[channel];
    }
  }
  return samples;
}

bool near(float one, float other) { return std::fabs(one - other) < 1e-5f; }

const std::vector<float> kSeven = {0.5f, 0.4f, 0.8f,  0.2f,
                                   0.1f, 0.3f, 0.05f, 0.6f};

void each_channel() {
  std::printf("each channel\n");
  ChannelMeter meter;
  ChannelMeterReading reading;
  check(!meter.wanted(), "nobody is looking until somebody is");
  check(!meter.read(&reading), "nothing heard is no reading");
  const auto loud = block_of(kSeven);
  meter.add(loud.data(), 8, kFrames);
  check(meter.read(&reading) && reading.frames == kFrames, "one block");
  bool own = true;
  for (size_t channel = 0; channel < kSeven.size(); ++channel) {
    own = own && near(reading.peak[channel], kSeven[channel]) &&
          near(reading.rms[channel], kSeven[channel]);
  }
  check(own, "each at its own level");
  check(!meter.read(&reading), "read once");

  const auto quiet = block_of(std::vector<float>(8, 0.01f));
  meter.add(quiet.data(), 8, kFrames);
  check(meter.read(&reading) && near(reading.peak[2], 0.01f),
        "the next reading keeps nothing of the last");

  meter.add(loud.data(), 8, kFrames);
  meter.add(quiet.data(), 8, kFrames);
  check(meter.read(&reading) && near(reading.peak[0], 0.5f) &&
            near(reading.rms[0], std::sqrt((0.25f + 0.0001f) / 2.0f)),
        "two blocks: the higher peak, and the RMS of both");
}

void silence() {
  std::printf("silence\n");
  ChannelMeter meter;
  ChannelMeterReading reading;
  const auto loud = block_of(kSeven);
  meter.add(loud.data(), 8, kFrames);
  meter.read(&reading);
  meter.add(nullptr, 8, kFrames);
  check(meter.read(&reading) && reading.frames == kFrames &&
            reading.peak[0] == 0.0f && reading.rms[0] == 0.0f,
        "a silent block is a reading, of nothing");
}

void not_a_number() {
  std::printf("a sample that is no number\n");
  ChannelMeter meter;
  ChannelMeterReading reading;
  auto samples = block_of(kSeven);
  samples[8 * 7 + 3] = std::nanf("");
  meter.add(samples.data(), 8, kFrames);
  check(meter.read(&reading) && reading.rms[3] == 0.0f &&
            near(reading.rms[2], 0.8f),
        "is no level, and is its own channel's alone");
}

/**
 * The same level for ever: a reading made of two moments would have the power
 * of one and the frames of the other, and its RMS would be something else.
 */
void two_threads() {
  std::printf("the audio thread and the display's\n");
  ChannelMeter meter;
  const auto steady = block_of(std::vector<float>(6, 0.5f));
  std::atomic<bool> playing{true};
  std::thread audio([&] {
    while (playing.load(std::memory_order_relaxed)) {
      meter.add(steady.data(), 6, 16);
    }
  });
  bool whole = true;
  uint32_t readings = 0;
  while (readings < 200000) {
    ChannelMeterReading reading;
    if (!meter.read(&reading)) continue;
    ++readings;
    for (int channel = 0; channel < 6; ++channel) {
      whole = whole && near(reading.rms[channel], 0.5f) &&
              near(reading.peak[channel], 0.5f);
    }
    whole = whole && reading.frames % 16 == 0 && reading.peak[6] == 0.0f;
  }
  playing.store(false);
  audio.join();
  check(whole, "200,000 readings, every one of a single moment");
}

/** `engineChannels.test.ts` decodes these very bytes. */
void the_packet() {
  std::printf("the packet\n");
  ChannelMeterReading reading;
  reading.frames = kFrames;
  reading.peak = {0.5f, 0.25f, 1.0f, 0.75f, 0.125f, 0.0625f, 0.0f, 0.0f};
  reading.rms = {0.25f, 0.125f, 0.5f, 0.375f, 0.0625f, 0.03125f, 0.0f, 0.0f};
  const auto packet = channel_packet(6, 0x60F, reading);
  const auto word = [&](size_t at) {
    uint32_t value = 0;
    std::memcpy(&value, packet.data() + at, sizeof(value));
    return value;
  };
  check(packet.size() == 76 && word(0) == 0x4c514546 && word(4) == 6 &&
            word(8) == 0x60F,
        "76 bytes: what it is, how many, and which speakers");
  check(word(12) == 0x3F000000 && word(20) == 0x3F800000 &&
            word(44) == 0x3E800000 && word(64) == 0x3D000000,
        "eight peaks, then eight RMS");
}

}  // namespace

int main() {
  each_channel();
  silence();
  not_a_number();
  two_threads();
  the_packet();
  std::printf(failures == 0 ? "\nall checks passed\n" : "\n%d failed\n",
              failures);
  return failures == 0 ? 0 : 1;
}
