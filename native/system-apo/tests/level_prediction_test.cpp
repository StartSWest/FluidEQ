/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Auto normalize's level for an edit, worked out on the music just heard
 * (`level_prediction.h`): the music the audio thread keeps, the level it
 * predicts against a direct measurement of the same music, the cases with
 * nothing to go on, a drag's steps adding up, and an edit taking the level
 * when it arrives where it used to drop by the curve's worst case and climb.
 */

#include <algorithm>
#include <cmath>
#include <cstddef>
#include <functional>
#include <limits>
#include <memory>
#include <string>
#include <vector>

#include "../src/input_history.h"
#include "../src/level_prediction.h"
#include "../src/level_mailbox.h"
#include "fluideq/primitives.h"
#include "graph_test_support.h"
#include "level_test_support.h"

using namespace fluideq_engine_test;
using fluideq_engine::Chain;
using fluideq_engine::Graph;
using fluideq_engine::InputHistory;
using fluideq_engine::LevelPredictor;
using fluideq_engine::LevelMailbox;

namespace {

void history_keeps_the_window_and_what_it_was_given() {
  std::printf("the history keeps the last window as it was given\n");
  // One second of window, one of slack: two seconds kept.
  InputHistory history(kRate, 2, 1.0);
  CHECK(history.window_frames() == kRate);
  std::vector<float> ramp(kRate * 3);
  for (size_t at = 0; at < ramp.size(); ++at) {
    ramp[at] = static_cast<float>(at) / 1e6f;
  }
  record(history, ramp);
  CHECK(history.written() == ramp.size());
  std::vector<std::vector<float>> out;
  // Asked for everything, it hands back only what it still keeps.
  InputHistory::Stretch got = history.copy(0, history.written(), out);
  CHECK(got.to == ramp.size());
  CHECK(got.from == ramp.size() - 2 * kRate);
  CHECK(out.size() == 2 && out[0].size() == got.to - got.from);
  CHECK(out[0].front() == ramp[got.from] && out[1].back() == ramp.back());
  // The window itself, exactly.
  got = history.copy(ramp.size() - kRate, ramp.size() + 999, out);
  CHECK(got.from == ramp.size() - kRate && got.to == ramp.size());
  CHECK(out[0][123] == ramp[got.from + 123]);
  // Nothing recorded there yet.
  got = history.copy(ramp.size() + 10, ramp.size() + 20, out);
  CHECK(got.from == got.to && out[0].empty());
  // A missing plane is silence, not whatever the slot held.
  const float* silent[2] = {nullptr, ramp.data()};
  history.record(silent, 480);
  got = history.copy(ramp.size(), ramp.size() + 480, out);
  CHECK(got.to - got.from == 480);
  CHECK(*std::max_element(out[0].begin(), out[0].end()) == 0.0f);
  CHECK(out[1][5] == ramp[5]);
}

void a_graph_records_the_music_as_it_reaches_the_eq() {
  std::printf("a graph records the music as it reaches the EQ\n");
  InputHistory history(kRate, 2, 1.0);
  Graph graph(auto_chain(kBass6, -6.2), kRate, 2, 480);
  graph.set_history(&history);
  std::vector<float> left = music(480), right = left;
  const std::vector<float> before = left;
  float* planes[2] = {left.data(), right.data()};
  graph.process(planes, 480);
  std::vector<std::vector<float>> out;
  history.copy(0, 480, out);
  // What went in, not what the EQ made of it.
  CHECK(out[0] == before);
  CHECK(left != before);
}

void the_level_moves_by_what_the_new_eq_does_to_this_music() {
  std::printf("the level moves by what the new EQ does to this music\n");
  const std::vector<float> heard = music(kRate * 12);
  InputHistory history(kRate, 2, fluideq_engine::kLevelHistorySeconds);
  record(history, heard);
  LevelPredictor predictor(kRate, 2, history.window_frames());
  const Chain flat = auto_chain("", -0.2);
  const Chain bass = auto_chain(kBass6, -6.2);
  predictor.accept(flat, history.written());
  const auto level = predictor.predict(bass, history, kNeverStop);
  CHECK(level.has_value());
  if (!level) return;
  const std::vector<float> window(
      heard.end() - static_cast<std::ptrdiff_t>(history.window_frames()),
      heard.end());
  const double expected =
      measured_peak_db(flat, window) - measured_peak_db(bass, window);
  std::printf("  predicted %+.3f dB, measured %+.3f dB, over %.1f s\n",
              level->shift_db, expected, level->seconds);
  // POSITIVE CONTROL: the boost does raise this music's peak, by less than
  // the 6 dB the curve's worst case would have taken off.
  CHECK(expected < -1.0 && expected > -6.0);
  CHECK(std::abs(level->shift_db - expected) < 0.05);
  CHECK(level->seconds > 8.5);
  // And back: the same distance the other way.
  predictor.accept(bass, history.written());
  const auto back = predictor.predict(flat, history, kNeverStop);
  CHECK(back.has_value() && std::abs(back->shift_db + level->shift_db) < 0.05);
}

/**
 * A level is what the peaks allow, never their plain difference: the guard
 * holds 0 dB at most, so under the ceiling a louder EQ asks nothing of it.
 */
void under_the_ceiling_an_edit_moves_nothing() {
  std::printf("music under the ceiling: an edit moves nothing\n");
  const std::vector<float> heard = music(kRate * 12, kUnderTheCeiling);
  InputHistory history(kRate, 2, fluideq_engine::kLevelHistorySeconds);
  record(history, heard);
  LevelPredictor predictor(kRate, 2, history.window_frames());
  const Chain flat = auto_chain("", -0.2);
  const Chain bass = auto_chain(kBass6, -6.2);
  predictor.accept(flat, history.written());
  const auto level = predictor.predict(bass, history, kNeverStop);
  CHECK(level.has_value());
  if (!level) return;
  const std::vector<float> window(
      heard.end() - static_cast<std::ptrdiff_t>(history.window_frames()),
      heard.end());
  const double before = measured_peak_db(flat, window);
  const double after = measured_peak_db(bass, window);
  std::printf("  peaks %.2f -> %.2f dBFS, predicted %+.3f dB\n", before, after,
              level->shift_db);
  // POSITIVE CONTROL: the boost raises this music's peak as it raises a hot
  // master's (`the_level_moves_by_what_the_new_eq_does_to_this_music`), and
  // the plain difference of the two peaks would have taken that off.
  CHECK(after - before > 1.0);
  CHECK(after < -1.0);
  CHECK(std::abs(level->shift_db) < 1e-9);
}

/** What a first look is weighed against before it is taken (`watcher_level.cpp`). */
void where_a_level_waits_is_how_much_lower_its_curve_stands() {
  std::printf("where a level waits is how much lower its curve stands\n");
  LevelPredictor predictor(kRate, 2, kRate * 10);
  const Chain flat = auto_chain("", -0.2);
  const Chain bass = auto_chain(kBass6, -6.2);
  CHECK(predictor.held_estimate(bass) == 0.0);
  predictor.accept(flat, 0);
  CHECK(std::abs(predictor.held_estimate(bass) + 6.0) < 1e-9);
  CHECK(predictor.held_estimate(flat) == 0.0);
  // A quieter curve never lifts a waiting level.
  predictor.accept(bass, 0);
  CHECK(predictor.held_estimate(flat) == 0.0);
}

void a_curve_is_judged_on_less_music_and_still_right() {
  std::printf("a graphic curve is judged on less music, and still right\n");
  const std::vector<float> heard = music(kRate * 12);
  InputHistory history(kRate, 2, fluideq_engine::kLevelHistorySeconds);
  record(history, heard);
  LevelPredictor predictor(kRate, 2, history.window_frames());
  const Chain flat = auto_chain("", -0.2);
  const Chain curve = auto_chain("GraphicEQ: 20 5; 150 5; 400 0; 20000 0\n", -5.2);
  predictor.accept(flat, history.written());
  const auto level = predictor.predict(curve, history, kNeverStop);
  CHECK(level.has_value());
  if (!level) return;
  const std::vector<float> window(heard.end() - kRate * 4, heard.end());
  const double expected =
      measured_peak_db(flat, window) - measured_peak_db(curve, window);
  std::printf("  predicted %+.3f dB, measured %+.3f dB, over %.1f s\n",
              level->shift_db, expected, level->seconds);
  CHECK(level->seconds < 4.0 && level->seconds > 2.5);
  CHECK(expected < -1.0);
  CHECK(std::abs(level->shift_db - expected) < 0.05);
}

/**
 * The level predicted for `next` over music `playing` has put through its own
 * graph, so the guard measured every block — `playing` published before the
 * music, or just now, when nothing has been measured on it yet.
 */
std::optional<LevelPredictor::Prediction> predicted_after_playing(
    const Chain& playing, const Chain& next, bool published_before) {
  InputHistory history(kRate, 2, fluideq_engine::kLevelHistorySeconds);
  Graph graph(playing, kRate, 2, 480);
  graph.set_history(&history);
  std::vector<std::vector<float>> played(2, music(kRate * 12));
  run_blocks(graph, played, 480);
  LevelPredictor predictor(kRate, 2, history.window_frames());
  predictor.accept(playing, published_before ? 0 : history.written());
  return predictor.predict(next, history, kNeverStop);
}

void what_the_guard_measured_stands_in_for_a_replay() {
  std::printf("what the guard measured stands in for a replay\n");
  // A band of Your EQ's, so its phase choice applies to it.
  const Chain bright = auto_chain(
      "# FluidEQEqLayer: ON\nFilter: ON PK Fc 8000 Hz Gain 6 dB Q 1\n", -6.2);
  const Chain bass = auto_chain(kBass6, -6.2);
  // Published before the music: measured over the whole window. Published
  // just now: nothing measured on it yet, so replayed.
  const auto measured = predicted_after_playing(bright, bass, true);
  const auto replayed = predicted_after_playing(bright, bass, false);
  CHECK(measured.has_value() && replayed.has_value());
  if (!measured || !replayed) return;
  std::printf("  measured %+.3f dB, replayed %+.3f dB\n", measured->shift_db,
              replayed->shift_db);
  CHECK(replayed->shift_db < -1.0);
  CHECK(std::abs(measured->shift_db - replayed->shift_db) < 0.1);
}

void a_chain_in_linear_phase_is_replayed() {
  std::printf("a chain playing in linear phase is replayed, not measured\n");
  // A narrow boost on the kick: in linear phase its ringing is spread either
  // side of the hit, and the loudest peak lands lower than in minimum phase.
  const std::string boom =
      "# FluidEQEqLayer: ON\nFilter: ON PK Fc 58 Hz Gain 12 dB Q 4\n";
  const Chain minimum = auto_chain(boom, -12.2);
  Chain linear = minimum;
  linear.minimum_eq_phase = false;
  linear.minimum_curve_phase = false;
  const Chain airy =
      auto_chain(boom + "Filter: ON PK Fc 8000 Hz Gain 1 dB Q 1\n", -12.2);
  const auto replayed = predicted_after_playing(minimum, airy, false);
  const auto from_linear = predicted_after_playing(linear, airy, true);
  CHECK(replayed.has_value() && from_linear.has_value());
  if (!replayed || !from_linear) return;
  std::printf("  replayed %+.3f dB, with linear phase playing %+.3f dB\n",
              replayed->shift_db, from_linear->shift_db);
  // Judged by its measured peaks, the linear chain would read as the edit
  // changing the level by how far linear and minimum phase differ.
  CHECK(std::abs(from_linear->shift_db - replayed->shift_db) < 0.05);
}

void nothing_to_go_on_is_no_prediction() {
  std::printf("nothing to go on is no prediction\n");
  const Chain flat = auto_chain("", -0.2);
  const Chain bass = auto_chain(kBass6, -6.2);
  InputHistory quiet(kRate, 2, fluideq_engine::kLevelHistorySeconds);
  record(quiet, std::vector<float>(kRate * 12, 0.0f));
  InputHistory loud(kRate, 2, fluideq_engine::kLevelHistorySeconds);
  record(loud, music(kRate * 12));
  InputHistory short_one(kRate, 2, fluideq_engine::kLevelHistorySeconds);
  record(short_one, music(kRate));
  LevelPredictor predictor(kRate, 2, loud.window_frames());
  using Judgement = LevelPredictor::Judgement;
  // No chain playing yet.
  CHECK(!predictor.predict(bass, loud, kNeverStop));
  CHECK(predictor.judge(bass) == Judgement::kNone);
  predictor.accept(flat, loud.written());
  // POSITIVE CONTROL: with music heard, the same edit is predicted.
  CHECK(predictor.predict(bass, loud, kNeverStop).has_value());
  CHECK(predictor.judge(bass) == Judgement::kChanged);
  CHECK(!predictor.predict(bass, quiet, kNeverStop));
  CHECK(!predictor.predict(bass, short_one, kNeverStop));
  // The EQ unchanged under a preamp the app sized again: its level is the
  // level already settled, which the judgement says unreplayed.
  Chain resized = flat;
  resized.auto_preamp_start_db = -3.0;
  CHECK(!predictor.predict(resized, loud, kNeverStop));
  CHECK(predictor.judge(resized) == Judgement::kSame);
  // The EQ unchanged under another rack: nothing for this replay to say,
  // and a change all the same (`level_whole_chain_test.cpp`).
  Chain rack_only = flat;
  rack_only.dsp_values = {1.0, 2.0};
  CHECK(!predictor.predict(rack_only, loud, kNeverStop));
  CHECK(predictor.judge(rack_only) == Judgement::kChanged);
  CHECK(predictor.rack_changed(rack_only) && !predictor.eq_changed(rack_only));
  // Auto normalize off on either side.
  const Chain manual = chain_from(std::string(kBass6) +
                                  "Preamp: -6 dB\n# FluidEQAutoPreamp: OFF\n");
  CHECK(!predictor.predict(manual, loud, kNeverStop));
  CHECK(predictor.judge(manual) == Judgement::kNone);
  predictor.accept(manual, loud.written());
  CHECK(!predictor.predict(flat, loud, kNeverStop));
  // Asked to stop, it stops.
  predictor.accept(flat, loud.written());
  CHECK(!predictor.predict(bass, loud, [] { return true; }));
}

void a_drags_steps_add_up_to_the_whole_change() {
  std::printf("a drag's steps add up to the whole change\n");
  const std::vector<float> heard = music(kRate * 14);
  InputHistory history(kRate, 2, fluideq_engine::kLevelHistorySeconds);
  record(history, std::vector<float>(heard.begin(), heard.begin() + kRate * 12));
  LevelPredictor predictor(kRate, 2, history.window_frames());
  const Chain flat = auto_chain("", -0.2);
  predictor.accept(flat, history.written());
  double total = 0.0;
  size_t played = kRate * 12;
  for (int gain = 1; gain <= 8; ++gain) {
    const Chain step = auto_chain("Filter: ON LSC Fc 100 Hz Gain " +
                                      std::to_string(gain) + " dB Q 0.71\n",
                                  -0.2 - gain);
    const auto level = predictor.predict(step, history, kNeverStop);
    CHECK(level.has_value());
    if (level) total += level->shift_db;
    predictor.accept(step, history.written());
    // A step every quarter of a second, the music going on in between.
    record(history, std::vector<float>(heard.begin() + static_cast<std::ptrdiff_t>(played),
                                       heard.begin() + static_cast<std::ptrdiff_t>(played + kRate / 4)));
    played += kRate / 4;
  }
  LevelPredictor whole(kRate, 2, history.window_frames());
  whole.accept(flat, history.written());
  const auto at_once = whole.predict(auto_chain("Filter: ON LSC Fc 100 Hz Gain 8 dB Q 0.71\n", -8.2),
                                     history, kNeverStop);
  CHECK(at_once.has_value());
  if (!at_once) return;
  std::printf("  eight steps %+.3f dB, one edit %+.3f dB\n", total, at_once->shift_db);
  // Each step judged against the chain it replaces: the steps telescope into
  // the one edit rather than counting the first steps again at every step.
  CHECK(std::abs(total - at_once->shift_db) < 0.1);
  CHECK(at_once->shift_db < -2.0);
}

/** The guard's gain once the handover has settled, and three seconds later. */
struct Handover {
  double before = 0, soon = 0, later = 0;
};

/** How the edit's level reaches the graph playing it (`level_mailbox.h`). */
enum class Arrival {
  /** None is expected: the old way. */
  kNotExpected,
  /** Before the handover, as when the prediction beats the audio thread. */
  kFirst,
  /** A fifth of a second after the edit is heard. */
  kLater,
  /** Only a level posted for another graph. */
  kOtherGraph,
  /** A prediction that had nothing to go on. */
  kNothingToGoOn,
};

Handover hand_over(Arrival arrival) {
  const Chain flat = auto_chain("", -0.2);
  const Chain bass = auto_chain(kBass6, -6.2);
  const std::vector<float> heard = music(kRate * 20);
  InputHistory history(kRate, 2, fluideq_engine::kLevelHistorySeconds);
  Graph previous(flat, kRate, 2, 480);
  previous.set_history(&history);
  // Twelve seconds: the history full, and the guard settled on this music.
  std::vector<std::vector<float>> played(
      2, std::vector<float>(heard.begin(), heard.begin() + kRate * 12));
  run_blocks(previous, played, 480);
  Handover result;
  result.before = previous.auto_preamp_gain_db();
  LevelPredictor predictor(kRate, 2, history.window_frames());
  predictor.accept(flat, 0);
  Graph next(bass, kRate, 2, 480);
  next.set_history(&history);
  next.request_state_transfer();
  LevelMailbox mailbox;
  constexpr uint32_t kGeneration = 7;
  float shift_db = 0.0f;
  if (arrival != Arrival::kNotExpected) {
    next.expect_level(&mailbox, kGeneration);
    const auto level = predictor.predict(bass, history, kNeverStop);
    CHECK(level.has_value());
    if (level) shift_db = static_cast<float>(level->shift_db);
  }
  if (arrival == Arrival::kFirst) mailbox.post(kGeneration, shift_db);
  if (arrival == Arrival::kOtherGraph) mailbox.post(kGeneration - 1, shift_db);
  if (arrival == Arrival::kNothingToGoOn) {
    mailbox.post(kGeneration, std::numeric_limits<float>::quiet_NaN());
  }
  next.adopt_state(&previous);
  std::vector<std::vector<float>> after(
      2, std::vector<float>(heard.begin() + kRate * 12, heard.begin() + kRate * 16));
  std::vector<float*> planes(2);
  for (uint32_t at = 0; at < after[0].size(); at += 480) {
    if (arrival == Arrival::kLater && at == kRate / 5) mailbox.post(kGeneration, shift_db);
    planes[0] = after[0].data() + at;
    planes[1] = after[1].data() + at;
    next.process(planes.data(), 480);
    if (at == kRate / 2) result.soon = next.auto_preamp_gain_db();
    if (at == kRate * 7 / 2) result.later = next.auto_preamp_gain_db();
  }
  return result;
}

void the_edit_takes_its_predicted_level_when_it_arrives() {
  std::printf("the edit takes its predicted level when it arrives\n");
  const Handover old_way = hand_over(Arrival::kNotExpected);
  const Handover first = hand_over(Arrival::kFirst);
  const Handover later = hand_over(Arrival::kLater);
  const Handover other = hand_over(Arrival::kOtherGraph);
  const Handover nothing = hand_over(Arrival::kNothingToGoOn);
  std::printf("  old way   %.2f -> %.2f -> %.2f dB\n", old_way.before, old_way.soon, old_way.later);
  std::printf("  nothing   %.2f -> %.2f -> %.2f dB\n", nothing.before, nothing.soon, nothing.later);
  std::printf("  first     %.2f -> %.2f -> %.2f dB\n", first.before, first.soon, first.later);
  std::printf("  later     %.2f -> %.2f -> %.2f dB\n", later.before, later.soon, later.later);
  std::printf("  other     %.2f -> %.2f -> %.2f dB\n", other.before, other.soon, other.later);
  // POSITIVE CONTROL: the old way drops by the curve's worst case and is
  // still climbing seconds later.
  CHECK(old_way.soon < old_way.before - 4.0);
  CHECK(old_way.later > old_way.soon + 1.0);
  // Predicted: down once, by what the bass adds to this music, and there.
  CHECK(first.soon < first.before - 1.0);
  CHECK(first.soon > old_way.soon + 1.0);
  CHECK(std::abs(first.later - first.soon) < 0.3);
  // Arriving after the edit is heard, it ends where arriving first does.
  CHECK(std::abs(later.later - first.later) < 0.05);
  // A level posted for another graph is not taken: the edit waits on its
  // curve's worst case, without the old way's climb.
  CHECK(std::abs(other.soon - (other.before - 6.0)) < 0.1);
  CHECK(std::abs(other.later - other.soon) < 0.1);
  // Nothing to go on: found the old way, drop and climb, from the same place.
  CHECK(std::abs(nothing.soon - old_way.soon) < 0.1);
  CHECK(std::abs(nothing.later - old_way.later) < 0.2);
}

/**
 * What the guard measured after another chain was published is that chain's,
 * not the accepted one's: only a replay stands in for it there.
 */
void only_what_the_accepted_chain_played_alone_is_measured() {
  std::printf("only what the accepted chain played alone is measured\n");
  const Chain bright = auto_chain(
      "# FluidEQEqLayer: ON\nFilter: ON PK Fc 8000 Hz Gain 6 dB Q 1\n", -6.2);
  const Chain loud = auto_chain(
      "# FluidEQEqLayer: ON\nFilter: ON PK Fc 440 Hz Gain 12 dB Q 1\n", -12.2);
  const Chain bass = auto_chain(kBass6, -6.2);
  InputHistory history(kRate, 2, fluideq_engine::kLevelHistorySeconds);
  const std::vector<float> heard = music(kRate * 12);
  Graph first(bright, kRate, 2, 480);
  first.set_history(&history);
  std::vector<std::vector<float>> early(
      2, std::vector<float>(heard.begin(), heard.begin() + kRate * 8));
  run_blocks(first, early, 480);
  // An edit to `loud` published and heard, its level not settled yet.
  const uint64_t others_from = history.written();
  Graph second(loud, kRate, 2, 480);
  second.set_history(&history);
  std::vector<std::vector<float>> late(
      2, std::vector<float>(heard.begin() + kRate * 8, heard.end()));
  run_blocks(second, late, 480);
  LevelPredictor limited(kRate, 2, history.window_frames());
  limited.accept(bright, 0);
  const auto kept_apart = limited.predict(bass, history, kNeverStop, others_from);
  LevelPredictor unlimited(kRate, 2, history.window_frames());
  unlimited.accept(bright, 0);
  const auto mixed_up = unlimited.predict(bass, history, kNeverStop);
  const auto alone = predicted_after_playing(bright, bass, true);
  CHECK(kept_apart.has_value() && mixed_up.has_value() && alone.has_value());
  if (!kept_apart || !mixed_up || !alone) return;
  std::printf("  kept apart %+.3f dB, alone %+.3f dB, mixed up %+.3f dB\n",
              kept_apart->shift_db, alone->shift_db, mixed_up->shift_db);
  CHECK(std::abs(kept_apart->shift_db - alone->shift_db) < 0.1);
  // POSITIVE CONTROL: counting the louder chain's peaks as the accepted
  // chain's moves the level by what that chain added.
  CHECK(std::abs(mixed_up->shift_db - alone->shift_db) > 3.0);
}

}  // namespace

int main() {
  std::printf("fluideq engine level prediction\n");
  history_keeps_the_window_and_what_it_was_given();
  a_graph_records_the_music_as_it_reaches_the_eq();
  the_level_moves_by_what_the_new_eq_does_to_this_music();
  under_the_ceiling_an_edit_moves_nothing();
  where_a_level_waits_is_how_much_lower_its_curve_stands();
  a_curve_is_judged_on_less_music_and_still_right();
  what_the_guard_measured_stands_in_for_a_replay();
  a_chain_in_linear_phase_is_replayed();
  nothing_to_go_on_is_no_prediction();
  a_drags_steps_add_up_to_the_whole_change();
  the_edit_takes_its_predicted_level_when_it_arrives();
  only_what_the_accepted_chain_played_alone_is_measured();
  return report();
}
