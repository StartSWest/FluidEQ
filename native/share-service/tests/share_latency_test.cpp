/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

// Each link's lag (`lan_latency.h`), held to the TypeScript's own cases
// (`remoteAudioLatency.test.ts`): two computers with unrelated clocks agree
// on both directions, an older peer that only echoes leaves its side
// unknown, probes are coalesced to one a second and skipped under
// backpressure, stale or foreign replies count for nothing, a closed meter
// sends nothing, and a failed write never reaches the link.

#include <cmath>
#include <cstdio>
#include <functional>
#include <optional>
#include <stdexcept>
#include <string>
#include <vector>

#include "fluideq/share/lan_protocol.h"
#include "lan_latency.h"

namespace {

namespace lan = feq::share::lan;
using feq::share::service::LanLatency;
using Bytes = LanLatency::Bytes;

int failures = 0;

void check(bool ok, const std::string& what) {
  if (!ok) {
    std::printf("FAIL: %s\n", what.c_str());
    ++failures;
  }
}

bool same(const std::optional<double>& value, double expected) {
  return value && std::abs(*value - expected) < 1e-9;
}

/** A link as the test drives it: its pings kept, its later work queued. */
struct Fake {
  double clock = 0;
  bool open = true;
  std::size_t buffered = 0;
  bool throw_on_ping = false;
  std::vector<Bytes> pings;
  std::vector<std::function<void()>> later;
  std::optional<LanLatency> meter;

  explicit Fake(const lan::Key& key) {
    meter.emplace(
        LanLatency::Link{
            [this] { return open && buffered == 0; },
            [this](Bytes payload) {
              if (throw_on_ping) {
                throw std::runtime_error("telemetry failed");
              }
              pings.push_back(std::move(payload));
            },
            [this](std::function<void()> task) {
              later.push_back(std::move(task));
            }},
        key, [this] { return clock; });
  }

  /** `setImmediate` having run. */
  void tick() {
    auto tasks = std::move(later);
    later.clear();
    for (auto& task : tasks) {
      task();
    }
  }
};

const lan::Key key = lan::key_from_secret("latency-test-session");

void both_ends_report() {
  Fake a(key);
  Fake b(key);
  a.clock = 10'000;
  b.clock = 500'000;
  a.meter->playback(80);
  b.meter->playback(300);
  check(!a.meter->sample().incoming_lag_ms, "nothing before a round trip");
  b.meter->sample();
  check(a.pings.empty(), "no probe before the turn ends");
  a.tick();
  b.tick();
  check(a.pings.size() == 1 && b.pings.size() == 1, "one probe each");
  check(a.pings[0].size() <= 125, "a probe fits a control frame");
  a.meter->received_ping(b.pings[0]);
  b.meter->received_ping(a.pings[0]);
  a.clock = 10'008;
  b.clock = 500'008;
  a.meter->received_pong(a.pings[0]);
  b.meter->received_pong(b.pings[0]);
  const auto at_a = a.meter->sample();
  const auto at_b = b.meter->sample();
  check(same(at_a.incoming_lag_ms, 84) && same(at_a.outgoing_lag_ms, 304),
        "A: its own playback and B's, each plus half the round trip");
  check(same(at_b.incoming_lag_ms, 304) && same(at_b.outgoing_lag_ms, 84),
        "B: the mirror of A, whatever its clock reads");
}

void older_peer_only_echoes() {
  Fake link(key);
  link.meter->playback(42);
  link.meter->sample();
  link.tick();
  link.clock = 10;
  link.meter->received_pong(link.pings[0]);
  const auto lag = link.meter->sample();
  check(same(lag.incoming_lag_ms, 47), "this end's lag is known");
  check(!lag.outgoing_lag_ms, "the other end's is never guessed");
}

void probes_are_bounded() {
  Fake link(key);
  for (int i = 0; i < 1'000; i += 1) {
    link.meter->sample();
  }
  check(link.pings.empty(), "nothing goes inside the turn");
  link.tick();
  check(link.pings.size() == 1, "a thousand reports, one probe");
  link.clock = 999;
  link.meter->sample();
  link.tick();
  check(link.pings.size() == 1, "not twice inside a second");
  link.clock = 1'000;
  link.buffered = 1;
  link.meter->sample();
  link.tick();
  check(link.pings.size() == 1, "none while sound waits to go out");
  link.buffered = 0;
  link.meter->sample();
  link.tick();
  check(link.pings.size() == 2, "the next once the link is clear");
}

void stale_and_foreign_replies() {
  Fake link(key);
  link.meter->playback(40);
  link.meter->sample();
  link.tick();
  link.clock = 4;
  const std::string unrelated = "unrelated";
  link.meter->received_pong(Bytes(unrelated.begin(), unrelated.end()));
  link.meter->received_ping(Bytes(60, 0));
  check(!link.meter->sample().incoming_lag_ms,
        "a pong that is not our probe measures nothing");
  link.meter->received_pong(link.pings[0]);
  check(same(link.meter->sample().incoming_lag_ms, 42), "ours does");
  link.clock = 3'005;
  const auto stale = link.meter->sample();
  check(!stale.incoming_lag_ms && !stale.outgoing_lag_ms,
        "three seconds on, nothing is fresh");
}

void closed_sends_nothing() {
  Fake link(key);
  link.meter->sample();
  link.meter->close();
  link.tick();
  check(link.pings.empty(), "a closed meter's queued probe never goes");
  Fake gone(key);
  gone.meter->sample();
  gone.meter.reset();
  gone.tick();
  check(gone.pings.empty(), "nor one whose meter is gone");
}

void failed_write_stays_telemetry() {
  Fake link(key);
  link.throw_on_ping = true;
  link.meter->sample();
  bool threw = false;
  try {
    link.tick();
  } catch (const std::exception&) {
    threw = true;
  }
  check(!threw, "a failed probe never reaches the link");
  check(!link.meter->sample().incoming_lag_ms, "and measures nothing");
}

}  // namespace

int main() {
  both_ends_report();
  older_peer_only_echoes();
  probes_are_bounded();
  stale_and_foreign_replies();
  closed_sends_nothing();
  failed_write_stays_telemetry();
  if (failures != 0) {
    std::printf("%d failure(s)\n", failures);
    return 1;
  }
  std::printf("share latency: both directions, as the TypeScript measures\n");
  return 0;
}
