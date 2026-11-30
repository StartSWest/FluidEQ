/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#pragma once

/**
 * How far behind each computer's sound plays at the other end, for the
 * Share Audio rows: `remoteAudioLatency.ts`, byte for byte on the wire.
 *
 * Display telemetry only — no sound, no rescheduling, no extra buffering. A
 * WebSocket ping whose payload is a sealed control packet measures the
 * round trip without comparing two computers' clocks, and carries this
 * end's own playback delay (what its player says is buffered plus what the
 * output holds) to the other, which answers it with the pong the protocol
 * requires. Half the round trip is an estimate: an asymmetric route and
 * buffering nobody reports cannot become an exact acoustic figure.
 *
 * A probe goes at most once a second, after whatever this turn of the loop
 * delivers, and never while sound waits to go out on the link. An older
 * FluidEQ only echoes the probe: its outgoing lag is then unknown, never
 * guessed.
 */

#include <chrono>
#include <cstdint>
#include <functional>
#include <limits>
#include <memory>
#include <optional>
#include <vector>

#include "fluideq/share/lan_protocol.h"

namespace feq::share::service {

class LanLatency {
 public:
  using Bytes = std::vector<std::uint8_t>;

  /** What the meter needs of its link, so a test can stand in for one. */
  struct Link {
    /** Open, with nothing waiting to go out (`bufferedAmount === 0`). */
    std::function<bool()> writable;
    std::function<void(Bytes)> ping;
    /** Runs `task` after this turn of the loop (`setImmediate`). */
    std::function<void(std::function<void()>)> later;
  };

  struct Sample {
    std::optional<double> incoming_lag_ms;
    std::optional<double> outgoing_lag_ms;
  };

  /** `now` in milliseconds, as `performance.now()` counts them. */
  LanLatency(Link link, const share::lan::Key& key,
             std::function<double()> now = steady_milliseconds);
  ~LanLatency() { close(); }
  LanLatency(const LanLatency&) = delete;
  LanLatency& operator=(const LanLatency&) = delete;

  /** The other end's probe: its own playback delay, when it has one. */
  void received_ping(const Bytes& packet);
  /** The echo of this end's probe: the round trip. */
  void received_pong(const Bytes& packet);
  /** This end's playback delay for the other end's sound, as reported. */
  void playback(double milliseconds);
  /**
   * Both lags, where fresh reports make them known, and a probe asked for
   * if a second has passed since the last: called by the network meter's
   * existing quarter-second reports.
   */
  Sample sample();
  /** No probe goes after this, and nothing heard counts. */
  void close();

  static double steady_milliseconds();

 private:
  struct Reading {
    double ms;
    double at;
  };
  struct State {
    Link link;
    share::lan::Key key;
    std::function<double()> now;
    bool live = true;
    bool scheduled = false;
    double last_probe = -std::numeric_limits<double>::infinity();
    std::optional<Bytes> pending;
    double sent_at = 0;
    std::optional<Reading> round_trip;
    std::optional<Reading> local;
    std::optional<Reading> remote;
  };

  static void probe(const std::shared_ptr<State>& state);

  std::shared_ptr<State> state_;
};

}  // namespace feq::share::service
