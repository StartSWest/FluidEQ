/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "room_recording.h"

#include <algorithm>
#include <cmath>
#include <cstring>
#include <initializer_list>
#include <new>

#include "fluideq/convolver.h"
#include "fluideq/resampler.h"

namespace {

constexpr double kPi = 3.14159265358979323846;
/** Longest kernel played; a hall longer than this is faded out by then. */
constexpr double kMaxPlayedSeconds = 2.5;
/** Kept in front of the first sound: a converter rings before its peak. */
constexpr double kLeadSeconds = 0.0005;
/** What is left of the energy where a recording is cut: 70 dB down. */
constexpr double kTailFloor = 1e-7;
constexpr double kCutFadeSeconds = 0.005;
/**
 * Direct sound, first reflections, late sound. A speaker's own response and
 * the head's are over within 2.5 ms, and the ear stops hearing separate
 * reflections as part of the source at about 50 ms.
 */
constexpr double kDirectSeconds = 0.0025, kDirectFadeSeconds = 0.0015;
constexpr double kLateSeconds = 0.050, kLateFadeSeconds = 0.020;
/** The Room's own top for Tail tone, which for a recording means untouched. */
constexpr double kToneOpenHz = 12000.0;

double raised(double at) {
  if (at <= 0) return 0;
  if (at >= 1) return 1;
  return 0.5 - 0.5 * std::cos(kPi * at);
}

/**
 * A response at another rate is a FILTER at another rate: its taps shrink as
 * their number grows. Resampled as if it were a sound, the Room played 6 dB
 * louder at 96 kHz than at 48 (`room-engine.md`).
 */
bool convert(const float* taps, uint32_t count, double from, double to,
             std::vector<float>& out) {
  if (from == to) {
    out.assign(taps, taps + count);
    return true;
  }
  FeqResampler* state = feq_resampler_create(from, to, 1);
  if (state == nullptr) return false;
  out.assign(static_cast<size_t>(std::ceil(count * to / from)) +
                 FEQ_RESAMPLER_TAPS, 0.0f);
  uint32_t taken = 0, written = 0;
  const uint32_t room = static_cast<uint32_t>(out.size());
  while (taken < count && written < room) {
    const float* const in[1] = {taps + taken};
    float* const into[1] = {out.data() + written};
    uint32_t consumed = 0;
    const uint32_t made =
        feq_resample(state, in, count - taken, into, room - written, &consumed);
    if (made == 0 && consumed == 0) break;
    taken += consumed;
    written += made;
  }
  while (written < room) {
    float* const into[1] = {out.data() + written};
    const uint32_t made = feq_resampler_flush(state, into, room - written);
    if (made == 0) break;
    written += made;
  }
  feq_resampler_destroy(state);
  const float scale = static_cast<float>(from / to);
  for (float& tap : out) tap *= scale;
  return written > 0;
}

/**
 * How loud an ear finds a band of ordinary music: a falling spectrum through
 * the shape of BS.1770's weighting. Near enough to it to weigh one filter
 * against another; the loudness meter holds the result in the test.
 */
double ear_weight(double hz) {
  if (hz < 30 || hz > 16000) return 0;
  const double low = hz * hz / (hz * hz + 38.0 * 38.0);
  const double high = std::pow(hz / 1500.0, 4);
  return low * low * (1 + 1.512 * high / (1 + high)) / hz;
}

/** The gain that makes the front pair as loud as the sound with no Room. */
double matching_gain(const RoomRecordingData& data) {
  uint32_t size = 1024;
  while (size < data.taps) size *= 2;
  std::vector<double> re[2][2], im[2][2];
  for (int speaker = 0; speaker < 2; ++speaker)
    for (int ear = 0; ear < 2; ++ear) {
      auto& r = re[speaker][ear];
      r.assign(size, 0.0);
      im[speaker][ear].assign(size, 0.0);
      std::copy(data.path[speaker][ear].begin(), data.path[speaker][ear].end(),
                r.begin());
      feq_fft_in_place(r.data(), im[speaker][ear].data(), size, 0);
    }
  double dry = 0, wet = 0;
  for (uint32_t bin = 1; bin < size / 2; ++bin) {
    const double weight = ear_weight(bin * data.rate / size);
    dry += 2 * weight;
    for (int ear = 0; ear < 2; ++ear) {
      const double lr = re[0][ear][bin], li = im[0][ear][bin];
      const double rr = re[1][ear][bin], ri = im[1][ear][bin];
      // A record is part one voice in both channels and part two different
      // sides: half of each, because the first adds up as pressure and the
      // second as energy.
      const double apart = lr * lr + li * li + rr * rr + ri * ri;
      const double together = (lr + rr) * (lr + rr) + (li + ri) * (li + ri);
      wet += 0.5 * weight * (apart + together);
    }
  }
  return wet > 0 ? std::sqrt(dry / wet) : 0;
}

/** Takes the common silence off, cuts the empty end, and reads the decay. */
bool trim(RoomRecordingData& data) {
  const size_t length = data.path[0][0].size();
  std::vector<double> left_after(length + 1, 0.0);
  size_t lead = length;
  for (int speaker = 0; speaker < FEQ_ROOM_SPEAKERS; ++speaker) {
    if (!data.has(speaker)) continue;
    size_t first = length;
    for (const auto& ear : data.path[speaker]) {
      float peak = 0;
      for (float tap : ear) peak = std::max(peak, std::fabs(tap));
      if (!(peak > 0)) return false;
      size_t at = 0;
      while (std::fabs(ear[at]) < 0.1f * peak) ++at;
      first = std::min(first, at);
      for (size_t i = 0; i < length; ++i)
        left_after[i] += double(ear[i]) * ear[i];
    }
    data.onset[speaker] = static_cast<uint32_t>(first);
    lead = std::min(lead, first);
  }
  for (size_t i = length; i-- > 0;) left_after[i] += left_after[i + 1];
  const size_t kept = static_cast<size_t>(kLeadSeconds * data.rate);
  const size_t start = lead > kept ? lead - kept : 0;
  const double whole = left_after[start];
  if (!(whole > 0) || !std::isfinite(whole)) return false;
  const auto falls_to = [&](double part) {
    size_t at = start;
    while (at < length && left_after[at] > whole * part) ++at;
    return at;
  };
  const size_t longest =
      start + static_cast<size_t>(kMaxPlayedSeconds * data.rate);
  const size_t end =
      std::max(start + 1, std::min({length, longest, falls_to(kTailFloor)}));
  // Twenty decibels of the fall, after the direct sound's own five, times
  // three: how every room's reverberation time is read.
  data.decay_s = 3.0 *
                 double(falls_to(0.0031622776601683794) -
                        falls_to(0.31622776601683794)) / data.rate;
  data.taps = static_cast<uint32_t>(end - start);
  const uint32_t fade = std::min<uint32_t>(
      data.taps / 4, static_cast<uint32_t>(kCutFadeSeconds * data.rate));
  for (int speaker = 0; speaker < FEQ_ROOM_SPEAKERS; ++speaker) {
    if (!data.has(speaker)) continue;
    data.onset[speaker] -= static_cast<uint32_t>(start);
    for (auto& ear : data.path[speaker]) {
      std::vector<float> cut(ear.begin() + static_cast<ptrdiff_t>(start),
                             ear.begin() + static_cast<ptrdiff_t>(end));
      if (end < length)
        for (uint32_t i = 0; i < fade; ++i)
          cut[data.taps - 1 - i] *= static_cast<float>(raised(double(i) / fade));
      ear.swap(cut);
    }
  }
  return true;
}

/** FNV-1a over the samples as they will be played. */
uint64_t content_of(const RoomRecordingData& data) {
  uint64_t hash = 1469598103934665603ull;
  const auto add = [&hash](uint32_t value) {
    hash = (hash ^ value) * 1099511628211ull;
  };
  for (int speaker = 0; speaker < FEQ_ROOM_SPEAKERS; ++speaker) {
    add(data.has(speaker) ? 1u : 0u);
    for (const auto& ear : data.path[speaker])
      for (const float tap : ear) {
        uint32_t bits = 0;
        std::memcpy(&bits, &tap, sizeof(bits));
        add(bits);
      }
  }
  return hash;
}

struct Share {
  int speaker;
  double weight;
};

/** Which recorded speakers play one: itself, or who stands nearest to it. */
int shares_of(const RoomRecordingData& data, int speaker, Share out[2]) {
  constexpr double kHalfPower = 0.70710678118654752440;
  if (data.has(speaker)) {
    out[0] = {speaker, 1.0};
    return 1;
  }
  if (speaker == 2) {
    out[0] = {0, kHalfPower};
    out[1] = {1, kHalfPower};
    return 2;
  }
  // Sides and rears answer for each other, then the front of the same side.
  const int other = speaker < 5 ? speaker + 2 : speaker - 2;
  out[0] = data.has(other) ? Share{other, 1.0}
                           : Share{(speaker + 1) % 2, kHalfPower};
  return 1;
}

}  // namespace

void room_recording_speaker(const RoomRecordingData& data,
                            const FeqRoomSettings& settings, int speaker,
                            double gain, float* left, float* right) {
  std::fill(left, left + data.taps, 0.0f);
  std::fill(right, right + data.taps, 0.0f);
  const double space = settings.early_reflection_db <= -60
                           ? 0.0
                           : std::pow(10.0, settings.early_reflection_db / 20);
  const double late = space * settings.ambience_mix;
  const bool shorter =
      data.decay_s > 0 && settings.ambience_decay_s < data.decay_s;
  const double fall =
      shorter ? std::log(1000.0) *
                    (1 / settings.ambience_decay_s - 1 / data.decay_s) /
                    data.rate
              : 0;
  const bool softer = settings.ambience_damping_hz < kToneOpenHz;
  const double tone =
      1 - std::exp(-2 * kPi * settings.ambience_damping_hz / data.rate);
  const bool whole = space == 1 && late == 1 && !shorter && !softer;
  Share share[2];
  const int count = shares_of(data, speaker, share);
  for (int which = 0; which < count; ++which) {
    const double scale = gain * share[which].weight;
    const double onset = data.onset[share[which].speaker] / data.rate;
    for (int ear = 0; ear < 2; ++ear) {
      const std::vector<float>& from = data.path[share[which].speaker][ear];
      float* const into = ear == 0 ? left : right;
      double state = 0;
      for (uint32_t at = 0; at < data.taps; ++at) {
        const double tap = from[at];
        if (whole) {
          into[at] += static_cast<float>(scale * tap);
          continue;
        }
        const double since = at / data.rate - onset;
        const double direct =
            1 - raised((since - kDirectSeconds) / kDirectFadeSeconds);
        const double far = raised((since - kLateSeconds) / kLateFadeSeconds);
        double tail = tap * far;
        if (softer) {
          state += tone * (tail - state);
          tail = state;
        }
        if (shorter && since > kLateSeconds)
          tail *= std::exp(-fall * (since - kLateSeconds) * data.rate);
        into[at] += static_cast<float>(
            scale * (tap * direct + space * tap * (1 - direct - far) +
                     late * tail));
      }
    }
  }
}

extern "C" {

double feq_room_recording_rate(double stream_rate) {
  for (const double rate : {44100.0, 48000.0})
    for (const double times : {1.0, 2.0, 4.0, 8.0})
      if (stream_rate == rate * times) return rate;
  return 0;
}

FeqRoomRecording* feq_room_recording_create(double source_rate,
                                            double stream_rate, uint32_t taps,
                                            const float* const* paths) {
  if (paths == nullptr || !std::isfinite(source_rate) || source_rate < 8000 ||
      source_rate > 384000 || taps == 0 ||
      taps > source_rate * FEQ_ROOM_RECORDING_MAX_SECONDS) {
    return nullptr;
  }
  const double rate = feq_room_recording_rate(stream_rate);
  if (!(rate > 0) || paths[0] == nullptr || paths[2] == nullptr) return nullptr;
  for (int speaker = 0; speaker < FEQ_ROOM_SPEAKERS; ++speaker) {
    const float* const* ears = paths + 2 * speaker;
    if ((ears[0] == nullptr) != (ears[1] == nullptr)) return nullptr;
    for (int ear = 0; ears[0] != nullptr && ear < 2; ++ear)
      for (uint32_t at = 0; at < taps; ++at)
        // Ten thousand is 80 dB over full scale: no response, a damaged file.
        if (!std::isfinite(ears[ear][at]) || std::fabs(ears[ear][at]) > 1e4f)
          return nullptr;
  }
  try {
    auto data = std::make_shared<RoomRecordingData>();
    data->rate = rate;
    for (int path = 0; path < 2 * FEQ_ROOM_SPEAKERS; ++path)
      if (paths[path] != nullptr &&
          !convert(paths[path], taps, source_rate, data->rate,
                   data->path[path / 2][path % 2]))
        return nullptr;
    if (!trim(*data)) return nullptr;
    const double gain = matching_gain(*data);
    if (!(gain > 0) || !std::isfinite(gain)) return nullptr;
    for (auto& speaker : data->path)
      for (auto& ear : speaker)
        for (float& tap : ear) tap = static_cast<float>(tap * gain);
    data->content = content_of(*data);
    return new FeqRoomRecording{std::move(data)};
  } catch (const std::bad_alloc&) {
    return nullptr;
  }
}

void feq_room_recording_destroy(FeqRoomRecording* recording) {
  delete recording;
}

uint32_t feq_room_recording_speakers(const FeqRoomRecording* recording) {
  uint32_t mask = 0;
  for (int speaker = 0; recording != nullptr && speaker < FEQ_ROOM_SPEAKERS;
       ++speaker)
    if (recording->data->has(speaker)) mask |= 1u << speaker;
  return mask;
}

double feq_room_recording_seconds(const FeqRoomRecording* recording) {
  return recording == nullptr ? 0
                              : recording->data->taps / recording->data->rate;
}

double feq_room_recording_decay(const FeqRoomRecording* recording) {
  return recording == nullptr ? 0 : recording->data->decay_s;
}

}  // extern "C"
