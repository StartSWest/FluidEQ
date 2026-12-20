/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A preset switch taking its level at the handover (`level_prediction.h`,
 * "a new rack is replayed too"): the guard moved by a better guess while it
 * holds, the graph switched to taking what is remembered of its chain, a
 * first look and the level itself — crossing over or with its state carried
 * across — and none of those moves a click. Each beside the switch as it was
 * before 2026-12-10, when the level stayed where the old rack left it.
 */

#include <algorithm>
#include <cmath>
#include <cstddef>
#include <vector>

#include "../src/input_history.h"
#include "../src/level_mailbox.h"
#include "../src/level_prediction.h"
#include "../src/output_guard.h"
#include "dsp_chain_fixture.h"
#include "graph_test_support.h"
#include "level_test_support.h"

using namespace fluideq_engine_test;
using fluideq_engine::Chain;
using fluideq_engine::Graph;
using fluideq_engine::InputHistory;
using fluideq_engine::LevelMailbox;
using fluideq_engine::LevelPredictor;
using fluideq_engine::OutputGuard;
using fluideq_engine::kFirstLookSeconds;
using fluideq_engine::kLevelHistorySeconds;

namespace {

void run(OutputGuard& guard, std::vector<std::vector<float>>& audio) {
  for (uint32_t offset = 0; offset < audio[0].size(); offset += 480) {
    float* planes[] = {audio[0].data() + offset, audio[1].data() + offset};
    guard.process(planes, std::min<uint32_t>(480, static_cast<uint32_t>(audio[0].size()) - offset),
                  true);
  }
}

// A preset switch: the curve's worst case knows nothing of what the new rack
// does to the level, so a better guess — what is remembered of the preset,
// then a first look at the music — moves the held level, up as well as down,
// and the hold goes on until the level itself arrives.
void a_better_guess_moves_a_held_level_and_keeps_the_hold() {
  OutputGuard guard(kRate, 2);
  guard.set_curve_level(-6);
  std::vector<std::vector<float>> audio(2, tone(1000, 0.05, kRate, 0));
  run(guard, audio);
  CHECK(std::abs(guard.gain_db() + 6) < 0.05);
  // No hold running: a guess is for an edit waiting for its level only.
  guard.estimate(+3);
  std::vector<std::vector<float>> idle(2, tone(1000, 0.05, kRate / 5, kRate));
  run(guard, idle);
  CHECK(std::abs(guard.gain_db() + 6) < 0.05);
  // POSITIVE CONTROL: held, the same curve keeps the level where it was.
  guard.hold(-6, kRate / 20, true);
  std::vector<std::vector<float>> held(2, tone(1000, 0.05, kRate / 5, kRate));
  run(guard, held);
  CHECK(guard.holding() && std::abs(guard.gain_db() + 6) < 0.05);
  // A guess that comes after the edit and says UP is not taken: the level
  // waits for the one that settles the edit (Ivan, 2026-12-14: "it needs to
  // make sure is safe ... hold volume until final changes").
  guard.estimate(+3);
  std::vector<std::vector<float>> guessed(2, tone(1000, 0.05, kRate, kRate));
  run(guard, guessed);
  CHECK(guard.holding() && std::abs(guard.gain_db() + 6) < 0.05);
  // POSITIVE CONTROL: one that says down is, at once and still held.
  guard.estimate(-2);
  std::vector<std::vector<float>> lowered(2, tone(1000, 0.05, kRate / 5, kRate));
  run(guard, lowered);
  CHECK(guard.holding() && std::abs(guard.gain_db() + 8) < 0.05);
  // A second guess is from the basis again, not from the first, and one
  // that asks less far down than the level already is leaves it there.
  guard.estimate(-3);
  std::vector<std::vector<float>> again(2, tone(1000, 0.05, kRate / 5, kRate));
  run(guard, again);
  CHECK(guard.holding() && std::abs(guard.gain_db() + 9) < 0.05);
  guard.estimate(-1);
  std::vector<std::vector<float>> back(2, tone(1000, 0.05, kRate / 5, kRate));
  run(guard, back);
  CHECK(guard.holding() && std::abs(guard.gain_db() + 9) < 0.05);
  // What is remembered comes with the edit, and raises it as it lowers it.
  OutputGuard remembered(kRate, 2);
  remembered.set_curve_level(-6);
  std::vector<std::vector<float>> first(2, tone(1000, 0.05, kRate, 0));
  run(remembered, first);
  remembered.hold(-6, kRate / 20, true);
  remembered.estimate(+3, OutputGuard::Arrival::kWithTheEdit);
  std::vector<std::vector<float>> known(2, tone(1000, 0.05, kRate / 5, kRate));
  run(remembered, known);
  CHECK(remembered.holding() && std::abs(remembered.gain_db() + 3) < 0.05);
  // A guess with nothing in it changes nothing.
  guard.estimate(std::nan(""));
  CHECK(guard.holding());
  // The level itself, from the same basis, ends the hold; never above 0 dB.
  guard.settle(+2.5, kRate / 20);
  std::vector<std::vector<float>> settled(2, tone(1000, 0.05, kRate / 2, kRate));
  run(guard, settled);
  CHECK(!guard.holding() && std::abs(guard.gain_db() + 3.5) < 0.1);
  guard.hold(-6, kRate / 20, true);
  guard.settle(+20, kRate / 20);
  std::vector<std::vector<float>> top(2, tone(1000, 0.05, kRate, kRate));
  run(guard, top);
  CHECK(guard.gain_db() < 0.001 && guard.gain_db() > -0.05);
  // Unheard — a graph still filling before it crosses over — the level is
  // simply there: nobody hears the limiter's gain step to it.
  OutputGuard filling(kRate, 2);
  filling.set_curve_level(-6);
  std::vector<std::vector<float>> before(2, tone(1000, 0.05, kRate, 0));
  run(filling, before);
  filling.hold(-6, kRate / 20, true);
  filling.estimate(+3, OutputGuard::Arrival::kUnheard);
  std::vector<std::vector<float>> one_block(2, tone(1000, 0.05, 480, kRate));
  run(filling, one_block);
  CHECK(filling.holding() && std::abs(filling.gain_db() + 3) < 0.05);
}

/** The guard's gain around a switch of rack. */
struct Switched {
  double before = 0, at_once = 0, soon = 0, later = 0;
};

/** What reaches the graph switched to (`level_mailbox.h`, `Graph::hint_level`). */
enum class Level {
  /**
   * The switch as it was before a rack was judged: the same EQ, so "its
   * level again", said at once.
   */
  kAsBefore,
  /** The level alone, most of a second after the switch is heard. */
  kSettled,
  /** A first look a fifth of a second in, then the level. */
  kFirstLook,
  /** What is remembered of the chain, at the handover; then the level. */
  kHinted,
};

Switched switch_rack(const std::vector<double>& from, const std::vector<double>& to,
                     Level how, double* judged = nullptr) {
  const Chain playing = chain_of(from);
  const Chain next_chain = chain_of(to);
  const std::vector<float> heard = music(kRate * 17);
  InputHistory history(kRate, 2, kLevelHistorySeconds);
  InputHistory raw(kRate, 2, kLevelHistorySeconds);
  Graph previous(playing, kRate, 2, 480);
  play(previous, history, raw,
       std::vector<float>(heard.begin(), heard.begin() + kRate * 12));
  Switched result;
  result.before = previous.auto_preamp_gain_db();
  LevelPredictor predictor(kRate, 2, history.window_frames());
  predictor.accept(playing, 0);
  const auto level = predictor.predict_whole(next_chain, history, raw, kPlain,
                                             kLevelHistorySeconds, kNeverStop);
  const auto first = predictor.predict_whole(next_chain, history, raw, kPlain,
                                             kFirstLookSeconds + 0.5, kNeverStop);
  CHECK(level.has_value() && first.has_value());
  if (!level || !first) return result;
  if (judged != nullptr) *judged = level->shift_db;
  Graph next(next_chain, kRate, 2, 480);
  next.set_history(&history);
  next.set_raw_history(&raw);
  next.request_state_transfer();
  LevelMailbox mailbox;
  constexpr uint32_t kGeneration = 7;
  next.expect_level(&mailbox, kGeneration);
  if (how == Level::kAsBefore) mailbox.post(kGeneration, 0.0f);
  if (how == Level::kHinted) next.hint_level(static_cast<float>(level->shift_db));
  next.adopt_state(&previous);
  std::vector<std::vector<float>> after(
      2, std::vector<float>(heard.begin() + kRate * 12, heard.end()));
  std::vector<float*> planes(2);
  for (uint32_t at = 0; at < after[0].size(); at += 480) {
    if (how == Level::kFirstLook && at == kRate / 5) {
      mailbox.post_first(kGeneration, static_cast<float>(first->shift_db));
    }
    if (how != Level::kAsBefore && at == kRate * 9 / 10) {
      mailbox.post(kGeneration, static_cast<float>(level->shift_db));
    }
    planes[0] = after[0].data() + at;
    planes[1] = after[1].data() + at;
    next.process(planes.data(), 480);
    if (at == kRate * 3 / 20) result.at_once = next.auto_preamp_gain_db();
    if (at == kRate * 8 / 10) result.soon = next.auto_preamp_gain_db();
    if (at == kRate * 4) result.later = next.auto_preamp_gain_db();
  }
  return result;
}

void print(const char* name, const Switched& s) {
  std::printf("  %-10s %.2f -> %.2f -> %.2f -> %.2f dB\n", name, s.before, s.at_once,
              s.soon, s.later);
}

/**
 * Either kind of handover, `to` some decibels quieter at the guard than
 * `from`. The gain read is the limiter's, which comes up to a higher level
 * at its own release (150 ms): "at once" is a seventh of a second after the
 * handover, "soon" eight tenths, just before the level itself arrives.
 */
void a_switch_takes_its_level(const std::vector<double>& from,
                              const std::vector<double>& to, bool crosses) {
  double shift = 0.0;
  const Switched none = switch_rack(from, to, Level::kAsBefore);
  const Switched settled = switch_rack(from, to, Level::kSettled, &shift);
  const Switched first = switch_rack(from, to, Level::kFirstLook);
  const Switched hinted = switch_rack(from, to, Level::kHinted);
  std::printf("  judged %+.2f dB\n", shift);
  print("as before", none);
  print("settled", settled);
  print("first look", first);
  print("remembered", hinted);
  CHECK(shift > 3.0);
  // POSITIVE CONTROL: as every switch was, four seconds on the level has
  // only its slow climb behind it, and is still decibels under where it
  // belongs.
  CHECK(none.later - none.before < 1.0);
  CHECK(none.later < settled.later - 2.0);
  // The level alone: waiting where it was, then there in one move, to stay.
  CHECK(std::abs(settled.soon - settled.before) < 0.5);
  CHECK(std::abs(settled.later - (settled.before + shift)) < 0.3);
  // A first look that asks up is not taken (`OutputGuard::estimate`): the
  // level waits where it was for the one that settles it, as with no first
  // look at all.
  CHECK(std::abs(first.at_once - first.before) < 0.5);
  CHECK(std::abs(first.soon - first.before) < 0.5);
  CHECK(std::abs(first.later - settled.later) < 0.1);
  // Remembered: there before a graph that crosses over is heard at all; on
  // its way up from the handover itself where the state is carried across,
  // most of the way a seventh of a second in.
  if (crosses) {
    CHECK(std::abs(hinted.at_once - (hinted.before + shift)) < 0.3);
  } else {
    CHECK(hinted.at_once > hinted.before + 0.6 * shift);
  }
  CHECK(std::abs(hinted.soon - (hinted.before + shift)) < 0.3);
  CHECK(std::abs(hinted.later - settled.later) < 0.1);
}

void a_preset_from_none_takes_its_level() {
  std::printf("None to a preset (the delay moves, so it crosses over)\n");
  a_switch_takes_its_level(rack(false, 0.0), rack(true, -6.0), true);
}

void a_preset_at_the_same_delay_takes_its_level() {
  std::printf("preset to preset at the same delay (state carried across)\n");
  a_switch_takes_its_level(rack(true, -1.0), rack(true, -6.0), false);
}

/** Four low tones, nothing above 1.2 kHz: anything up there is a click. */
std::vector<float> low_tones(uint32_t from, uint32_t frames) {
  std::vector<float> out(frames);
  for (uint32_t at = 0; at < frames; ++at) {
    const double t = static_cast<double>(from + at) / kRate;
    out[at] = static_cast<float>(
        0.25 * std::sin(2 * kPi * 55.0 * t) + 0.12 * std::sin(2 * kPi * 180.3 * t) +
        0.06 * std::sin(2 * kPi * 441.7 * t) + 0.02 * std::sin(2 * kPi * 1103.0 * t));
  }
  return out;
}

/** The loudest millisecond above 5 kHz in `samples[from, to)`, in dBFS. */
double top_db(const std::vector<float>& samples, size_t from, size_t to) {
  // Two Butterworth sections, filtered from the start so they have settled.
  std::vector<double> filtered(samples.begin(), samples.end());
  for (const double q : {0.5412, 1.3066}) {
    const double w = 2.0 * kPi * 5000.0 / kRate;
    const double alpha = std::sin(w) / (2.0 * q);
    const double a0 = 1.0 + alpha;
    const double b0 = (1.0 + std::cos(w)) / 2.0 / a0;
    const double b1 = -(1.0 + std::cos(w)) / a0;
    const double a1 = -2.0 * std::cos(w) / a0;
    const double a2 = (1.0 - alpha) / a0;
    double x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (double& value : filtered) {
      const double y = b0 * value + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2;
      x2 = x1;
      x1 = value;
      y2 = y1;
      y1 = y;
      value = y;
    }
  }
  double loudest = 0.0;
  for (size_t at = from; at + 48 <= to && at + 48 <= filtered.size(); at += 24) {
    double sum = 0.0;
    for (size_t k = 0; k < 48; ++k) sum += filtered[at + k] * filtered[at + k];
    loudest = std::max(loudest, std::sqrt(sum / 48.0));
  }
  return 20.0 * std::log10(std::max(loudest, 1e-12));
}

/**
 * Every level a switch takes — remembered at the handover, a first look a
 * fifth of a second in, the level itself half a second in, 3 dB under the
 * first look — on a programme with nothing above 1.2 kHz.
 */
double switch_top_db(const std::vector<double>& from, const std::vector<double>& to) {
  Graph previous(chain_of(from), kRate, 2, 480);
  std::vector<std::vector<float>> out(2, low_tones(0, kRate));
  run_blocks(previous, out, 480);
  Graph next(chain_of(to), kRate, 2, 480);
  next.request_state_transfer();
  LevelMailbox mailbox;
  constexpr uint32_t kGeneration = 3;
  next.expect_level(&mailbox, kGeneration);
  next.hint_level(5.0f);
  next.adopt_state(&previous);
  std::vector<std::vector<float>> after(2, low_tones(kRate, kRate));
  std::vector<float*> planes(2);
  for (uint32_t at = 0; at < kRate; at += 480) {
    if (at == kRate / 5) mailbox.post_first(kGeneration, 6.0f);
    if (at == kRate / 2) mailbox.post(kGeneration, 3.0f);
    planes[0] = after[0].data() + at;
    planes[1] = after[1].data() + at;
    next.process(planes.data(), 480);
  }
  // The levels did move: up from the curve's -8.2 to 3 dB over it.
  CHECK(std::abs(next.auto_preamp_gain_db() + 5.2) < 0.2);
  out[0].insert(out[0].end(), after[0].begin(), after[0].end());
  return top_db(out[0], kRate / 2, out[0].size());
}

void no_level_a_switch_takes_is_a_click() {
  std::printf("no level a switch takes is a click\n");
  const double crossing = switch_top_db(rack(false, 0.0), rack(true, -6.0));
  const double carried = switch_top_db(rack(true, -1.0), rack(true, -6.0));
  // POSITIVE CONTROL: the same 6 dB taken in one sample, on the same tones.
  std::vector<float> stepped = low_tones(0, kRate * 2);
  for (uint32_t at = kRate; at < stepped.size(); ++at) stepped[at] *= 2.0f;
  const double step = top_db(stepped, kRate / 2, stepped.size());
  std::printf("  crossing over %.1f dBFS, state carried %.1f dBFS above 5 kHz; a step %.1f\n",
              crossing, carried, step);
  CHECK(step > -60.0);
  CHECK(crossing < -80.0);
  CHECK(carried < -80.0);
}

}  // namespace

int main() {
  std::printf("fluideq engine level at a preset's handover\n");
  a_better_guess_moves_a_held_level_and_keeps_the_hold();
  a_preset_from_none_takes_its_level();
  a_preset_at_the_same_delay_takes_its_level();
  no_level_a_switch_takes_is_a_click();
  return report();
}
