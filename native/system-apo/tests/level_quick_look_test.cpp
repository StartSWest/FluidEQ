/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * An EQ edit's first look and the way back to a sound (Ivan, 2026-12-11:
 * "more smooth volume changes while keeping level as same as possible while
 * tuning EQ or changing preset or tune"): a second and a half judged as the
 * ten seconds are, for a level to move to while a dial is still being
 * turned — the passage that set the level, where the guard measured it; the
 * ten seconds left exactly as they were by every look taken on the way
 * (`level_prediction.h`); and the distance a level moved between two
 * sounds, taken the other way on the way back (`level_returns.h`).
 * Apart from `level_prediction_test.cpp`, which had reached 480 lines.
 */

#include <algorithm>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <string>
#include <vector>

#include "../src/input_history.h"
#include "../src/level_prediction.h"
#include "../src/level_returns.h"
#include "graph_test_support.h"
#include "level_test_support.h"

using namespace fluideq_engine_test;
using fluideq_engine::Chain;
using fluideq_engine::InputHistory;
using fluideq_engine::LevelPredictor;
using fluideq_engine::LevelReturns;

namespace {

/**
 * An EQ edit's first look (`LevelPredictor::quick_look`): the last second
 * and a half judged as the ten seconds are, for a level to move to while a
 * dial is still being turned.
 */
void a_quick_look_says_what_the_ten_seconds_say() {
  std::printf("a quick look says what the ten seconds say\n");
  const std::vector<float> heard = music(kRate * 14);
  InputHistory history(kRate, 2, fluideq_engine::kLevelHistorySeconds);
  record(history, std::vector<float>(heard.begin(), heard.begin() + kRate * 12));
  LevelPredictor predictor(kRate, 2, history.window_frames());
  const Chain flat = auto_chain("", -0.2);
  const Chain bass = auto_chain(kBass6, -6.2);
  predictor.accept(flat, history.written());
  const auto quick = predictor.quick_look(bass, history, kNeverStop);
  const auto full = predictor.predict(bass, history, kNeverStop);
  CHECK(quick.has_value() && full.has_value());
  if (!quick || !full) return;
  std::printf("  quick %+.3f dB on %.1f s, the ten seconds %+.3f dB on %.1f s\n",
              quick->shift_db, quick->seconds, full->shift_db, full->seconds);
  // POSITIVE CONTROL: there is a level to find, and the look is a short one.
  CHECK(full->shift_db < -1.0);
  CHECK(quick->seconds < 2.1 && quick->seconds >= 1.0);
  CHECK(std::abs(quick->shift_db - full->shift_db) < 0.3);
  // The same EQ is no look at all, as it is no prediction.
  CHECK(!predictor.quick_look(flat, history, kNeverStop));
  // A look that is told to stop gives nothing, and leaves nothing behind.
  CHECK(!predictor.quick_look(bass, history, [] { return true; }));

  // A drag: every step looked at, the music going on, and the ten seconds
  // that follow say exactly what they say with no look taken on the way —
  // a look keeps a replay of its own and never cuts theirs short.
  LevelPredictor untouched(kRate, 2, history.window_frames());
  untouched.accept(flat, history.written());
  size_t played = kRate * 12;
  double last_look = 0.0;
  for (int gain = 1; gain <= 6; ++gain) {
    const Chain step = auto_chain("Filter: ON LSC Fc 100 Hz Gain " +
                                      std::to_string(gain) + " dB Q 0.71\n",
                                  -0.2 - gain);
    const auto look = predictor.quick_look(step, history, kNeverStop, kRate * 12);
    CHECK(look.has_value());
    if (look) {
      // Each look is against the chain accepted, not the step before: the
      // level it gives only ever goes down as the bass goes up.
      CHECK(look->shift_db <= last_look + 0.05);
      last_look = look->shift_db;
    }
    record(history, std::vector<float>(heard.begin() + static_cast<std::ptrdiff_t>(played),
                                       heard.begin() + static_cast<std::ptrdiff_t>(played + kRate / 25)));
    played += kRate / 25;
  }
  const auto after_looks = predictor.predict(bass, history, kNeverStop, kRate * 12);
  const auto without = untouched.predict(bass, history, kNeverStop, kRate * 12);
  CHECK(after_looks.has_value() && without.has_value());
  if (!after_looks || !without) return;
  std::printf("  after six looks %+.3f dB on %.1f s, with none %+.3f dB on %.1f s; the last look %+.3f dB\n",
              after_looks->shift_db, after_looks->seconds, without->shift_db,
              without->seconds, last_look);
  CHECK(after_looks->shift_db == without->shift_db);
  CHECK(after_looks->seconds == without->seconds);
  CHECK(after_looks->seconds > 8.0);
  CHECK(std::abs(last_look - after_looks->shift_db) < 0.3);
}

/**
 * The look is at the passage that set the level, not at the last moments:
 * a record whose loudest peak is a hit some seconds back, and whose last
 * moments are a bass line under the ceiling's reach. A bass boost raises
 * the last moments and leaves the hit alone, so the level has nowhere to go
 * — which the ten seconds say, and the look says with them.
 */
void a_quick_look_is_at_the_passage_that_set_the_level() {
  std::printf("a quick look is at the passage that set the level\n");
  // Twelve seconds of a 60 Hz line at -4.4 dBFS, which stops for a moment
  // at 6 s to let a 2 kHz hit through at +2.9 dBFS: the hit is the loudest
  // peak and holds no bass; the line, 6 dB up, is over the ceiling too.
  std::vector<float> heard(kRate * 12);
  for (uint32_t at = 0; at < heard.size(); ++at) {
    const double t = static_cast<double>(at) / kRate;
    // The line faded out and in over 50 ms either side of the hit.
    const double away = std::abs(t - 6.025);
    const double line = away < 0.1 ? 0.0
        : away < 0.15 ? 0.5 - 0.5 * std::cos(kPi * (away - 0.1) / 0.05) : 1.0;
    double sample = 0.6 * line * std::sin(2.0 * kPi * 60.0 * t);
    if (t >= 6.0 && t < 6.05) {
      sample += 1.4 * std::sin(2.0 * kPi * 2000.0 * t) *
                (0.5 - 0.5 * std::cos(2.0 * kPi * (t - 6.0) / 0.05));
    }
    heard[at] = static_cast<float>(sample);
  }
  const Chain flat = auto_chain("", -0.2);
  const Chain bass = auto_chain(kBass6, -6.2);
  // Played through the flat chain, so the guard's peaks are in the history.
  InputHistory history(kRate, 2, fluideq_engine::kLevelHistorySeconds);
  fluideq_engine::Graph playing(flat, kRate, 2, 480);
  playing.set_history(&history);
  std::vector<std::vector<float>> played(2, heard);
  run_blocks(playing, played, 480);
  LevelPredictor predictor(kRate, 2, history.window_frames());
  predictor.accept(flat, 0);
  const auto quick = predictor.quick_look(bass, history, kNeverStop);
  const auto full = predictor.predict(bass, history, kNeverStop);
  CHECK(quick.has_value() && full.has_value());
  if (!quick || !full) return;
  // POSITIVE CONTROL: the last second and a half alone, as a look that has
  // no measured peaks to go by takes it (the accepted chain only just
  // accepted): the bass line, which the boost does raise.
  LevelPredictor recent(kRate, 2, history.window_frames());
  recent.accept(flat, history.written() - kRate / 2);
  const auto last_moments = recent.quick_look(bass, history, kNeverStop);
  CHECK(last_moments.has_value());
  if (!last_moments) return;
  std::printf("  the passage that set it %+.3f dB, the ten seconds %+.3f dB; the last moments %+.3f dB\n",
              quick->shift_db, full->shift_db, last_moments->shift_db);
  CHECK(std::abs(full->shift_db) < 0.3);
  CHECK(std::abs(quick->shift_db - full->shift_db) < 0.3);
  CHECK(last_moments->shift_db < full->shift_db - 1.5);
}

/**
 * Going back to a sound moves the level the distance it came, the other
 * way (`level_returns.h`): judged afresh on the ten seconds it happens to be
 * left on, a Tone switched on and off again left a record 2 dB quieter than
 * it had been.
 */
void a_sound_gone_back_to_goes_the_distance_it_came() {
  std::printf("a sound gone back to goes the distance it came\n");
  constexpr uint64_t kMinute = uint64_t{kRate} * 60;
  LevelReturns returns(kMinute);
  // POSITIVE CONTROL: nothing measured, nothing to go back by.
  CHECK(!returns.between("before", "draft", 0));
  returns.settled("before", "draft", -2.2, kRate * 100);
  const auto back = returns.between("draft", "before", kRate * 104);
  const auto again = returns.between("before", "draft", kRate * 108);
  CHECK(back.has_value() && std::abs(*back - 2.2) < 1e-9);
  CHECK(again.has_value() && std::abs(*again + 2.2) < 1e-9);
  // A third sound, measured from the second: all three agree, in any order.
  returns.settled("draft", "preset", +3.0, kRate * 110);
  const auto across = returns.between("before", "preset", kRate * 112);
  const auto home = returns.between("preset", "before", kRate * 112);
  CHECK(across.has_value() && std::abs(*across - 0.8) < 1e-9);
  CHECK(home.has_value() && std::abs(*home + 0.8) < 1e-9);
  // The same sound again is no move, and a sound never settled has none.
  const auto same = returns.between("draft", "draft", kRate * 112);
  CHECK(same.has_value() && *same == 0.0);
  CHECK(!returns.between("before", "never heard", kRate * 112));
  // A minute of music on, a move is measured again: "before" was last
  // measured at 100 s, the other two at 110 s.
  CHECK(returns.between("draft", "preset", kRate * 169).has_value());
  CHECK(!returns.between("draft", "before", kRate * 169));
  CHECK(!returns.between("draft", "preset", kRate * 171));
  // Measured from a sound whose own measurement is stale, a move starts a
  // frame of its own: nothing older is carried into it.
  returns.settled("before", "draft", -1.0, kRate * 200);
  const auto fresh = returns.between("draft", "before", kRate * 201);
  CHECK(fresh.has_value() && std::abs(*fresh - 1.0) < 1e-9);
  CHECK(!returns.between("draft", "preset", kRate * 201));
  // And nothing fresher either, though it is within its minute: "there" is
  // measured from "draft" at 230 s, "before" goes stale at 260 s, and a move
  // measured from "before" after that is no way to "there" — the only link
  // between them is the stale one.
  returns.settled("draft", "there", +2.0, kRate * 230);
  CHECK(returns.between("before", "there", kRate * 231).has_value());
  returns.settled("before", "elsewhere", -3.0, kRate * 262);
  CHECK(returns.between("before", "elsewhere", kRate * 263).has_value());
  CHECK(!returns.between("there", "elsewhere", kRate * 263));
  // Another song forgets them all.
  returns.forget();
  CHECK(!returns.between("draft", "before", kRate * 201));
}

}  // namespace

int main() {
  std::printf("fluideq engine level quick look\n");
  a_quick_look_says_what_the_ten_seconds_say();
  a_quick_look_is_at_the_passage_that_set_the_level();
  a_sound_gone_back_to_goes_the_distance_it_came();
  return report();
}
