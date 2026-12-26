/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A recorded room, against the same convolution done the slow way.
 *
 * The recording is made here: every path an impulse at its own delay and height
 * in front of a second of falling noise of its own, so a path that reached the
 * wrong ear, or a partition that landed a sample away, is a number and not an
 * impression.
 */

#include "fluideq/room_recording.h"

#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <limits>
#include <memory>
#include <utility>
#include <vector>

#include "../src/room_recording.h"
#include "dsp_test_support.h"
#include "fluideq/convolver.h"
#include "fluideq/loudness.h"

#ifdef _WIN32
#ifndef NOMINMAX
#define NOMINMAX
#endif
#include <windows.h>
#endif

namespace {

using feq_test::check;
using feq_test::finish;
using feq_test::kPi;

struct Noise {
  uint32_t state;
  explicit Noise(uint32_t seed) : state(seed) {}
  float next() {
    state = state * 1664525u + 1013904223u;
    return static_cast<float>(static_cast<int32_t>(state)) / 2147483648.0f;
  }
};

using Planar = std::vector<std::vector<float>>;

struct Recording {
  double rate;
  Planar paths = Planar(14);
  FeqRoomRecording* prepare(double stream_rate) const {
    const float* pointers[14] = {};
    for (int i = 0; i < 14; ++i)
      pointers[i] = paths[i].empty() ? nullptr : paths[i].data();
    return feq_room_recording_create(
        rate, stream_rate, static_cast<uint32_t>(paths[0].size()), pointers);
  }
};

/** `decay` is the time to fall 60 dB; the room is 5 ms of silence away. */
Recording made(double rate, int speakers, double seconds, double decay,
               uint32_t seed) {
  Recording out{rate};
  Noise noise(seed);
  const auto taps = static_cast<size_t>(seconds * rate);
  for (int path = 0; path < 2 * speakers; ++path) {
    const bool across = (path % 2) != (path / 2 % 2);
    auto& ear = out.paths[path];
    ear.assign(taps, 0.0f);
    const auto start =
        static_cast<size_t>((0.005 + 0.0001 * (path / 2) + (across ? 0.0003 : 0)) *
                            rate);
    ear[start] = across ? 0.4f : 0.9f;
    for (size_t at = start + static_cast<size_t>(0.004 * rate); at < taps; ++at)
      ear[at] = 0.02f * noise.next() *
                static_cast<float>(
                    std::pow(10.0, -3.0 * double(at - start) / rate / decay));
  }
  return out;
}

struct Held {
  FeqRoomRecording* recording;
  FeqRoom* room;
  FeqRoomSettings settings{};
  uint32_t block;
  Held(const Recording& from, double rate, uint32_t channels, uint32_t frames,
       bool game)
      : recording(from.prepare(rate)),
        room(feq_room_create(rate, channels, frames)),
        block(frames) {
    // Windows' order: front pair, centre, LFE, rears, sides.
    const int surround[8] = {0, 1, 2, -1, 5, 6, 3, 4};
    const int pair[2] = {0, 1};
    feq_room_set_layout(room, channels == 2 ? pair : surround,
                        channels == 2 ? -1 : 3);
    feq_room_settings_defaults(&settings);
    settings.enabled = 1;
    settings.renderer_version = FEQ_ROOM_RECORDED;
    settings.bass_management = 0;
    settings.ambience_mix = 1;
    settings.ambience_decay_s = 1.8;
    settings.ambience_damping_hz = 12000;
    feq_room_set_low_latency(room, game ? 1 : 0);
    feq_room_configure(room, &settings);
    feq_room_set_recording(room, recording);
  }
  ~Held() {
    feq_room_destroy(room);
    feq_room_recording_destroy(recording);
  }
  Held(const Held&) = delete;
  Held& operator=(const Held&) = delete;
  void run(Planar& audio, size_t from = 0,
           size_t to = std::numeric_limits<size_t>::max()) {
    std::vector<float*> at(audio.size());
    to = std::min(to, audio[0].size());
    for (size_t start = from; start < to; start += block) {
      const auto frames =
          static_cast<uint32_t>(std::min<size_t>(block, to - start));
      for (size_t c = 0; c < audio.size(); ++c) at[c] = audio[c].data() + start;
      feq_room_process(room, at.data(), frames);
    }
  }
};

/** Decibels of what differs, against what was expected. */
double error_db(const std::vector<float>& got, const std::vector<double>& want,
                size_t late) {
  double wrong = 0, whole = 0;
  for (size_t at = late; at < got.size(); ++at) {
    const double difference = got[at] - want[at - late];
    wrong += difference * difference;
    whole += want[at - late] * want[at - late];
  }
  return 10 * std::log10((wrong + 1e-30) / (whole + 1e-30));
}

void the_slow_way(uint32_t channels, uint32_t block, bool game) {
  const Recording recording = made(48000, channels == 2 ? 2 : 7, 1.0, 0.9, 7);
  Held held(recording, 48000, channels, block, game);
  const RoomRecordingData& data = *held.recording->data;
  constexpr size_t kInput = 900;
  Planar audio(channels, std::vector<float>(60000, 0.0f));
  Noise noise(99);
  const int surround[8] = {0, 1, 2, -1, 5, 6, 3, 4};
  std::vector<double> want[2] = {std::vector<double>(60000, 0.0),
                                 std::vector<double>(60000, 0.0)};
  for (uint32_t c = 0; c < channels; ++c) {
    const int speaker = channels == 2 ? static_cast<int>(c) : surround[c];
    if (speaker < 0) continue;
    for (size_t i = 0; i < kInput; ++i) {
      const float x = noise.next();
      audio[c][i + 300] = x;
      for (int ear = 0; ear < 2; ++ear) {
        const auto& h = data.path[speaker][ear];
        double* const out = want[ear].data() + i + 300;
        const size_t reach = std::min(h.size(), size_t{60000} - i - 300);
        for (size_t k = 0; k < reach; ++k) out[k] += double(x) * h[k];
      }
    }
  }
  held.run(audio);
  const uint32_t late = feq_room_latency_frames(held.room);
  const double left = error_db(audio[0], want[0], late);
  const double right = error_db(audio[1], want[1], late);
  const double control = error_db(audio[0], want[0], late + 1);
  const double crossed = error_db(audio[0], want[1], late);
  std::printf("%u channels, %u a block, game %d: %.1f / %.1f dB apart, one "
              "sample away %.1f, the other ear %.1f, delay %u\n",
              channels, block, game ? 1 : 0, left, right, control, crossed,
              late);
  check(left < -90 && right < -90, "the room is the convolution, both ears");
  check(control > -20 && crossed > -20, "and a wrong one would be told");
  check(late == (game ? 0u : feq_convolver_latency()),
        "with the Room's own delay, and none in game mode");
}

double loudness(const Planar& audio, double rate, size_t from) {
  FeqLoudnessAnalyzer* meter = feq_loudness_create(rate, 2);
  const float* const at[2] = {audio[0].data() + from, audio[1].data() + from};
  feq_loudness_feed(meter, at, static_cast<uint32_t>(audio[0].size() - from));
  const FeqLoudnessResult result = feq_loudness_finish(meter);
  feq_loudness_destroy(meter);
  return result.integrated_lufs;
}

/** The delay a faster output's room reports is the one it has. */
void the_delay_is_true() {
  Recording click{48000};
  for (int path = 0; path < 4; ++path) {
    click.paths[path].assign(480, 0.0f);
    click.paths[path][0] = path == 0 || path == 3 ? 1.0f : 0.001f;
  }
  bool true_everywhere = true;
  for (const bool game : {false, true})
    for (double rate : {48000.0, 96000.0, 192000.0, 384000.0}) {
      Held held(click, rate, 2, static_cast<uint32_t>(rate / 100), game);
      const uint32_t late = feq_room_latency_frames(held.room);
      // Slow enough to pass every converter whole.
      Planar audio(2, std::vector<float>(static_cast<size_t>(rate / 4)));
      for (size_t at = 0; at < audio[0].size(); ++at) {
        const double t = (double(at) / rate - 0.05) / 0.002;
        audio[0][at] = static_cast<float>(std::exp(-t * t));
      }
      held.run(audio);
      const size_t top = static_cast<size_t>(
          std::max_element(audio[0].begin(), audio[0].end()) -
          audio[0].begin());
      const double found = double(top) - 0.05 * rate;
      std::printf("%.0f Hz, game %d: says %u, is %.0f frames\n", rate,
                  game ? 1 : 0, late, found);
      true_everywhere = true_everywhere &&
                        std::fabs(found - late) <= 1 + rate / 48000 * 2;
    }
  check(true_everywhere, "the delay it reports is the delay it has");
}

/** Falling noise, half of it common to both sides, as a record is. */
Planar music(double rate, double seconds) {
  Planar out(2, std::vector<float>(static_cast<size_t>(rate * seconds)));
  Noise noise(5);
  double state[3] = {};
  const double slow = 1 - std::exp(-2 * kPi * 300 / rate);
  for (size_t at = 0; at < out[0].size(); ++at) {
    for (double& s : state) s += slow * (noise.next() - s);
    out[0][at] = static_cast<float>(0.5 * (state[0] + state[1]));
    out[1][at] = static_cast<float>(0.5 * (state[0] + state[2]));
  }
  return out;
}

void the_volume_stays() {
  const Recording recording = made(44100, 2, 0.8, 0.5, 21);
  double lowest = 100, highest = -100;
  for (double rate : {44100.0, 48000.0, 88200.0, 96000.0, 176400.0, 192000.0,
                      352800.0, 384000.0}) {
    Planar audio = music(rate, 3.0);
    const double before = loudness(audio, rate, static_cast<size_t>(rate));
    Held held(recording, rate, 2, static_cast<uint32_t>(rate / 100), false);
    held.run(audio);
    const double change =
        loudness(audio, rate, static_cast<size_t>(rate)) - before;
    std::printf("%.0f Hz: %+.2f dB with the room on\n", rate, change);
    lowest = std::min(lowest, change);
    highest = std::max(highest, change);
  }
  check(lowest > -1 && highest < 1, "as loud with the room as without it");
  check(highest - lowest < 0.3, "and the same at every rate");
}

double largest_step(const std::vector<float>& v, size_t from, size_t to) {
  double most = 0;
  for (size_t at = from + 1; at < to; ++at)
    most = std::max(most, std::fabs(double(v[at]) - v[at - 1]));
  return most;
}

/** A tone through a change made at one second: no step beyond the steady ones. */
template <typename Change>
void no_click(const char* what, Change change) {
  const Recording first = made(48000, 2, 1.0, 0.8, 3);
  Held held(first, 48000, 2, 480, false);
  Planar audio(2, std::vector<float>(48000 * 4));
  for (size_t at = 0; at < audio[0].size(); ++at)
    audio[0][at] = audio[1][at] =
        static_cast<float>(0.5 * std::sin(2 * kPi * 220.0 * double(at) / 48000));
  held.run(audio, 0, 67200);
  const std::unique_ptr<FeqRoomRecording, void (*)(FeqRoomRecording*)> kept(
      change(held), &feq_room_recording_destroy);
  held.run(audio, 67200);
  const double before = largest_step(audio[0], 57600, 67200);
  const double across = largest_step(audio[0], 67200, 81600);
  const double after = largest_step(audio[0], 144000, 192000);
  const double moved = std::fabs(after - before) / before;
  std::printf("%s: steps %.4f before, %.4f across, %.4f after\n", what, before,
              across, after);
  check(across < 1.05 * std::max(before, after), what);
  check(moved > 0.001, "and the change was heard");
}

void changes_fade() {
  no_click("another recording fades in", [](Held& held) {
    FeqRoomRecording* other = made(48000, 2, 0.6, 0.3, 77).prepare(48000);
    feq_room_set_recording(held.room, other);
    return other;
  });
  no_click("Space moves without a click", [](Held& held) {
    held.settings.early_reflection_db = -60;
    feq_room_configure(held.room, &held.settings);
    return static_cast<FeqRoomRecording*>(nullptr);
  });
  no_click("a room moved to a rebuilt chain keeps its tail", [](Held& held) {
    FeqRoom* fresh = feq_room_create(48000, 2, 480);
    const int pair[2] = {0, 1};
    feq_room_set_layout(fresh, pair, -1);
    held.settings.level_db[0] = held.settings.level_db[1] = -1;
    feq_room_configure(fresh, &held.settings);
    feq_room_set_recording(fresh, held.recording);
    feq_room_transfer(fresh, held.room);
    feq_room_destroy(held.room);
    held.room = fresh;
    return static_cast<FeqRoomRecording*>(nullptr);
  });
}

/** What the left speaker leaves in the ears after `from` seconds, in dB. */
double left_after(Held& held, double from) {
  Planar audio(2, std::vector<float>(72000, 0.0f));
  audio[0][0] = 1;
  held.run(audio);
  double sum = 0;
  for (const auto& ear : audio)
    for (size_t at = 512 + static_cast<size_t>(from * 48000); at < ear.size();
         ++at)
      sum += double(ear[at]) * ear[at];
  return 10 * std::log10(sum + 1e-30);
}

void the_dials_shape_it() {
  const Recording recording = made(48000, 2, 1.0, 0.9, 11);
  const auto with = [&](double space, double ambience, double decay) {
    Held held(recording, 48000, 2, 512, false);
    held.settings.early_reflection_db = space;
    held.settings.ambience_mix = ambience;
    held.settings.ambience_decay_s = decay;
    feq_room_configure(held.room, &held.settings);
    return std::pair{left_after(held, 0), left_after(held, 0.3)};
  };
  const auto open = with(0, 1, 1.8);
  const auto half = with(0, 0.5, 1.8);
  const auto shorter = with(0, 1, 0.3);
  const auto dry = with(-60, 1, 1.8);
  std::printf("after 300 ms: open %.1f, half the ambience %.1f, short tail "
              "%.1f, no space %.1f dB\n",
              open.second, half.second, shorter.second, dry.second);
  check(std::fabs(open.second - half.second - 6.02) < 0.1,
        "half the Ambience is half the tail");
  check(shorter.second < open.second - 20, "Tail length shortens it");
  check(dry.second < -200 && dry.first > -20, "no Space leaves the speaker");
}

void a_speaker_the_room_had_not() {
  const Recording recording = made(48000, 2, 0.5, 0.4, 13);
  Held held(recording, 48000, 8, 512, false);
  for (int channel : {2, 4, 5, 6, 7}) {
    Planar audio(8, std::vector<float>(24000, 0.0f));
    feq_room_reset_route(held.room);
    audio[channel][0] = 1;
    held.run(audio);
    double left = 0, right = 0;
    for (size_t at = 0; at < audio[0].size(); ++at) {
      left += double(audio[0][at]) * audio[0][at];
      right += double(audio[1][at]) * audio[1][at];
    }
    std::printf("channel %d through a stereo recording: %.3f / %.3f\n", channel,
                left, right);
    // Windows' order: rears on 4 and 5, sides on 6 and 7, left first.
    check(channel == 2 ? std::fabs(left / right - 1) < 0.2
          : channel % 2 == 0 ? left > 2 * right : right > 2 * left,
          "it is played by the nearest speaker there was");
  }
}

void damaged_ones_are_refused() {
  const Recording good = made(48000, 2, 0.1, 0.1, 17);
  const auto refused = [](const Recording& recording, double stream = 48000) {
    FeqRoomRecording* got = recording.prepare(stream);
    feq_room_recording_destroy(got);
    return got == nullptr;
  };
  check(!refused(good), "a good one is taken");
  Recording bad = good;
  bad.paths[1][100] = std::numeric_limits<float>::quiet_NaN();
  check(refused(bad), "not a number");
  bad = good;
  bad.paths[0][5] = 1e9f;
  check(refused(bad), "a sample no response has");
  bad = good;
  std::fill(bad.paths[2].begin(), bad.paths[2].end(), 0.0f);
  check(refused(bad), "a silent ear");
  bad = good;
  bad.paths[3].clear();
  check(refused(bad), "a speaker with one ear");
  bad = good;
  bad.paths[0].clear();
  bad.paths[1].clear();
  check(feq_room_recording_create(48000, 48000, 4800, nullptr) == nullptr &&
            refused(bad), "no front pair");
  bad = good;
  bad.rate = 0;
  check(refused(bad), "no rate");
  check(refused(good, 22050), "an output the Room does not play");
  bad = good;
  for (int i = 0; i < 4; ++i) bad.paths[i].resize(48000 * 7, 0.001f);
  check(refused(bad), "seven seconds");
  Recording tiny{48000};
  for (int i = 0; i < 4; ++i) tiny.paths[i] = {1.0f, 0.5f, 0.1f};
  Held held(tiny, 48000, 2, 512, true);
  Planar audio(2, std::vector<float>(2048, 0.25f));
  held.run(audio);
  check(held.recording != nullptr && std::fabs(audio[0][1500]) > 0.05f,
        "three samples, in game mode, still play");
  Held other(good, 48000, 2, 512, false);
  FeqRoomRecording* again = good.prepare(48000);
  FeqRoomRecording* another = made(48000, 2, 0.1, 0.1, 18).prepare(48000);
  check(again->data->content == other.recording->data->content &&
            another->data->content != again->data->content,
        "the same samples have one name, others another");
  feq_room_recording_destroy(again);
  feq_room_recording_destroy(another);
  // A 96 kHz output plays at 48 inside, so its recording is this room's too.
  FeqRoomRecording* same = good.prepare(96000);
  check(feq_room_set_recording(other.room, same) == 1,
        "one for an output twice as fast is taken");
  feq_room_recording_destroy(same);
  FeqRoomRecording* faster = good.prepare(88200);
  check(feq_room_set_recording(other.room, faster) == 0,
        "one prepared for another rate");
  feq_room_recording_destroy(faster);
}

/**
 * This thread's own work, in millions of cycles where Windows counts them: a
 * wall clock on a shared machine reads being interrupted as work.
 */
double work_done() {
#ifdef _WIN32
  ULONG64 cycles = 0;
  QueryThreadCycleTime(GetCurrentThread(), &cycles);
  return static_cast<double>(cycles) * 1e-6;
#else
  return std::chrono::duration<double, std::milli>(
             std::chrono::steady_clock::now().time_since_epoch())
      .count();
#endif
}

/** Each block's work through `room`, after its histories have filled. */
std::vector<double> work_of(FeqRoom* room, uint32_t channels, uint32_t block) {
  Planar audio(channels, std::vector<float>(block));
  std::vector<float*> at(channels);
  std::vector<double> took;
  Noise noise(3);
  for (int turn = 0; turn < 400; ++turn) {
    for (uint32_t c = 0; c < channels; ++c) {
      for (float& x : audio[c]) x = 0.1f * noise.next();
      at[c] = audio[c].data();
    }
    const double before = work_done();
    feq_room_process(room, at.data(), block);
    if (turn >= 150) took.push_back(work_done() - before);
  }
  std::sort(took.begin(), took.end());
  return took;
}

/**
 * Printed, not checked, beside the room the app makes itself: what matters is
 * how much more a second of recording asks than what already ships.
 */
void what_it_costs() {
  std::vector<float> head(24 * 512, 0.0f);
  Noise noise(8);
  for (float& tap : head) tap = 0.05f * noise.next();
  for (uint32_t channels : {2u, 8u})
    for (double rate : {48000.0, 96000.0, 192000.0, 384000.0}) {
      const Recording recording =
          made(48000, channels == 2 ? 2 : 7, 1.0, 0.9, 1);
      const auto block = static_cast<uint32_t>(rate / 100);
      Held held(recording, rate, channels, block, false);
      const auto played = work_of(held.room, channels, block);
      FeqRoom* own = feq_room_create(rate, channels, block);
      const int surround[8] = {0, 1, 2, -1, 5, 6, 3, 4};
      feq_room_set_layout(own, surround, channels == 2 ? -1 : 3);
      feq_room_set_head(own, head.data(), head.data(), 24, 512, 0);
      FeqRoomSettings settings = held.settings;
      settings.renderer_version = 2;
      feq_room_configure(own, &settings);
      const auto made_here = work_of(own, channels, block);
      feq_room_destroy(own);
      std::printf("cost of 10 ms, %u channels at %.0f Hz: recorded %.2f (98%% "
                  "%.2f), the app's own room %.2f (98%% %.2f) million cycles\n",
                  channels, rate, played[played.size() / 2],
                  played[played.size() * 98 / 100],
                  made_here[made_here.size() / 2],
                  made_here[made_here.size() * 98 / 100]);
    }
}

}  // namespace

int main() {
  the_slow_way(2, 512, false);
  the_slow_way(2, 441, false);
  the_slow_way(2, 480, true);
  the_slow_way(8, 480, false);
  the_delay_is_true();
  the_volume_stays();
  changes_fade();
  the_dials_shape_it();
  a_speaker_the_room_had_not();
  damaged_ones_are_refused();
  what_it_costs();
  return finish();
}
