#include "fluideq_engine/graph.h"
#include "../src/auto_level_memory.h"
#include "graph_test_support.h"
#include <algorithm>
#include <cmath>
#include <memory>
#include <filesystem>
#include "wav_fixture.h"

using namespace fluideq_engine_test;
using fluideq_engine::Graph;

/**
 * A sampled curve arriving, changing and leaving never leaves a hole.
 *
 * With no sampled curve there is no curves stage and no delay: it used to be
 * kept in place empty, 11 ms for a filter that was not there (Ivan,
 * 2026-12-16: off means out of the chain). So the first curve and the last
 * one move the sound in time and the graph crosses over; between two curves
 * the stage hands its history over as it always did. The control is the same
 * graph started cold: its first block is the stage's delay of silence, which
 * is the hole the handover and the crossing are there to keep out.
 */
void a_curve_arriving_changing_or_leaving_leaves_no_hole() {
  // As the app writes a page: the Auto normalize line is always there, on or
  // off, so the graph is one that plays and can be crossed from.
  constexpr const char* kPage =
      "Preamp: 0 dB\n# FluidEQAutoPreamp: OFF\n# FluidEQCurveStage: ON\n";
  for (const uint32_t block : {127u, 480u, 512u}) {
    auto running = std::make_unique<Graph>(chain_from(kPage), kRate, 2, block);
    CHECK(running->latency_frames() == 0u && !running->is_passthrough());
    std::vector<std::vector<float>> warm(2, tone(1000, 0.2, kRate, 0));
    run_blocks(*running, warm, block);
    uint32_t position = kRate;
    bool had_curve = false;
    for (const char* curve : {"GraphicEQ: 20 -6; 20000 -6\n", "GraphicEQ: 20 -3; 20000 -3\n", "",
                              "GraphicEQ: 20 -3; 20000 -3\n", ""}) {
      const bool has_curve = curve[0] != 0;
      const auto chain = chain_from(std::string(kPage) + curve);
      auto next = std::make_unique<Graph>(chain, kRate, 2, block);
      Graph cold(chain, kRate, 2, block);
      CHECK((next->latency_frames() > 0u) == has_curve);
      next->request_state_transfer();
      next->adopt_state(running.get());
      // Crossed to when the stage comes or goes; handed over between curves.
      CHECK((next->crossing_from() == running.get()) == (has_curve != had_curve));
      // Long enough for a crossing to end: the graph before stays until then.
      std::vector<std::vector<float>> audio(2, tone(1000, 0.2, block * 60, position));
      auto control = audio;
      run_blocks(cold, control, block);
      run_blocks(*next, audio, block);
      CHECK(next->crossing_from() == nullptr);
      if (has_curve) CHECK(rms_db(control[0], 0, 127) < -60);
      // No block is a hole. Two copies of one tone a few milliseconds apart
      // meet inside a crossing, so a block there may dip; a hole is silence.
      for (uint32_t offset = 0; offset < audio[0].size(); offset += block) {
        CHECK(rms_db(audio[0], offset, offset + block) > -36);
      }
      CHECK(audio[0] == audio[1]);
      position += block * 60;
      had_curve = has_curve;
      running = std::move(next);
    }
  }
}

void guard_follows_final_samples() {
  const auto chain = chain_from("Filter: ON PK Fc 1000 Hz Gain 12 dB Q 2\n"
      "GraphicEQ: 20 6; 20000 6\nPreamp: -18 dB\n# FluidEQAutoPreamp: ON\n");
  CHECK(chain.auto_preamp && chain.output_guard);
  CHECK(chain.preamp_db == 0);
  Graph graph(chain, kRate, 2, 480);
  auto unprotected = chain;
  unprotected.output_guard = false;
  Graph control(unprotected, kRate, 2, 480);
  std::vector<std::vector<float>> audio(2, tone(1000, 0.5, kRate, 0));
  auto raw = audio;
  run_blocks(graph, audio, 480);
  run_blocks(control, raw, 480);
  float peak = 0, raw_peak = 0;
  for (const float sample : audio[0]) peak = std::max(peak, std::abs(sample));
  for (const float sample : raw[0]) raw_peak = std::max(raw_peak, std::abs(sample));
  CHECK(raw_peak > 3);
  // It starts at the curve's own level, the -18 dB the app wrote, so the
  // first second never reaches the limiter at all.
  CHECK(peak <= 0.93f);
  CHECK(std::abs(graph.auto_preamp_gain_db() + 18) < 0.5);
  CHECK(audio[0] == audio[1]);
  // And brings the level back up while the music leaves room, until the
  // peaks sit under the ceiling.
  std::vector<std::vector<float>> steady(2, tone(1000, 0.5, kRate * 60, kRate));
  run_blocks(graph, steady, 480);
  float settled = 0;
  for (uint32_t at = kRate * 59; at < kRate * 60; ++at) {
    settled = std::max(settled, std::abs(steady[0][at]));
  }
  CHECK(settled <= 0.93f);
  CHECK(settled > 0.75f);
  CHECK(graph.auto_preamp_gain_db() < -10);
  const double held = graph.auto_preamp_gain_db();
  Graph next(chain, kRate, 2, 480);
  next.request_state_transfer();
  next.adopt_state(&graph);
  CHECK(std::abs(next.auto_preamp_gain_db() - held) < 1e-6);
  // 0.15 dB/s once 5 s have left room: 8 s of quiet is 0.45 dB. Quiet music
  // 28 dB under the steady tone: room is music within 40 dB of what the level
  // allows (`kRoomRangeDb`), and the 0.005 this used, 40 dB under, now reads
  // as the faint sound a fade's tail or a pause leaves.
  std::vector<std::vector<float>> quiet(2, tone(1000, 0.02, kRate * 8, kRate));
  run_blocks(next, quiet, 480);
  CHECK(next.auto_preamp_gain_db() > held + 0.2);
  CHECK(next.auto_preamp_gain_db() < held + 0.7);
  std::vector<std::vector<float>> recovery(2, tone(1000, 0.02, kRate * 160, 0));
  run_blocks(next, recovery, 480);
  CHECK(next.auto_preamp_gain_db() > -0.1);
  const auto manual = chain_from("Preamp: -7 dB\n# FluidEQAutoPreamp: OFF\n");
  CHECK(manual.output_guard && !manual.auto_preamp && manual.preamp_db == -7);
}

// Windows opening the output again builds a graph with nothing to adopt.
// With the output's memory (`auto_level_memory.h`) its level goes on where
// the music settled; the control, without one, starts at the curve's level
// and has half a minute to climb, as every lock used to.
void a_new_lock_goes_on_where_the_output_settled() {
  const auto chain = chain_from("Filter: ON PK Fc 1000 Hz Gain 12 dB Q 2\n"
      "GraphicEQ: 20 6; 20000 6\nPreamp: -18 dB\n# FluidEQAutoPreamp: ON\n");
  auto memory = std::make_shared<fluideq_engine::AutoLevelMemory>();
  Graph first(chain, kRate, 2, 480);
  first.remember_level_in(memory);
  std::vector<std::vector<float>> music(2, tone(1000, 0.05, kRate * 30, 0));
  run_blocks(first, music, 480);
  const double settled = first.auto_preamp_gain_db();
  std::printf("settled at %.2f dB over a curve whose level is -18\n", settled);
  CHECK(settled > -18 + 2);

  Graph next(chain, kRate, 2, 480);
  next.remember_level_in(memory);
  std::vector<std::vector<float>> resumed(2, tone(1000, 0.05, kRate / 2, 0));
  run_blocks(next, resumed, 480);
  CHECK(std::abs(next.auto_preamp_gain_db() - settled) < 0.05);

  Graph forgetful(chain, kRate, 2, 480);
  std::vector<std::vector<float>> cold(2, tone(1000, 0.05, kRate / 2, 0));
  run_blocks(forgetful, cold, 480);
  CHECK(std::abs(forgetful.auto_preamp_gain_db() + 18) < 0.5);
}

void guard_follows_impulse_response() {
  const auto path = std::filesystem::temp_directory_path() / "fluideq-final-guard-ir.wav";
  CHECK(write_float_wav(path, kRate, {4.0f}));
  const auto chain = chain_from("Convolution: " + path.string() +
      "\nPreamp: 0 dB\n# FluidEQAutoPreamp: ON\n");
  Graph protected_graph(chain, kRate, 2, 480);
  auto raw_chain = chain;
  raw_chain.output_guard = false;
  Graph raw_graph(raw_chain, kRate, 2, 480);
  std::vector<std::vector<float>> protected_audio(2, tone(1000, 0.5, kRate, 0));
  auto raw_audio = protected_audio;
  run_blocks(protected_graph, protected_audio, 480);
  run_blocks(raw_graph, raw_audio, 480);
  float raw_peak = 0, protected_peak = 0;
  for (const float sample : raw_audio[0]) raw_peak = std::max(raw_peak, std::abs(sample));
  for (const float sample : protected_audio[0]) protected_peak = std::max(protected_peak, std::abs(sample));
  CHECK(raw_peak > 1.9f);
  CHECK(protected_peak > 0.75f && protected_peak < 0.93f);
  CHECK(protected_audio[0] == protected_audio[1]);
  std::filesystem::remove(path);
}

void actual_eq_edits_reassess_quickly() {
  for (const bool curve : {false, true}) {
    for (const bool changed : {false, true}) {
      const std::string prefix = "Preamp: 0 dB\n# FluidEQAutoPreamp: ON\n";
      const std::string raised = curve ? "GraphicEQ: 20 20; 20000 20\n"
          : "Filter: ON PK Fc 60 Hz Gain 20 dB Q 2\n";
      const std::string fixed = curve ? "GraphicEQ: 20 0; 20000 0\n"
          : "Filter: ON PK Fc 60 Hz Gain 0 dB Q 2\n";
      Graph previous(chain_from(prefix + raised), kRate, 2, 480);
      std::vector<std::vector<float>> loud(2, tone(60, 0.4, kRate * 3, 0));
      run_blocks(previous, loud, 480);
      const double held = previous.auto_preamp_gain_db();
      CHECK(held < -10);
      Graph next(chain_from(prefix + (changed ? fixed : raised)), kRate, 2, 480);
      next.request_state_transfer();
      next.adopt_state(&previous);
      CHECK(std::abs(next.auto_preamp_gain_db() - held) < 1e-6);
      std::vector<std::vector<float>> audio(2, tone(60, changed ? 0.4 : 0.01, kRate * 2, kRate * 3));
      run_blocks(next, audio, 480);
      if (changed) {
        CHECK(next.auto_preamp_gain_db() > held + 1.0);
        CHECK(next.auto_preamp_gain_db() < held + 2.2);
        std::vector<std::vector<float>> recovered(2, tone(60, 0.4, kRate * 22, 0));
        run_blocks(next, recovered, 480);
        CHECK(next.auto_preamp_gain_db() > -0.1);
        CHECK(rms_db(recovered[0], kRate * 21, kRate * 22) > -12);
      } else {
        CHECK(std::abs(next.auto_preamp_gain_db() - held) < 0.1);
      }
      CHECK(*std::max_element(audio[0].begin(), audio[0].end()) < 0.94f);
    }
  }
}
int main() {
  a_curve_arriving_changing_or_leaving_leaves_no_hole();
  guard_follows_final_samples();
  guard_follows_impulse_response();
  actual_eq_edits_reassess_quickly();
  a_new_lock_goes_on_where_the_output_settled();
  return report();
}
