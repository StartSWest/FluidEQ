/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Auto normalize's level for a preset switch (`level_prediction.h`, "a new
 * rack is replayed too"): the music kept as it arrives, the level judged
 * through the whole new chain, the first look, what an output remembers of a
 * chain it has played, and a switch taking each of them at the handover —
 * every one beside the switch as it was before 2026-12-10, where the rack's
 * own level was invisible and the level stayed wrong for half a minute.
 */

#include <algorithm>
#include <cmath>
#include <cstddef>
#include <limits>
#include <optional>
#include <string>
#include <vector>

#include "../src/chain_level_memory.h"
#include "../src/input_history.h"
#include "../src/level_mailbox.h"
#include "../src/level_prediction.h"
#include "dsp_chain_fixture.h"
#include "graph_test_support.h"
#include "level_test_support.h"

using namespace fluideq_engine_test;
using fluideq_engine::Chain;
using fluideq_engine::ChainLevelMemory;
using fluideq_engine::Graph;
using fluideq_engine::InputHistory;
using fluideq_engine::LevelMailbox;
using fluideq_engine::LevelPredictor;
using fluideq_engine::kFirstLookSeconds;
using fluideq_engine::kLevelHistorySeconds;
using fluideq_engine::whole_replay_chain_of;

namespace {

/** What the whole of `chain` allows on `window`, measured directly. */
double allowed_on(const Chain& chain, const std::vector<float>& window) {
  return allowed_db(replayed_peak_db(whole_replay_chain_of(chain), window));
}

std::vector<float> last_window(const std::vector<float>& heard,
                               const InputHistory& history) {
  return std::vector<float>(
      heard.end() - static_cast<std::ptrdiff_t>(history.window_frames()), heard.end());
}

void a_graph_keeps_the_music_as_it_arrives() {
  std::printf("a graph keeps the music as it arrives, before its rack\n");
  InputHistory history(kRate, 2, 2.0);
  InputHistory raw(kRate, 2, 2.0);
  Graph graph(chain_of(rack(true, -6.0)), kRate, 2, 480);
  graph.set_history(&history);
  graph.set_raw_history(&raw);
  const std::vector<float> arrived = music(kRate);
  std::vector<std::vector<float>> played(2, arrived);
  run_blocks(graph, played, 480);
  CHECK(raw.written() == history.written());
  std::vector<std::vector<float>> kept;
  raw.copy(0, kRate, kept);
  CHECK(kept[0] == arrived);
  // POSITIVE CONTROL: the other history is the music as the rack hands it
  // on, which this rack has turned down — the one a new rack cannot be
  // judged on.
  std::vector<std::vector<float>> handed_on;
  history.copy(0, kRate, handed_on);
  CHECK(handed_on[0] != arrived);
  // And the arriving music's own loudest sample, chunk by chunk.
  const auto peak = raw.peak_over(0, kRate / 2);
  float loudest = 0.0f;
  for (uint32_t at = 0; at < kRate / 2; ++at) {
    loudest = std::max(loudest, std::fabs(arrived[at]));
  }
  CHECK(peak.has_value() && std::abs(*peak - loudest) < 1e-6);
}

void another_rack_is_judged_through_the_whole_chain() {
  std::printf("another rack is judged through the whole chain\n");
  const Chain none = chain_of(rack(false, 0.0));
  const Chain preset = chain_of(rack(true, -6.0));
  const std::vector<float> heard = music(kRate * 12);
  InputHistory history(kRate, 2, kLevelHistorySeconds);
  InputHistory raw(kRate, 2, kLevelHistorySeconds);
  Graph playing(none, kRate, 2, 480);
  play(playing, history, raw, heard);
  LevelPredictor predictor(kRate, 2, history.window_frames());
  predictor.accept(none, 0);
  // POSITIVE CONTROL: judged through the EQ alone, as every switch was, this
  // one is no change at all and nothing is predicted for it.
  CHECK(!predictor.eq_changed(preset));
  CHECK(!predictor.predict(preset, history, kNeverStop));
  CHECK(predictor.rack_changed(preset));
  CHECK(predictor.judge(preset) == LevelPredictor::Judgement::kChanged);
  const auto whole = predictor.predict_whole(preset, history, raw, kPlain,
                                             kLevelHistorySeconds, kNeverStop);
  CHECK(whole.has_value());
  if (!whole) return;
  const std::vector<float> window = last_window(heard, history);
  const double expected = allowed_on(preset, window) - allowed_on(none, window);
  std::printf("  predicted %+.3f dB, measured %+.3f dB, over %.1f s\n",
              whole->shift_db, expected, whole->seconds);
  // The rack does turn this music down, by most of its 6 dB.
  CHECK(expected > 4.0 && expected < 6.5);
  CHECK(std::abs(whole->shift_db - expected) < 0.1);
  CHECK(whole->seconds > 8.5);
  // What each chain does to the arriving music's loudest peak, for the
  // output to remember: the rack's 6 dB apart.
  CHECK(std::isfinite(whole->next_gain_db) && std::isfinite(whole->playing_gain_db));
  CHECK(std::abs(whole->next_gain_db - whole->playing_gain_db + 6.0) < 0.5);
  // Published just now, nothing measured on the chain playing: it is
  // replayed whole as well, and the answer is the same.
  LevelPredictor fresh(kRate, 2, history.window_frames());
  fresh.accept(none, history.written());
  const auto replayed = fresh.predict_whole(preset, history, raw, kPlain,
                                            kLevelHistorySeconds, kNeverStop);
  CHECK(replayed.has_value() && std::abs(replayed->shift_db - expected) < 0.1);
  // A first look, on the last second and a half.
  const auto first = predictor.predict_whole(preset, history, raw, kPlain,
                                             kFirstLookSeconds + 0.5, kNeverStop);
  CHECK(first.has_value());
  if (first) {
    std::printf("  first look %+.3f dB over %.1f s\n", first->shift_db, first->seconds);
    CHECK(first->seconds > 1.0 && first->seconds < 1.6);
    CHECK(std::abs(first->shift_db - whole->shift_db) < 0.5);
  }
  // Asked to stop, it stops; with nothing heard, nothing is said.
  CHECK(!predictor.predict_whole(preset, history, raw, kPlain, kLevelHistorySeconds,
                                 [] { return true; }));
  InputHistory silent(kRate, 2, kLevelHistorySeconds);
  InputHistory silent_raw(kRate, 2, kLevelHistorySeconds);
  record(silent, std::vector<float>(kRate * 12, 0.0f));
  record(silent_raw, std::vector<float>(kRate * 12, 0.0f));
  CHECK(!fresh.predict_whole(preset, silent, silent_raw, kPlain, kLevelHistorySeconds,
                             kNeverStop));
}

// A replay that takes longer than the history keeps its peaks past the
// window: a rack's ten seconds on a busy machine, on a thread below normal
// priority. The peaks the accepted chain was measured at used to be read
// after the replay, were gone by then, and the level was lost (Ivan,
// 2026-12-14: a preset's level 3.6 s late and "from 5.8 s of music" in his
// engine.log, the look that leaves the rack out; 4.5 dB under, measured on a
// busy core). The music here goes on for 1.8 s while the replay is three
// seconds in.
void a_replay_that_takes_its_time_still_gives_the_level() {
  std::printf("a replay slower than the history keeps its peaks\n");
  const Chain none = chain_of(rack(false, 0.0));
  const Chain preset = chain_of(rack(true, -6.0));
  const std::vector<float> heard = music(kRate * 12);
  InputHistory history(kRate, 2, kLevelHistorySeconds);
  InputHistory raw(kRate, 2, kLevelHistorySeconds);
  Graph playing(none, kRate, 2, 480);
  play(playing, history, raw, heard);
  LevelPredictor predictor(kRate, 2, history.window_frames());
  predictor.accept(none, 0);
  const std::vector<float> window = last_window(heard, history);
  const double expected = allowed_on(preset, window) - allowed_on(none, window);
  const uint64_t began = history.written();
  // Asked once a replayed block of 4096 frames: the 36th is three seconds in.
  int asked = 0;
  const auto meanwhile = [&] {
    if (++asked == 36) {
      play(playing, history, raw, music(kRate * 18 / 10));
    }
    return false;
  };
  const auto whole = predictor.predict_whole(preset, history, raw, kPlain,
                                             kLevelHistorySeconds, meanwhile);
  // POSITIVE CONTROL: the music did go on, and what the guard measured where
  // the replay's stretch begins is no longer kept.
  CHECK(asked > 36);
  CHECK(history.written() == began + kRate * 18 / 10);
  CHECK(!history.peak_over(began - kRate * 94 / 10, began - kRate * 9).has_value());
  CHECK(whole.has_value());
  if (!whole) return;
  std::printf("  predicted %+.3f dB, measured %+.3f dB, over %.1f s\n",
              whole->shift_db, expected, whole->seconds);
  CHECK(std::abs(whole->shift_db - expected) < 0.1);
  CHECK(whole->seconds > 8.5);
}

void under_the_ceiling_another_rack_moves_nothing() {
  std::printf("music under the ceiling: another rack moves nothing\n");
  const Chain none = chain_of(rack(false, 0.0));
  const Chain preset = chain_of(rack(true, -6.0));
  const std::vector<float> heard = music(kRate * 12, 0.2);
  InputHistory history(kRate, 2, kLevelHistorySeconds);
  InputHistory raw(kRate, 2, kLevelHistorySeconds);
  Graph playing(none, kRate, 2, 480);
  play(playing, history, raw, heard);
  LevelPredictor predictor(kRate, 2, history.window_frames());
  predictor.accept(none, 0);
  const auto whole = predictor.predict_whole(preset, history, raw, kPlain,
                                             kLevelHistorySeconds, kNeverStop);
  CHECK(whole.has_value());
  if (!whole) return;
  const std::vector<float> window = last_window(heard, history);
  const double before = replayed_peak_db(whole_replay_chain_of(none), window);
  const double after = replayed_peak_db(whole_replay_chain_of(preset), window);
  std::printf("  peaks %.2f -> %.2f dBFS, predicted %+.3f dB\n", before, after,
              whole->shift_db);
  // POSITIVE CONTROL: the two chains' peaks are as far apart as on a hot
  // master, and their plain difference would have lifted the level by it —
  // from a level that is 0 dB already, with room to spare.
  CHECK(before - after > 4.0);
  CHECK(before < -1.0);
  CHECK(std::abs(whole->shift_db) < 1e-9);
}

void a_chain_heard_before_starts_where_it_is_remembered() {
  std::printf("a chain heard before starts where it is remembered\n");
  const Chain none = chain_of(rack(false, 0.0));
  const Chain preset = chain_of(rack(true, -6.0));
  const std::vector<float> heard = music(kRate * 12);
  InputHistory history(kRate, 2, kLevelHistorySeconds);
  InputHistory raw(kRate, 2, kLevelHistorySeconds);
  Graph playing(none, kRate, 2, 480);
  play(playing, history, raw, heard);
  LevelPredictor predictor(kRate, 2, history.window_frames());
  predictor.accept(none, 0);
  ChainLevelMemory memory;
  // POSITIVE CONTROL: never heard on this output, there is nowhere to start.
  CHECK(!predictor.hint(preset, history, raw, memory));
  const auto whole = predictor.predict_whole(preset, history, raw, kPlain,
                                             kLevelHistorySeconds, kNeverStop);
  CHECK(whole.has_value());
  if (!whole) return;
  memory.remember(LevelPredictor::whole_signature(preset), whole->next_gain_db);
  const auto hint = predictor.hint(preset, history, raw, memory);
  CHECK(hint.has_value());
  if (!hint) return;
  std::printf("  remembered %+.3f dB, judged %+.3f dB\n", *hint, whole->shift_db);
  CHECK(std::abs(*hint - whole->shift_db) < 0.3);
  // The chain playing was measured for it, and is remembered from that.
  CHECK(memory.recall(LevelPredictor::whole_signature(none)).has_value());
  // And back, the preset only just accepted: its EQ is the one that has
  // played all along, but nothing the guard measured is this rack's, so it
  // is from what is remembered of both — the same distance the other way.
  LevelPredictor& after = predictor;
  after.accept(preset, history.written());
  const auto back = after.hint(none, history, raw, memory);
  CHECK(back.has_value() && std::abs(*back + whole->shift_db) < 0.3);
  // Silence arriving says nothing about where a level would land.
  InputHistory silent(kRate, 2, kLevelHistorySeconds);
  InputHistory silent_raw(kRate, 2, kLevelHistorySeconds);
  record(silent, std::vector<float>(kRate * 12, 0.0f));
  record(silent_raw, std::vector<float>(kRate * 12, 0.0f));
  CHECK(!after.hint(none, silent, silent_raw, memory));
}

void the_memory_keeps_a_handful_of_chains() {
  std::printf("the memory keeps a handful of chains\n");
  ChainLevelMemory memory;
  CHECK(!memory.recall("a"));
  memory.remember("a", -2.5);
  memory.remember("b", 1.0);
  CHECK(memory.recall("a") == -2.5);
  // Remembered again, a chain is the newest and says the new thing.
  memory.remember("a", -3.0);
  CHECK(memory.recall("a") == -3.0);
  // A dial dragged across its range is a new chain at every step.
  for (int step = 0; step < 40; ++step) {
    memory.remember("step" + std::to_string(step), step);
  }
  CHECK(!memory.recall("a") && !memory.recall("b") && !memory.recall("step0"));
  CHECK(memory.recall("step39") == 39.0);
}

}  // namespace

int main() {
  std::printf("fluideq engine level through the whole chain\n");
  a_graph_keeps_the_music_as_it_arrives();
  another_rack_is_judged_through_the_whole_chain();
  a_replay_that_takes_its_time_still_gives_the_level();
  under_the_ceiling_another_rack_moves_nothing();
  a_chain_heard_before_starts_where_it_is_remembered();
  the_memory_keeps_a_handful_of_chains();
  return report();
}
