/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "lan_latency.h"

#include <cmath>
#include <cstring>
#include <exception>
#include <limits>

namespace feq::share::service {
namespace {

namespace lan = feq::share::lan;

/** "FQL1" read little-endian: the probe's own mark (`MAGIC`). */
constexpr std::uint32_t kMagic = 0x314c5146;
constexpr std::size_t kPayloadBytes = 28;
constexpr double kReportMs = 1'000;
constexpr double kFreshMs = 3'000;
/** The longest playback delay believed, from either end. */
constexpr double kMaxPlaybackMs = 60'000;

std::uint32_t read_u32(const std::vector<std::uint8_t>& bytes,
                       std::size_t at) {
  std::uint32_t value = 0;
  std::memcpy(&value, bytes.data() + at, 4);
  return value;
}

double read_f64(const std::vector<std::uint8_t>& bytes, std::size_t at) {
  double value = 0;
  std::memcpy(&value, bytes.data() + at, 8);
  return value;
}

void write_u32(std::vector<std::uint8_t>& bytes, std::size_t at,
               std::uint32_t value) {
  std::memcpy(bytes.data() + at, &value, 4);
}

void write_f64(std::vector<std::uint8_t>& bytes, std::size_t at,
               double value) {
  std::memcpy(bytes.data() + at, &value, 8);
}

bool believable(double ms) {
  return std::isfinite(ms) && ms >= 0 && ms <= kMaxPlaybackMs;
}

}  // namespace

double LanLatency::steady_milliseconds() {
  return std::chrono::duration<double, std::milli>(
             std::chrono::steady_clock::now().time_since_epoch())
      .count();
}

LanLatency::LanLatency(Link link, const lan::Key& key,
                       std::function<double()> now)
    : state_(std::make_shared<State>()) {
  state_->link = std::move(link);
  state_->key = key;
  state_->now = std::move(now);
}

void LanLatency::received_ping(const Bytes& packet) {
  if (!state_->live) {
    return;
  }
  // Optional telemetry never closes or stalls an otherwise valid link: a
  // payload that is not a probe of ours is simply not one.
  try {
    const auto opened = lan::open_packet(packet, state_->key);
    if (!opened || opened->kind != lan::kPacketSignal ||
        opened->clear.size() != kPayloadBytes ||
        read_u32(opened->clear, 0) != kMagic) {
      return;
    }
    const double ms = read_f64(opened->clear, 12);
    state_->remote = believable(ms)
                         ? std::optional<Reading>(Reading{ms, state_->now()})
                         : std::nullopt;
  } catch (const std::exception&) {
    return;
  }
}

void LanLatency::received_pong(const Bytes& packet) {
  State& state = *state_;
  if (!state.live || !state.pending || *state.pending != packet) {
    return;
  }
  const double at = state.now();
  const double elapsed = at - state.sent_at;
  state.pending.reset();
  state.round_trip = elapsed >= 0 && elapsed <= kFreshMs
                         ? std::optional<Reading>(Reading{elapsed, at})
                         : std::nullopt;
}

void LanLatency::playback(double milliseconds) {
  if (believable(milliseconds)) {
    state_->local = Reading{milliseconds, state_->now()};
  }
}

void LanLatency::probe(const std::shared_ptr<State>& shared) {
  State& state = *shared;
  state.scheduled = false;
  if (!state.live || !state.link.writable()) {
    return;
  }
  state.last_probe = state.now();
  const auto fresh_local =
      state.local && state.last_probe - state.local->at <= kFreshMs
          ? state.local->ms
          : -1.0;
  std::vector<std::uint8_t> clear(kPayloadBytes, 0);
  write_u32(clear, 0, kMagic);
  write_f64(clear, 4, state.last_probe);
  write_f64(clear, 12, fresh_local);
  // Reserved for versioned telemetry; the whole payload is authenticated.
  write_f64(clear, 20, 0);
  try {
    Bytes sealed = lan::seal_packet(lan::kPacketSignal, clear, state.key);
    state.pending = sealed;
    state.sent_at = state.last_probe;
    state.link.ping(std::move(sealed));
  } catch (const std::exception&) {
    state.pending.reset();
  }
}

LanLatency::Sample LanLatency::sample() {
  State& state = *state_;
  const double at = state.now();
  if (state.live && !state.scheduled && at - state.last_probe >= kReportMs) {
    state.scheduled = true;
    std::weak_ptr<State> weak = state_;
    state.link.later([weak] {
      if (const auto shared = weak.lock()) {
        probe(shared);
      }
    });
  }
  const auto fresh = [at](const std::optional<Reading>& reading)
      -> std::optional<double> {
    if (reading && at - reading->at <= kFreshMs) {
      return reading->ms;
    }
    return std::nullopt;
  };
  const auto rtt = fresh(state.round_trip);
  const auto incoming = fresh(state.local);
  const auto outgoing = fresh(state.remote);
  Sample lag;
  if (rtt && incoming) {
    lag.incoming_lag_ms = *incoming + *rtt / 2;
  }
  if (rtt && outgoing) {
    lag.outgoing_lag_ms = *outgoing + *rtt / 2;
  }
  return lag;
}

void LanLatency::close() {
  if (!state_) {
    return;
  }
  state_->live = false;
  state_->pending.reset();
}

}  // namespace feq::share::service
