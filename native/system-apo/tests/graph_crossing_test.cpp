/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A switch that moves the sound in time crosses over rather than jumping.
 *
 * Each preset carries its own Maximizer look-ahead, None switches the rack
 * off, Game mode and the curves stage change the delay too, so most preset
 * switches hand the sound to a graph that delays it differently — and the
 * graph used to take over sample for sample, its first sample out some other
 * moment of the music: -24 to -30 dBFS above 5 kHz on 534 of 636 switches
 * between the factory chains (2026-09-25). The graph before now plays on
 * while the new one fills, and the two cross (`graph.h`). Measured as the
 * loudest millisecond above 5 kHz around the switch against the loudest the
 * two graphs put there while steady, under four low tones; each case beside
 * its control, the same two graphs' steady outputs spliced at the same
 * sample.
 *
 * One filter switched and nothing else is not two graphs: the rack goes on and
 * that stage alone crosses, inside it (`Graph::stage_from`,
 * `feq_chain_transfer_crossing`). What stays a crossing of the whole graph is
 * everything that moves more than one stage: the rack itself, Auto normalize,
 * a preset.
 */

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <memory>
#include <string>
#include <utility>
#include <vector>

#include "../src/dsp_chain.h"
#include "../src/graph_reclaim.h"
#include "../src/level_mailbox.h"
#include "../src/source_analysis.h"
#include "dsp_chain_fixture.h"
#include "graph_test_support.h"

using fluideq_engine::Graph;
using fluideq_engine::OwnedGraph;
using fluideq_engine::reclaim_graphs;
using fluideq_engine_test::chain_with;
using fluideq_engine_test::kBandCount;
using fluideq_engine_test::kEqEnabled;
using fluideq_engine_test::kExciterEnabled;
using fluideq_engine_test::kMaximizerCeilingDb;
using fluideq_engine_test::kMaximizerDriveDb;
using fluideq_engine_test::kMaximizerEnabled;
using fluideq_engine_test::kMaximizerLookAheadMs;
using fluideq_engine_test::kNormalizerModeFromEnd;
using fluideq_engine_test::kPi;
using fluideq_engine_test::kRackEnabled;
using fluideq_engine_test::kRate;
using fluideq_engine_test::reference_values;
using fluideq_engine_test::report;

namespace {

constexpr uint32_t kBlock = 480;
constexpr uint32_t kBefore = kRate;            // a second of the first graph
constexpr uint32_t kAfter = kRate * 6 / 10;    // 600 ms of what follows
constexpr double kAllowedDb = 6.0;
constexpr double kControlDb = 20.0;
/** Auto normalize on, as the app writes every configuration. */
constexpr const char* kEq = "# FluidEQAutoPreamp: ON\r\nPreamp: 0 dB\r\n";

std::vector<double> rack(double look_ahead_ms) {
  std::vector<double> values = reference_values();
  values[kExciterEnabled] = 0.0;  // it adds a top of its own to the tones
  values[kMaximizerEnabled] = 1.0;
  values[kMaximizerDriveDb] = 0.0;
  values[kMaximizerCeilingDb] = 0.0;
  values[kMaximizerLookAheadMs] = look_ahead_ms;
  return values;
}

/** `rack_from`: the graph published before, as the watcher hands it in. */
std::unique_ptr<Graph> graph(const std::vector<double>& values,
                             const char* eq = kEq, const Graph* rack_from = nullptr) {
  return std::make_unique<Graph>(chain_with(values, eq), kRate, 2, kBlock, nullptr, 0,
                                 nullptr, false, rack_from);
}

/** Four low tones, the sides a little apart; nothing above 1.2 kHz. */
void signal(uint32_t from, std::vector<float>& left, std::vector<float>& right) {
  for (uint32_t at = 0; at < kBlock; ++at) {
    const double t = static_cast<double>(from + at) / kRate;
    left[at] = static_cast<float>(
        0.25 * std::sin(2 * kPi * 55.0 * t) + 0.12 * std::sin(2 * kPi * 180.3 * t) +
        0.06 * std::sin(2 * kPi * 441.7 * t) + 0.02 * std::sin(2 * kPi * 1103.0 * t));
    right[at] = static_cast<float>(
        0.23 * std::sin(2 * kPi * 55.0 * t + 0.3) + 0.12 * std::sin(2 * kPi * 180.3 * t + 0.9) +
        0.05 * std::sin(2 * kPi * 441.7 * t + 1.7) + 0.025 * std::sin(2 * kPi * 1103.0 * t + 2.2));
  }
}

void run(Graph& through, uint32_t from, uint32_t frames, std::vector<float>& out) {
  std::vector<float> left(kBlock), right(kBlock);
  for (uint32_t done = 0; done < frames; done += kBlock) {
    signal(from + done, left, right);
    float* planes[2] = {left.data(), right.data()};
    through.process(planes, kBlock);
    out.insert(out.end(), left.begin(), left.end());
  }
}

/** As the watcher hands over: the graph before stays, the new one adopts. */
void hand_over(Graph& next, Graph& running) {
  next.request_state_transfer();
  next.adopt_state(&running);
}

/** The loudest millisecond above 5 kHz in [from, to), as an RMS. */
double loudest_top(const std::vector<float>& out, size_t from, size_t to) {
  struct Section {
    double b0, b1, b2, a1, a2, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  };
  const auto highpass = [](double q) {
    const double w = 2 * kPi * 5000.0 / kRate;
    const double c = std::cos(w);
    const double alpha = std::sin(w) / (2 * q);
    const double a0 = 1 + alpha;
    return Section{(1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0, -2 * c / a0,
                   (1 - alpha) / a0};
  };
  Section sections[2] = {highpass(0.5412), highpass(1.3066)};
  std::vector<double> top(out.size());
  for (size_t at = 0; at < out.size(); ++at) {
    double x = static_cast<double>(out[at]);
    for (Section& s : sections) {
      const double y = s.b0 * x + s.b1 * s.x1 + s.b2 * s.x2 - s.a1 * s.y1 - s.a2 * s.y2;
      s.x2 = s.x1;
      s.x1 = x;
      s.y2 = s.y1;
      s.y1 = y;
      x = y;
    }
    top[at] = x;
  }
  double loudest = 0;
  for (size_t at = from; at + 48 <= to && at + 48 <= top.size(); at += 24) {
    double sum = 0;
    for (size_t k = 0; k < 48; ++k) sum += top[at + k] * top[at + k];
    loudest = std::max(loudest, std::sqrt(sum / 48));
  }
  return loudest;
}

/** The switch against the steady graphs either side of it, in dB. */
double over_steady(const std::vector<float>& out, uint32_t seam) {
  const double before = loudest_top(out, kRate / 2, seam - kRate / 50);
  const double after = loudest_top(out, seam + kRate * 3 / 10, out.size());
  const double at_seam = loudest_top(out, seam - kRate / 200, seam + kRate * 3 / 10);
  return 20 * std::log10(std::max(at_seam, 1e-12) / std::max({before, after, 1e-9}));
}

/** The two graphs' steady outputs, spliced at the switch: the control. */
double spliced(const std::vector<double>& from, const std::vector<double>& to,
               const char* from_eq = kEq, const char* to_eq = kEq) {
  auto first = graph(from, from_eq);
  auto second = graph(to, to_eq);
  std::vector<float> out, other;
  run(*first, 0, kBefore, out);
  run(*second, 0, kBefore + kAfter, other);
  out.insert(out.end(), other.begin() + kBefore, other.end());
  return over_steady(out, kBefore);
}

void judged(const char* name, double handed, double control) {
  std::printf("  %-46s %+6.1f dB over steady (spliced %+6.1f)\n", name, handed,
              control);
  CHECK(control > kControlDb);
  CHECK(handed < kAllowedDb);
}

void a_new_look_ahead_crosses_over() {
  std::printf("a switch to another look-ahead\n");
  for (const auto& pair : {std::pair<double, double>{2.0, 12.0}, {12.0, 2.0}}) {
    const std::vector<double> from = rack(pair.first);
    const std::vector<double> to = rack(pair.second);
    auto running = graph(from);
    auto next = graph(to, kEq, running.get());
    CHECK(running->latency_frames() != next->latency_frames());
    std::vector<float> out;
    run(*running, 0, kBefore, out);
    hand_over(*next, *running);
    CHECK(next->stage_from() == running.get() && next->crossing_from() == nullptr);
    run(*next, kBefore, kAfter, out);
    // The whole crossing is over well inside 600 ms: the graph before is no
    // longer played, and says so.
    CHECK(next->stage_from() == nullptr);
    judged(pair.first < pair.second ? "longer look-ahead" : "shorter look-ahead",
           over_steady(out, kBefore), spliced(from, to));
  }
}

struct LevelJoin {
  double quiet_peak = 0.0;
  double steady_step = 0.0;
  float tail = 0.0f;
  uint32_t delay = 0;
};

std::vector<float> level_switch(bool normalized, bool gap, LevelJoin& join,
                                 double fixed_drive = 0.0,
                                 bool continuous = false,
                                 bool variable = false) {
  auto from = rack(5.0);
  // The rack that does not level still guards its peaks (True Peak, which
  // only ever turns down, and has nothing to turn down here): a Normalizer
  // that is off holds nothing back, and the two racks compared sample for
  // sample have to delay the sound alike.
  from[from.size() - kNormalizerModeFromEnd] = normalized ? 2.0 : 1.0;
  from[kMaximizerDriveDb] = normalized ? 4.0 : fixed_drive;
  auto to = rack(1.0);
  to[to.size() - kNormalizerModeFromEnd] = 0.0;
  auto gaming = chain_with(to, "");
  gaming.low_latency = true;
  const fluideq_engine::SourceAnalysis source{};
  Graph running(chain_with(from, ""), kRate, 2, kBlock,
                nullptr, 0, nullptr, false, nullptr, &source);
  Graph next(gaming, kRate, 2, kBlock,
             nullptr, 0, nullptr, false, &running, &source);
  join.delay = running.latency_frames();
  std::vector<float> left(kBlock), right(kBlock), out;
  constexpr uint32_t before = 24 * kRate;
  constexpr std::array<uint32_t, 6> callback_sizes{1, 7, 13, 2, 97, 31};
  size_t callback = 0;
  for (uint32_t at = 0; at < before + kRate;) {
    if (at == before) callback = 0;
    uint32_t frames = kBlock;
    if (variable && at >= before - kBlock && at < before + kBlock) {
      const uint32_t end = at < before ? before : before + kBlock;
      frames = std::min(callback_sizes[callback++ % callback_sizes.size()], end - at);
    }
    if (at == before) {
      hand_over(next, running);
      CHECK(next.crossing_from() == &running);
    }
    if (continuous) {
      // 180 Hz is at a nonzero peak on the switch's source-time boundary.
      // Its ordinary sample slope leaves room to detect an abrupt gain cut.
      for (uint32_t i = 0; i < frames; ++i) {
        left[i] = static_cast<float>(0.25 * std::cos(2 * kPi * 180 * (at + i) / kRate));
        right[i] = 0.75f * left[i];
      }
    } else {
      signal(at, left, right);
    }
    const double scale = at >= before && !continuous ? 0.9 :
        (gap && at >= before - kRate / 10 ? 0.0 : 0.04);
    for (uint32_t i = 0; i < frames; ++i) {
      left[i] *= static_cast<float>(scale);
      right[i] *= static_cast<float>(scale);
    }
    float* planes[] = {left.data(), right.data()};
    (at < before ? running : next).process(planes, frames);
    if (at >= before) {
      out.insert(out.end(), left.begin(), left.begin() + frames);
    } else if (at >= before - kRate / 2) {
      for (uint32_t i = 0; i < frames; ++i) {
        const float sample = left[i];
        join.quiet_peak = std::max(join.quiet_peak, std::abs(double(sample)));
        join.steady_step = std::max(join.steady_step, std::abs(double(sample) - join.tail));
        join.tail = sample;
      }
    } else {
      join.tail = left[frames - 1];
    }
    at += frames;
  }
  return out;
}

double energy(const std::vector<float>& audio, uint32_t begin, uint32_t end) {
  double sum = 0.0;
  for (uint32_t i = begin; i < end; ++i) sum += double(audio[i]) * audio[i];
  return sum;
}

void a_crossing_cannot_keep_the_previous_level_boost() {
  for (const auto [gap, variable] : {std::pair{false, false}, {true, false}, {false, true}}) {
    LevelJoin boosted{}, dry{};
    const auto actual = level_switch(true, gap, boosted, 0.0, false, variable);
    const auto expected = level_switch(false, gap, dry, 0.0, false, variable);
    CHECK(boosted.quiet_peak > 1.7 * dry.quiet_peak && dry.quiet_peak > 0);
    const auto delay = boosted.delay;
    CHECK(delay == dry.delay && delay + kBlock < kRate / 10);
    // The old delay still contains the tail from before the selection.
    // Compare new input once it reaches that old path, including its first
    // quantum, the first 100 ms and the first second of the handover.
    for (const uint32_t end : {delay + kBlock, kRate / 10, kRate}) {
      const double excess_db =
          10 * std::log10(energy(actual, delay, end) / energy(expected, delay, end));
      std::printf("fixed crossover, gap %d, variable %d, end %u: %+0.3f dB excess\n",
                  gap, variable, end, excess_db);
      CHECK(std::abs(excess_db) < 0.15);
    }
  }
}

void a_fixed_gaming_crossing_keeps_the_old_ceiling_until_it_finishes() {
  LevelJoin before{}, dry{};
  const auto actual = level_switch(false, false, before, 3.0);
  const auto expected = level_switch(false, false, dry);
  const auto delay = before.delay;
  CHECK(delay == dry.delay && before.quiet_peak > dry.quiet_peak * 1.4);
  const double first = 10 * std::log10(energy(actual, delay, delay + kBlock) /
                                      energy(expected, delay, delay + kBlock));
  const double final = 10 * std::log10(energy(actual, kRate / 10, kRate) /
                                      energy(expected, kRate / 10, kRate));
  CHECK(first <= 3.05);
  CHECK(std::abs(final) < 0.05);
  FeqTruePeak detector{};
  feq_true_peak_init(&detector, 4);
  CHECK(feq_true_peak_block(&detector, actual.data(), kRate) <= 1.0001);
}

double largest_step(const std::vector<float>& signal, size_t begin, size_t end) {
  double largest = 0.0;
  for (size_t i = begin; i < end; ++i) {
    largest = std::max(largest, std::abs(double(signal[i]) - signal[i - 1]));
  }
  return largest;
}

void retiring_gain_does_not_click_on_a_continuous_source() {
  for (const bool variable : {false, true}) {
    LevelJoin boosted{}, dry{};
    const auto actual = level_switch(true, false, boosted, 0.0, true, variable);
    level_switch(false, false, dry, 0.0, true, variable);
    CHECK(boosted.delay == dry.delay && boosted.delay > 240);
    CHECK(boosted.quiet_peak > 1.7 * dry.quiet_peak && dry.quiet_peak > 0);
    const double normal_step = std::max(boosted.steady_step, dry.steady_step);
    // A hard splice at the tone's peak removes the entire measured difference
    // in amplitude at one sample. The test has to distinguish that control.
    const double hard_cut = boosted.quiet_peak - dry.quiet_peak;
    const double seam = std::max(std::abs(double(actual.front()) - boosted.tail),
                                 largest_step(actual, 1, kRate / 10));
    std::printf("continuous gain change, variable %d: seam %.7f, normal %.7f, hard cut %.7f\n",
                variable, seam, normal_step, hard_cut);
    CHECK(hard_cut > 3 * normal_step);
    CHECK(seam < 2 * normal_step);
  }
}

void the_rack_switched_off_and_on_crosses_over() {
  std::printf("the rack switched off (None) and back on\n");
  std::vector<double> off = rack(5.0);
  off[kRackEnabled] = 0.0;
  const std::vector<double> on = rack(5.0);
  for (const bool switching_off : {true, false}) {
    const std::vector<double>& from = switching_off ? on : off;
    const std::vector<double>& to = switching_off ? off : on;
    auto running = graph(from);
    auto next = graph(to, kEq, running.get());
    std::vector<float> out;
    run(*running, 0, kBefore, out);
    hand_over(*next, *running);
    run(*next, kBefore, kAfter, out);
    judged(switching_off ? "rack switched off" : "rack switched on",
           over_steady(out, kBefore), spliced(from, to));
  }
}

/**
 * The same with nothing in the rack that adds a delay: neither side moves the
 * sound in time, and there is no rack to hand a state to or to take one from,
 * so until engine 1.43 the one sound met the other in a single sample.
 */
void the_rack_s_power_crosses_with_no_delay_in_it() {
  std::printf("the rack's power, with no delay in it\n");
  std::vector<double> on = rack(5.0);
  on[kMaximizerEnabled] = 0.0;
  on[on.size() - kNormalizerModeFromEnd] = 0.0;  // its peak guard looks ahead
  on[kEqEnabled] = 1.0;
  // The Equaliser alone, its band nearest the loudest tone up by 6 dB.
  on[kBandCount + 1 + 2] = 55.0;
  on[kBandCount + 1 + 3] = 6.0;
  std::vector<double> off = on;
  off[kRackEnabled] = 0.0;
  for (const bool switching_off : {true, false}) {
    const std::vector<double>& from = switching_off ? on : off;
    const std::vector<double>& to = switching_off ? off : on;
    auto running = graph(from);
    auto next = graph(to, kEq, running.get());
    CHECK(running->latency_frames() == next->latency_frames());
    std::vector<float> out;
    run(*running, 0, kBefore, out);
    hand_over(*next, *running);
    CHECK(next->crossing_from() == running.get());
    run(*next, kBefore, kAfter, out);
    CHECK(next->crossing_from() == nullptr);
    judged(switching_off ? "switched off" : "switched on",
           over_steady(out, kBefore), spliced(from, to));
  }
}

/**
 * A STAGE SWITCHED OFF IS OUT OF THE CHAIN (Ivan, 2026-12-16: "if I disable
 * a filter it needs to get removed completely from the chain"). The
 * Maximizer kept its look-ahead while off, so switching it never moved the
 * sound and was handed over; off, it now holds nothing back, and the switch
 * is a crossing, of that stage alone.
 */
void a_stage_switched_off_and_on_crosses_over() {
  std::printf("a stage switched off, and on\n");
  std::vector<double> off = rack(5.0);
  off[kMaximizerEnabled] = 0.0;
  const std::vector<double> on = rack(5.0);
  CHECK(graph(on)->latency_parts().rack.maximizer == 240u);
  CHECK(graph(off)->latency_parts().rack.maximizer == 0u);
  for (const bool switching_off : {true, false}) {
    const std::vector<double>& from = switching_off ? on : off;
    const std::vector<double>& to = switching_off ? off : on;
    auto running = graph(from);
    auto next = graph(to, kEq, running.get());
    CHECK(running->latency_frames() != next->latency_frames());
    std::vector<float> out;
    run(*running, 0, kBefore, out);
    hand_over(*next, *running);
    CHECK(next->stage_from() == running.get() && next->crossing_from() == nullptr);
    run(*next, kBefore, kAfter, out);
    CHECK(next->stage_from() == nullptr);
    judged(switching_off ? "Maximizer switched off" : "Maximizer switched on",
           over_steady(out, kBefore), spliced(from, to));
  }
}

/**
 * The EQ's output guard holds a peak only under Auto normalize. With it off
 * the guard was 2 ms of plain delay, "EQ peak protection, buffer while
 * bypassed" on a page with every filter off; now it holds nothing back, and
 * the switch crosses over. The tones stay under the ceiling, so the guard
 * that is on changes nothing but the time.
 */
void auto_normalize_takes_the_guard_out_and_in() {
  std::printf("Auto normalize switched off, and on\n");
  constexpr const char* kNoAuto = "# FluidEQAutoPreamp: OFF\r\nPreamp: 0 dB\r\n";
  std::vector<double> values = rack(5.0);
  values[kRackEnabled] = 0.0;  // nothing but the guard is left to delay
  CHECK(graph(values, kEq)->latency_parts().guard == 96u);
  CHECK(graph(values, kEq)->latency_frames() == 96u);
  CHECK(graph(values, kNoAuto)->latency_parts().guard == 0u);
  CHECK(graph(values, kNoAuto)->latency_frames() == 0u);
  CHECK(!graph(values, kNoAuto)->is_passthrough());
  for (const bool switching_off : {true, false}) {
    const char* from = switching_off ? kEq : kNoAuto;
    const char* to = switching_off ? kNoAuto : kEq;
    auto running = graph(values, from);
    auto next = graph(values, to, running.get());
    std::vector<float> out;
    run(*running, 0, kBefore, out);
    hand_over(*next, *running);
    CHECK(next->crossing_from() == running.get());
    run(*next, kBefore, kAfter, out);
    CHECK(next->crossing_from() == nullptr);
    judged(switching_off ? "Auto normalize switched off" : "Auto normalize switched on",
           over_steady(out, kBefore), spliced(values, values, from, to));
  }
}

/**
 * BY STAGE, NOT BY THE TOTAL. Auto normalize switched off takes the guard's
 * 2 ms out while a Maximizer switched on with 2 ms of look-ahead puts 2 ms
 * in: the sum stays where it was, and a graph compared by the sum alone was
 * handed the other's guard and limiter, each the wrong length for it.
 */
void the_same_total_at_other_stages_still_crosses_over() {
  std::printf("the same total delay, at other stages\n");
  constexpr const char* kNoAuto = "# FluidEQAutoPreamp: OFF\r\nPreamp: 0 dB\r\n";
  std::vector<double> guarded = rack(2.0);
  guarded[kMaximizerEnabled] = 0.0;
  const std::vector<double> limited = rack(2.0);
  auto running = graph(guarded, kEq);
  auto next = graph(limited, kNoAuto, running.get());
  CHECK(running->latency_frames() == next->latency_frames());
  CHECK(running->latency_parts().guard == 96u && next->latency_parts().guard == 0u);
  CHECK(running->latency_parts().rack.maximizer == 0u &&
        next->latency_parts().rack.maximizer == 96u);
  std::vector<float> out;
  run(*running, 0, kBefore, out);
  hand_over(*next, *running);
  CHECK(next->crossing_from() == running.get());
  run(*next, kBefore, kAfter, out);
  CHECK(next->crossing_from() == nullptr);
  const double handed = over_steady(out, kBefore);
  std::printf("  guard out, Maximizer in                        %+6.1f dB over steady\n", handed);
  CHECK(handed < kAllowedDb);
}

/**
 * The arrows held down: a second switch while the first stage is still
 * filling, which is crossed to whole with that stage's crossing going on
 * beneath it, and once the first has crossed, which is one stage's again.
 */
void a_switch_on_a_switch() {
  std::printf("a switch landing on another one\n");
  const std::vector<double> a = rack(2.0);
  const std::vector<double> b = rack(12.0);
  const std::vector<double> c = rack(6.0);
  for (const uint32_t gap_ms : {10u, 90u}) {
    const uint32_t gap = gap_ms * kRate / 1000;
    auto first = graph(a);
    auto second = graph(b, kEq, first.get());
    auto third = graph(c, kEq, second.get());
    std::vector<float> out;
    run(*first, 0, kBefore, out);
    hand_over(*second, *first);
    run(*second, kBefore, gap, out);
    hand_over(*third, *second);
    if (gap_ms == 10) {
      CHECK(third->crossing_from() == second.get() && third->stage_from() == nullptr);
      CHECK(second->stage_from() == first.get());
    } else {
      CHECK(third->stage_from() == second.get() && third->crossing_from() == nullptr);
      CHECK(second->stage_from() == nullptr);
    }
    run(*third, kBefore + gap, kAfter, out);
    char name[64];
    std::snprintf(name, sizeof name, "second switch %u ms after the first", gap_ms);
    judged(name, over_steady(out, kBefore), spliced(a, c));
  }
}

/**
 * The same rack under a change of delay on the EQ side (the curves stage
 * switched on): one rack, run once a block, both graphs' EQ after it.
 */
void an_eq_delay_change_shares_the_rack() {
  std::printf("an EQ-side change of delay over one rack\n");
  const std::vector<double> values = rack(5.0);
  // A sampled curve brings the stage; with none there is no stage to add.
  const char* staged = "# FluidEQAutoPreamp: ON\r\n# FluidEQCurveStage: ON\r\n"
                       "GraphicEQ: 20 0; 20000 0\r\nPreamp: 0 dB\r\n";
  auto running = graph(values);
  auto next = graph(values, staged, running.get());
  CHECK(running->latency_frames() != next->latency_frames());
  std::vector<float> out;
  run(*running, 0, kBefore, out);
  hand_over(*next, *running);
  CHECK(next->rack_is_shared_with(*running));
  CHECK(next->crossing_from() == running.get());
  run(*next, kBefore, kAfter, out);
  judged("curves stage switched on", over_steady(out, kBefore),
         spliced(values, values, kEq, staged));
}

/**
 * Speakers the rack does not run on are held back by the whole of its delay,
 * outside it: one filter switched there is still a crossing of everything, or
 * the rears would jump while the front crossed.
 */
void channels_past_the_rack_cross_with_it() {
  std::printf("a filter switched on a rack that runs on the front pair of six\n");
  std::vector<double> off = rack(12.0);
  off[kMaximizerEnabled] = 0.0;
  off[fluideq_engine_test::kSurroundAllChannels] = 0.0;
  std::vector<double> on = rack(12.0);
  on[fluideq_engine_test::kSurroundAllChannels] = 0.0;
  const auto six = [](const std::vector<double>& values) {
    return std::make_unique<Graph>(chain_with(values, kEq), kRate, 6, kBlock);
  };
  auto running = six(off);
  auto next = six(on);
  const uint32_t moved = next->latency_frames() - running->latency_frames();
  CHECK(moved == 576u);
  hand_over(*next, *running);
  CHECK(next->crossing_from() == running.get() && next->stage_from() == nullptr);
  // A click on the front left and a rear, long after: they leave together.
  std::vector<std::vector<float>> audio(6, std::vector<float>(kRate, 0.0f));
  audio[0][24000] = audio[4][24000] = 0.5f;
  std::vector<float*> planes(6);
  for (uint32_t at = 0; at < kRate; at += kBlock) {
    for (size_t channel = 0; channel < 6; ++channel) planes[channel] = audio[channel].data() + at;
    next->process(planes.data(), kBlock);
  }
  const auto peak_at = [&audio](size_t channel) {
    size_t best = 0;
    for (size_t at = 0; at < audio[channel].size(); ++at) {
      if (std::fabs(audio[channel][at]) > std::fabs(audio[channel][best])) best = at;
    }
    return best;
  };
  std::printf("  front at %zu, rear at %zu\n", peak_at(0), peak_at(4));
  CHECK(peak_at(0) == peak_at(4) && peak_at(4) == 24000u + next->latency_frames());
}

/** The rack off, then on, then on at another look-ahead, held down. */
void a_whole_switch_on_a_whole_switch() {
  std::printf("a switch of the rack landing on another one\n");
  std::vector<double> off = rack(5.0);
  off[kRackEnabled] = 0.0;
  const std::vector<double> on = rack(5.0);
  std::vector<double> other = rack(12.0);
  other[kMaximizerDriveDb] = 3.0;
  for (const uint32_t gap_ms : {10u, 60u}) {
    const uint32_t gap = gap_ms * kRate / 1000;
    auto first = graph(off);
    auto second = graph(on, kEq, first.get());
    auto third = graph(other, kEq, second.get());
    std::vector<float> out;
    run(*first, 0, kBefore, out);
    hand_over(*second, *first);
    CHECK(second->crossing_from() == first.get() && second->stage_from() == nullptr);
    run(*second, kBefore, gap, out);
    hand_over(*third, *second);
    // Still filling, never heard: crossed over from what is heard instead.
    CHECK(third->crossing_from() == (gap_ms == 10 ? first.get() : second.get()));
    run(*third, kBefore + gap, kAfter, out);
    char name[64];
    std::snprintf(name, sizeof name, "second switch %u ms after the first", gap_ms);
    judged(name, over_steady(out, kBefore), spliced(off, other));
  }
}

/**
 * An EQ edit while one stage of the rack is crossing: the rack is kept, so the
 * new graph goes on with the crossing, and keeps alive the rack it is from.
 */
void an_eq_edit_during_a_stage_s_crossing_goes_on_with_it() {
  std::printf("an EQ edit while the rack crosses a stage\n");
  constexpr const char* kBent = "# FluidEQAutoPreamp: ON\r\nPreamp: 0 dB\r\n"
                                "Filter: ON PK Fc 300 Hz Gain -3 dB Q 1\r\n";
  const std::vector<double> from = rack(2.0);
  const std::vector<double> to = rack(12.0);
  Graph* const first = graph(from).release();
  Graph* const second = graph(to, kEq, first).release();
  Graph* const third = graph(to, kBent, second).release();
  std::vector<float> out;
  run(*first, 0, kBefore, out);
  hand_over(*second, *first);
  run(*second, kBefore, kRate / 100, out);
  hand_over(*third, *second);
  CHECK(third->rack_is_shared_with(*second));
  CHECK(third->crossing_from() == nullptr && third->stage_from() == first);
  std::vector<OwnedGraph> owned = {{first, 0}, {second, 10}, {third, 20}};
  // Every grace period long over: the second is let go, and the first is kept
  // by the third, which is what plays its stage now.
  reclaim_graphs(owned, 1000);
  CHECK(owned.size() == 2 && owned[0].graph == first && owned[1].graph == third);
  run(*third, kBefore + kRate / 100, kAfter, out);
  CHECK(third->stage_from() == nullptr);
  reclaim_graphs(owned, 1000);
  CHECK(owned.size() == 1 && owned[0].graph == third);
  judged("an EQ edit 10 ms into it", over_steady(out, kBefore), spliced(from, to, kEq, kBent));
  delete third;
}

/**
 * Auto normalize's level moves when the sound does. The new graph's guard is
 * the one that has been playing, so a level remembered for the new sound and
 * taken at the handover would be heard on the old one, for as long as the
 * stage takes to fill.
 */
void the_level_waits_for_the_stage() {
  std::printf("Auto normalize's level, and a stage still filling\n");
  std::vector<double> off = rack(12.0);
  off[kMaximizerEnabled] = 0.0;
  const std::vector<double> on = rack(12.0);
  auto running = graph(off);
  auto next = graph(on, kEq, running.get());
  std::vector<float> out;
  run(*running, 0, kBefore, out);
  const double before = running->auto_preamp_gain_db();
  fluideq_engine::LevelMailbox mailbox;
  next->expect_level(&mailbox, 7);
  next->hint_level(-4.0f);
  hand_over(*next, *running);
  CHECK(next->stage_from() == running.get());
  // 12 ms of look-ahead and the settle, less the block the cross begins in.
  constexpr uint32_t kUnheard = (576 + 1920) / kBlock * kBlock;
  run(*next, kBefore, kUnheard, out);
  const double waiting = next->auto_preamp_gain_db();
  run(*next, kBefore + kUnheard, kRate / 10, out);
  const double moved = next->auto_preamp_gain_db();
  std::printf("  %.2f dB, %.2f while it fills, %.2f once it is heard\n", before, waiting, moved);
  CHECK(std::abs(waiting - before) < 0.05);
  CHECK(std::abs(moved - (before - 4.0)) < 0.1);
}

/**
 * NOTHING ELSE IN THE EDIT. Every value on the rack's line in turn, changed
 * along with the Maximizer's switch: one missed by the comparison would be a
 * filter that changes at once while the one beside it waits its turn.
 */
void any_other_value_changed_is_the_whole_rack_s() {
  std::printf("every other value of the line, changed with a stage's switch\n");
  std::vector<double> from = rack(5.0);
  from[kMaximizerEnabled] = 0.0;
  const std::vector<double> to = rack(5.0);
  // What the rack is built with: three of the line's values are settled there
  // whatever they say, so moving them is no change at all.
  const auto as_built = [](FeqChainSettings settings) {
    if (settings.eq.oversample != 2 && settings.eq.oversample != 4) settings.eq.oversample = 1;
    // With no source of its own a rack has no voice model and no scanned floor.
    settings.denoise.voice.enabled = 0;
    settings.denoise.profile_source = FEQ_DENOISE_PROFILE_ADAPTIVE;
    return settings;
  };
  const auto prepared = [](const std::vector<double>& values) {
    std::vector<std::string> warnings;
    return fluideq_engine::build_rack(values, kRate, 2, kBlock, warnings);
  };
  FeqChainSettings asked{};
  CHECK(fluideq_engine::decode_dsp_chain(to, &asked));
  {
    // POSITIVE CONTROL: the switch alone is one stage's.
    auto playing = prepared(from);
    auto next = prepared(to);
    CHECK(playing.chain && next.chain);
    CHECK(feq_chain_transfer_crossing(next.chain.get(), playing.chain.get()) == 1);
  }
  uint32_t tried = 0;
  uint32_t taken = 0;
  for (size_t at = 0; at < to.size(); ++at) {
    // The Maximizer's own five are its switch.
    if (at >= kMaximizerEnabled && at <= kMaximizerEnabled + 4) continue;
    for (const double value : {to[at] == 0.0 ? 1.0 : 0.0, to[at] * 0.9, to[at] + 1.0, to[at] - 1.0}) {
      std::vector<double> other = to;
      other[at] = value;
      FeqChainSettings changed{};
      if (!fluideq_engine::decode_dsp_chain(other, &changed) || changed.enabled == 0 ||
          as_built(changed) == as_built(asked)) {
        continue;
      }
      auto playing = prepared(from);
      auto next = prepared(other);
      if (!playing.chain || !next.chain) continue;
      ++tried;
      if (feq_chain_transfer_crossing(next.chain.get(), playing.chain.get()) != 0) {
        ++taken;
        std::printf("  value %zu, from %g to %g, went unseen\n", at, to[at], value);
      }
      break;
    }
  }
  std::printf("  %u values tried, %u unseen\n", tried, taken);
  CHECK(tried > 100);
  CHECK(taken == 0);
}

/** Nothing moved in time: the state is carried as it always was. */
void the_same_delay_hands_over_as_before() {
  std::printf("a switch that keeps the delay\n");
  std::vector<double> louder = rack(5.0);
  louder[kMaximizerDriveDb] = 3.0;
  auto running = graph(rack(5.0));
  auto next = graph(louder, kEq, running.get());
  CHECK(running->latency_frames() == next->latency_frames());
  std::vector<float> out;
  run(*running, 0, kBefore, out);
  hand_over(*next, *running);
  CHECK(next->crossing_from() == nullptr && next->stage_from() == nullptr);
  run(*next, kBefore, kAfter, out);
  judged("drive 0 to 3 dB", over_steady(out, kBefore), spliced(rack(5.0), louder));
}

/** The watcher frees no graph that one it keeps is still crossing over from. */
void reclaim_keeps_what_is_crossed_from() {
  std::printf("the watcher keeps a graph still being crossed from\n");
  std::vector<double> off = rack(2.0);
  off[kRackEnabled] = 0.0;
  Graph* gone = graph(rack(5.0)).release();
  Graph* crossed = graph(off).release();
  Graph* crossing = graph(rack(12.0), kEq, crossed).release();
  std::vector<float> out;
  run(*crossed, 0, kBefore, out);
  hand_over(*crossing, *crossed);
  CHECK(crossing->crossing_from() == crossed);
  std::vector<OwnedGraph> owned = {{gone, 0}, {crossed, 10}, {crossing, 20}};
  // Every grace period long over: only the newest is kept by it.
  reclaim_graphs(owned, 1000);
  CHECK(owned.size() == 2);
  CHECK(owned[0].graph == crossed && owned[1].graph == crossing);
  run(*crossing, kBefore, kAfter, out);
  CHECK(crossing->crossing_from() == nullptr);
  reclaim_graphs(owned, 1000);
  CHECK(owned.size() == 1 && owned[0].graph == crossing);
  reclaim_graphs(owned, 1000);
  delete crossing;
}

}  // namespace

int main() {
  a_new_look_ahead_crosses_over();
  a_crossing_cannot_keep_the_previous_level_boost();
  a_fixed_gaming_crossing_keeps_the_old_ceiling_until_it_finishes();
  retiring_gain_does_not_click_on_a_continuous_source();
  the_rack_switched_off_and_on_crosses_over();
  the_rack_s_power_crosses_with_no_delay_in_it();
  a_stage_switched_off_and_on_crosses_over();
  auto_normalize_takes_the_guard_out_and_in();
  the_same_total_at_other_stages_still_crosses_over();
  a_switch_on_a_switch();
  a_whole_switch_on_a_whole_switch();
  channels_past_the_rack_cross_with_it();
  an_eq_edit_during_a_stage_s_crossing_goes_on_with_it();
  the_level_waits_for_the_stage();
  any_other_value_changed_is_the_whole_rack_s();
  an_eq_delay_change_shares_the_rack();
  the_same_delay_hands_over_as_before();
  reclaim_keeps_what_is_crossed_from();
  return report();
}
