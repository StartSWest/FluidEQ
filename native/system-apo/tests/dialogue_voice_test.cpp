/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Dialogue's AI voices in the engine, with the restoration's Voice off - how
 * nearly everybody has it. The graph rings the model's worker after each
 * block; it used to ring only for the restoration's, so Dialogue's never ran
 * and the film came 90 ms late with its whole centre taken for the voice.
 *
 * Told by what the monitor plays: "Voices only" of pink noise, which has no
 * voice in it. With the model running it is all but silent. Beside it, the
 * same graph never rung, which plays the noise: the fault itself, and the
 * proof that the measurement can tell the two apart.
 *
 * It needs the real model and its runtime, as `voice_handover_test.cpp`
 * does, and without them says so and passes:
 *   FLUIDEQ_TEST_VOICE_MODEL   the voice model (.onnx)
 *   FLUIDEQ_TEST_ONNXRUNTIME   onnxruntime.dll
 */

#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#include <windows.h>

#include <cstdio>
#include <cstdlib>
#include <string>
#include <vector>

#include "../src/source_analysis.h"
#include "dialogue_line_fixture.h"
#include "dsp_chain_fixture.h"
#include "fluideq_engine/graph.h"
#include "graph_test_support.h"

using fluideq_engine::Graph;
using fluideq_engine_test::chain_with;
using fluideq_engine_test::kRate;
using fluideq_engine_test::report;
using fluideq_engine_test::rms_db;

namespace {

constexpr uint32_t kBlock = 480;
constexpr uint32_t kFrames = kRate * 4;

std::string env(const char* name) {
  char* value = nullptr;
  size_t length = 0;
  if (_dupenv_s(&value, &length, name) != 0 || value == nullptr) return {};
  std::string out(value);
  std::free(value);
  return out;
}

/** Pink noise, the same at each ear: all of it in the centre. */
std::vector<float> noise() {
  std::vector<float> out(kFrames);
  uint32_t seed = 97531u;
  double a = 0.0, b = 0.0, c = 0.0;
  for (float& sample : out) {
    seed = seed * 1664525u + 1013904223u;
    const double white = static_cast<double>(seed >> 8) / 8388608.0 - 1.0;
    a = 0.99765 * a + white * 0.0990460;
    b = 0.96300 * b + white * 0.2965164;
    c = 0.57000 * c + white * 1.0526913;
    sample = static_cast<float>(0.03 * (a + b + c + white * 0.1848));
  }
  return out;
}

/** What "Voices only" plays of the noise over its last second, dB. */
double voices_only_db(const fluideq_engine::SourceAnalysis& source, bool rung) {
  // Dialogue on, heard alone, with the model: the fixture's own line.
  Graph graph(chain_with(fluideq_engine::parse_dsp_values(
                  fluideq_engine_test::dsp_file(fluideq_engine_test::kDialogueAloneLine))),
              kRate, 2, kBlock, nullptr, 0, nullptr, false, nullptr, &source);
  CHECK(!graph.source_report().voice_ready);  // the restoration's, which is off
  CHECK(graph.latency_frames() > kRate / 20);  // the model's delay: it loaded
  std::vector<float> left = noise();
  std::vector<float> right = left;
  // In real time, as a device plays: the worker runs beside the audio thread
  // and a block it has not delivered is the thing measured.
  HANDLE clock = CreateWaitableTimerExW(nullptr, nullptr,
                                        CREATE_WAITABLE_TIMER_HIGH_RESOLUTION, TIMER_ALL_ACCESS);
  LARGE_INTEGER frequency{}, start{}, now{};
  QueryPerformanceFrequency(&frequency);
  QueryPerformanceCounter(&start);
  for (uint32_t at = 0; at + kBlock <= kFrames; at += kBlock) {
    QueryPerformanceCounter(&now);
    const double due = static_cast<double>(at) / kRate -
                       static_cast<double>(now.QuadPart - start.QuadPart) /
                           static_cast<double>(frequency.QuadPart);
    if (due > 0.0) {
      LARGE_INTEGER wait{};
      wait.QuadPart = -static_cast<LONGLONG>(due * 1e7);
      SetWaitableTimer(clock, &wait, 0, nullptr, nullptr, FALSE);
      WaitForSingleObject(clock, INFINITE);
    }
    float* planes[2] = {left.data() + at, right.data() + at};
    graph.process(planes, kBlock);
    if (rung) graph.wake_workers();
  }
  CloseHandle(clock);
  return rms_db(left, kFrames - kRate, kFrames);
}

}  // namespace

int main() {
  std::printf("Dialogue's AI voices, alone in the rack\n");
  fluideq_engine::SourceAnalysis source;
  source.voice_available = true;
  source.voice_model = env("FLUIDEQ_TEST_VOICE_MODEL");
  source.voice_runtime = env("FLUIDEQ_TEST_ONNXRUNTIME");
  source.voice_model_guard = std::make_shared<int>(0);
  if (source.voice_model.empty() || source.voice_runtime.empty()) {
    std::printf("skipped: no voice model and runtime named\n");
    return 0;
  }
  const double running = voices_only_db(source, true);
  const double unrung = voices_only_db(source, false);
  std::printf("  \"Voices only\" of noise: %.1f dB, never rung %.1f dB\n", running, unrung);
  CHECK(unrung > -45.0);           // control: unrung, the noise passes for the voice
  CHECK(running < unrung - 12.0);  // the model says there is no voice
  return report();
}
