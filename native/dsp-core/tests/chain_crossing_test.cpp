/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * One filter switched: the rack goes on and that stage alone plays both ways.
 *
 * What `feq_chain_transfer_crossing` promises, on a rack with every other
 * stage working, for every stage whose delay can move, switched on, switched
 * off and moved:
 *
 *  - until the new stage has filled, what is heard is the old rack, sample for
 *    sample, as if nobody had touched it;
 *  - after the cross it is the new rack, at the new rack's own delay: compared
 *    with one that played the same music from the start;
 *  - the audio thread allocates and frees nothing;
 *  - anything that is not one stage's switch is refused with neither rack
 *    touched, and the host crosses the whole rack as it always did.
 *
 * That it makes no click is `chain_switch_test.cpp`'s to say.
 */

#include "../src/chain_internal.h"
#include "dsp_test_support.h"

#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <limits>
#include <memory>
#include <new>
#include <vector>

namespace {
bool watch_heap = false;
uint32_t heap_operations = 0;
}  // namespace

void* operator new(std::size_t size) {
  if (watch_heap) ++heap_operations;
  if (void* memory = std::malloc(size == 0 ? 1 : size)) return memory;
  throw std::bad_alloc();
}
void* operator new[](std::size_t size) { return ::operator new(size); }
void operator delete(void* memory) noexcept {
  if (watch_heap && memory != nullptr) ++heap_operations;
  std::free(memory);
}
void operator delete[](void* memory) noexcept { ::operator delete(memory); }
void operator delete(void* memory, std::size_t) noexcept { ::operator delete(memory); }
void operator delete[](void* memory, std::size_t) noexcept { ::operator delete(memory); }

namespace {

using feq_test::check;
using feq_test::Pink;

constexpr double kRate = 48000.0;
constexpr uint32_t kBlock = 480;
constexpr uint32_t kBefore = 48000;      // a second of the old rack
constexpr uint32_t kAfter = 3 * 48000;   // three of the new
constexpr uint32_t kSettle = 1920;       // 40 ms
constexpr uint32_t kFade = 1440;         // 30 ms

using Rack = std::unique_ptr<FeqChain, decltype(&feq_chain_destroy)>;
using Audio = std::vector<std::vector<float>>;

/** A head whose every direction rings a little, as the delay test's does. */
std::vector<float> ringing_head(uint32_t directions, uint32_t taps) {
  std::vector<float> ring(static_cast<size_t>(directions) * taps, 0.0f);
  for (uint32_t direction = 0; direction < directions; ++direction) {
    for (uint32_t tap = 0; tap < taps; ++tap) {
      const double sign = ((tap * 7u + direction * 3u) % 5u) < 3u ? 1.0 : -0.6;
      ring[static_cast<size_t>(direction) * taps + tap] =
          static_cast<float>(0.2 * std::exp(-static_cast<double>(tap) / 24.0) * sign);
    }
  }
  return ring;
}

/** As a host builds one: configured, one silent block, back to its start. */
Rack prepare(const FeqChainSettings& settings, uint32_t channels = 2) {
  Rack rack(feq_chain_create(kRate, channels, kBlock), &feq_chain_destroy);
  static const std::vector<float> head = ringing_head(24, 64);
  const int pair[FEQ_CHAIN_MAX_CHANNELS] = {0, 1, -1, -1, -1, -1, -1, -1};
  feq_chain_set_room_layout(rack.get(), pair);
  feq_chain_set_room_head(rack.get(), head.data(), head.data(), 24, 64, 0);
  feq_chain_configure(rack.get(), &settings);
  Audio silence(channels, std::vector<float>(kBlock, 0.0f));
  std::vector<float*> planes;
  for (auto& channel : silence) planes.push_back(channel.data());
  feq_chain_process(rack.get(), planes.data(), kBlock);
  feq_chain_reset(rack.get(), FEQ_CHAIN_RESET_STREAM_START);
  return rack;
}

/** Every stage that never moves the delay, working; the ones that do, off. */
FeqChainSettings busy() {
  FeqChainSettings settings{};
  feq_chain_settings_defaults(&settings);
  settings.enabled = 1;
  settings.normalizer.mode = 0;
  settings.master.enabled = 1;
  settings.master.loudness_maximize = 0;
  settings.denoise.enabled = 0;
  settings.deesser.enabled = 0;
  settings.dialogue.enabled = 0;
  settings.maximizer.enabled = 0;
  settings.bass_punch.enabled = 0;
  settings.room.enabled = 0;
  settings.exciter.enabled = 1;
  settings.bass_forge.enabled = 1;
  settings.bass_forge.mix = 0.3;
  settings.dimension = {1, 0.9, 1.1, 1.2, 200.0, 3000.0, 0.3};
  settings.knob_eq.enabled = 1;
  settings.knob_eq.bands[0].gain_db = 2.0;
  settings.compander.enabled = 1;
  settings.eq.enabled = 1;
  settings.eq.band_count = 3;
  settings.eq.bands[0] = {1, 0, FEQ_FILTER_LSC, 90.0, 4.0, 0.7, 0.0, 0, 0.0};
  settings.eq.bands[1] = {1, 1, FEQ_FILTER_PK, 1200.0, -5.0, 1.2, -30.0, 0, 0.0};
  settings.eq.bands[2] = {1, 0, FEQ_FILTER_HSC, 9000.0, 3.0, 0.7, 0.0, 0, 0.0};
  settings.eq.mono_below_hz = 80.0;
  return settings;
}

/** The same music for every rack, a channel's own part in each. */
Audio music(uint32_t channels, uint32_t frames) {
  Audio audio(channels);
  for (uint32_t channel = 0; channel < channels; ++channel) {
    Pink shared;
    Pink own;
    own.noise.seed += 977u * (channel + 1);
    audio[channel].resize(frames);
    for (uint32_t at = 0; at < frames; ++at) {
      audio[channel][at] =
          static_cast<float>(0.03 * shared.next() + 0.015 * own.next());
    }
  }
  return audio;
}

void run(FeqChain* rack, Audio& audio, uint32_t from, uint32_t to) {
  float* planes[FEQ_CHAIN_MAX_CHANNELS] = {};
  for (uint32_t at = from; at < to; at += kBlock) {
    for (size_t channel = 0; channel < audio.size(); ++channel) {
      planes[channel] = audio[channel].data() + at;
    }
    feq_chain_process(rack, planes, kBlock);
  }
}

double largest_difference(const Audio& one, const Audio& other, uint32_t from,
                          uint32_t to) {
  double largest = 0.0;
  for (size_t channel = 0; channel < one.size(); ++channel) {
    for (uint32_t at = from; at < to; ++at) {
      largest = std::max(largest, std::fabs(static_cast<double>(one[channel][at]) -
                                            static_cast<double>(other[channel][at])));
    }
  }
  return largest;
}

/** What is left of `one` once `other` is taken off, against `one`, in dB. */
double residue_db(const Audio& one, const Audio& other, uint32_t from, uint32_t to) {
  double left = 0.0;
  double whole = 0.0;
  for (size_t channel = 0; channel < one.size(); ++channel) {
    for (uint32_t at = from; at < to; ++at) {
      const double difference = static_cast<double>(one[channel][at]) -
                                static_cast<double>(other[channel][at]);
      left += difference * difference;
      whole += static_cast<double>(one[channel][at]) * static_cast<double>(one[channel][at]);
    }
  }
  return 10.0 * std::log10(std::max(left, 1e-30) / std::max(whole, 1e-30));
}

struct Switch {
  const char* name;
  FeqChainSettings from;
  FeqChainSettings to;
  uint32_t channels = 2;
};

std::vector<Switch> switches() {
  std::vector<Switch> all;
  const auto both_ways = [&all](const char* on_name, const char* off_name,
                                const FeqChainSettings& off, const FeqChainSettings& on,
                                uint32_t channels = 2) {
    all.push_back({on_name, off, on, channels});
    all.push_back({off_name, on, off, channels});
  };
  const FeqChainSettings base = busy();

  FeqChainSettings repaired = base;
  repaired.denoise.enabled = 1;
  repaired.denoise.hiss.enabled = 1;
  repaired.denoise.click.enabled = 1;
  both_ways("Denoise on", "Denoise off", base, repaired);

  FeqChainSettings sibilance = base;
  sibilance.deesser.enabled = 1;
  both_ways("De-esser on", "De-esser off", base, sibilance);

  FeqChainSettings punch = base;
  punch.bass_punch.enabled = 1;
  both_ways("Bass Punch on", "Bass Punch off", base, punch);

  FeqChainSettings limited = base;
  limited.maximizer.enabled = 1;
  limited.maximizer.drive_db = 3.0;
  limited.maximizer.look_ahead_ms = 5.0;
  both_ways("Maximizer on", "Maximizer off", base, limited);
  FeqChainSettings further = limited;
  further.maximizer.look_ahead_ms = 12.0;
  both_ways("Maximizer 5 to 12 ms", "Maximizer 12 to 5 ms", limited, further);

  FeqChainSettings linear = base;
  linear.eq.phase = FEQ_PHASE_LINEAR;
  both_ways("Equaliser to Linear", "Equaliser to Minimum", base, linear);
  FeqChainSettings fine = base;
  fine.eq.oversample = 4;
  both_ways("Equaliser at 4x", "Equaliser at 1x", base, fine);
  FeqChainSettings driven = base;
  driven.eq.fuzz_amount = 0.4;
  both_ways("Saturation on", "Saturation off", base, driven);

  FeqChainSettings room = base;
  room.room.enabled = 1;
  room.room.preserve_position = 0;
  room.room.music_upmix = 1;
  both_ways("Room on", "Room off", base, room);

  // A Room that keeps its positions has Dimension step aside for it.
  FeqChainSettings placed = room;
  placed.room.preserve_position = 1;
  FeqChainSettings unplaced = base;
  unplaced.room.preserve_position = 1;
  both_ways("a Room that keeps its positions on", "a Room that keeps its positions off",
            unplaced, placed);

  // In surround the channels past the pair are held back beside it.
  FeqChainSettings wide = base;
  wide.surround_all_channels = 1;
  FeqChainSettings wide_repaired = wide;
  wide_repaired.denoise = repaired.denoise;
  both_ways("Denoise on, six channels", "Denoise off, six channels", wide,
            wide_repaired, 6);
  FeqChainSettings wide_punch = wide;
  wide_punch.bass_punch.enabled = 1;
  both_ways("Bass Punch on, six channels", "Bass Punch off, six channels", wide,
            wide_punch, 6);
  return all;
}

void each_switch_is_the_old_rack_then_the_new_one() {
  for (const Switch& one : switches()) {
    std::printf("%s\n", one.name);
    const Audio in = music(one.channels, kBefore + kAfter);
    auto running = prepare(one.from, one.channels);
    auto next = prepare(one.to, one.channels);
    const uint32_t old_delay = feq_chain_latency_frames(running.get());
    const uint32_t new_delay = feq_chain_latency_frames(next.get());
    Audio heard = in;
    run(running.get(), heard, 0, kBefore);

    heap_operations = 0;
    watch_heap = true;
    const int crossed = feq_chain_transfer_crossing(next.get(), running.get());
    watch_heap = false;
    check(crossed == 1, "one stage's switch is taken");
    if (crossed == 0) continue;
    const uint32_t unheard = feq_chain_crossing_unheard_frames(next.get());
    uint32_t ended = 0;
    float* planes[FEQ_CHAIN_MAX_CHANNELS] = {};
    for (uint32_t at = kBefore; at < kBefore + kAfter; at += kBlock) {
      for (size_t channel = 0; channel < heard.size(); ++channel) {
        planes[channel] = heard[channel].data() + at;
      }
      watch_heap = true;
      feq_chain_process(next.get(), planes, kBlock);
      watch_heap = false;
      if (ended == 0 && feq_chain_crossing(next.get()) == 0) ended = at + kBlock - kBefore;
    }

    auto old_alone = prepare(one.from, one.channels);
    auto new_alone = prepare(one.to, one.channels);
    Audio old_out = in;
    Audio new_out = in;
    run(old_alone.get(), old_out, 0, kBefore + kAfter);
    run(new_alone.get(), new_out, 0, kBefore + kAfter);
    const double before = largest_difference(heard, old_out, 0, kBefore + unheard);
    const double after = residue_db(new_out, heard, kBefore + kAfter - 48000, kBefore + kAfter);
    // Controls: at the end the old rack is something else, and one sample of
    // delay out is heard by the same measurement.
    const double other = residue_db(new_out, old_out, kBefore + kAfter - 48000, kBefore + kAfter);
    Audio shifted = heard;
    for (auto& channel : shifted) std::rotate(channel.begin(), channel.end() - 1, channel.end());
    const double late = residue_db(new_out, shifted, kBefore + kAfter - 48000, kBefore + kAfter);
    std::printf("    %u to %u frames; new stage first heard after %u, over at %u; "
                "before %.2e off the old rack, after %+.1f dB off the new one "
                "(old rack %+.1f, a sample late %+.1f)\n",
                old_delay, new_delay, unheard, ended, before, after, other, late);
    check(new_delay != old_delay, "the switch moves the delay (control)");
    // Nothing else on this rack holds the sound back, so its delay is the
    // stage's.
    check(unheard == new_delay + kSettle, "the wait is that stage's own delay and the settle");
    check(ended >= unheard + kFade && ended < unheard + kFade + kBlock,
          "and it is over when the fade is, to the block");
    check(before < 1e-6, "until then the old rack is heard, sample for sample");
    check(after < -60.0, "after it, the new rack at the new rack's delay");
    check(other > after + 20.0 && late > after + 15.0, "which are told apart (control)");
    check(heap_operations == 0, "with nothing allocated or freed by the audio thread");
  }
}

/** The old rack goes on as it was when the switch is refused. */
void refused(const char* name, const FeqChainSettings& from, const FeqChainSettings& to,
             bool leveled = false) {
  auto running = prepare(from);
  auto untouched = prepare(from);
  auto next = prepare(to);
  if (leveled) {
    for (FeqChain* one : {running.get(), untouched.get(), next.get()}) {
      feq_chain_enable_live_normalizer(one);
    }
  }
  const Audio in = music(2, kBefore + 9600);
  Audio heard = in;
  Audio alone = in;
  run(running.get(), heard, 0, kBefore);
  run(untouched.get(), alone, 0, kBefore + 9600);
  const int taken = feq_chain_transfer_crossing(next.get(), running.get());
  run(running.get(), heard, kBefore, kBefore + 9600);
  std::printf("  refused: %s\n", name);
  check(taken == 0 && feq_chain_crossing(next.get()) == 0, "it is not one stage's switch");
  check(largest_difference(heard, alone, 0, kBefore + 9600) == 0.0,
        "and the rack playing was not touched");
}

void anything_else_is_the_whole_rack_s_to_cross() {
  std::printf("what is refused\n");
  const FeqChainSettings base = busy();
  FeqChainSettings both = base;
  both.bass_punch.enabled = 1;
  both.maximizer.enabled = 1;
  refused("two stages at once", base, both);

  FeqChainSettings also = base;
  also.maximizer.enabled = 1;
  also.eq.bands[0].gain_db = 1.0;
  refused("a stage, and another one's dial", base, also);

  FeqChainSettings louder = base;
  louder.maximizer.enabled = 1;
  louder.tone.band_count = 1;
  louder.tone.bands[0] = {FEQ_FILTER_LSC, 100.0, 3.0, 0.7};
  refused("the Maximizer, and the preset's curve", base, louder);

  FeqChainSettings leveled = base;
  leveled.normalizer.mode = 2;
  refused("the Normalizer", base, leveled, true);

  FeqChainSettings mastered = base;
  mastered.master.loudness_maximize = 1;
  refused("the Master's loudness", base, mastered);

  FeqChainSettings dial = base;
  dial.eq.bands[0].gain_db = 1.0;
  refused("an edit that keeps every delay", base, dial);

  FeqChainSettings mic = base;
  mic.voice.enabled = 1;
  FeqChainSettings cleaned = mic;
  cleaned.denoise.enabled = 1;
  cleaned.denoise.hiss.enabled = 1;
  refused("a mic's cleaner, which its gate listens ahead of", mic, cleaned);
}

void one_crossing_at_a_time() {
  std::printf("a rack that is still crossing a stage\n");
  FeqChainSettings base = busy();
  FeqChainSettings limited = base;
  limited.maximizer.enabled = 1;
  FeqChainSettings punched = limited;
  punched.bass_punch.enabled = 1;
  auto first = prepare(base);
  auto second = prepare(limited);
  auto third = prepare(punched);
  auto same = prepare(limited);
  Audio audio = music(2, kBefore);
  run(first.get(), audio, 0, 24000);
  check(feq_chain_transfer_crossing(second.get(), first.get()) == 1, "the first is taken");
  run(second.get(), audio, 24000, 24000 + kBlock);
  check(feq_chain_transfer_crossing(third.get(), second.get()) == 0,
        "a second switch is not taken from the middle of it");
  check(feq_chain_transfer_state(same.get(), second.get()) == 0,
        "nor is its state, of which one stage is still another rack's");
  check(feq_chain_crossing(second.get()) == 1, "and the first goes on");
  feq_chain_end_crossing(second.get());
  check(feq_chain_crossing(second.get()) == 0 &&
            feq_chain_crossing_unheard_frames(second.get()) == 0,
        "until it is ended");
  check(feq_chain_transfer_crossing(third.get(), second.get()) == 1,
        "after which the next is taken");
  run(third.get(), audio, 25440, 25440 + kBlock);
  audio[0][26000] = std::numeric_limits<float>::quiet_NaN();
  run(third.get(), audio, 25920, kBefore);
  bool finite = true;
  double sum = 0.0;
  for (uint32_t at = 40000; at < kBefore; ++at) {
    finite = finite && std::isfinite(audio[0][at]);
    sum += std::fabs(static_cast<double>(audio[0][at]));
  }
  check(finite && sum > 1.0, "a broken sample in the middle of one does not silence it");
}

}  // namespace

int main() {
  each_switch_is_the_old_rack_then_the_new_one();
  anything_else_is_the_whole_rack_s_to_cross();
  one_crossing_at_a_time();
  return feq_test::finish();
}
