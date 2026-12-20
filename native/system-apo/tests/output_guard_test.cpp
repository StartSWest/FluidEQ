#include "../src/output_guard.h"
#include "../src/auto_level_memory.h"
#include "graph_test_support.h"
#include <algorithm>
#include <array>
#include <cmath>
#include <utility>

using namespace fluideq_engine_test;
using fluideq_engine::AutoLevelMemory;
using fluideq_engine::OutputGuard;

void run(OutputGuard& guard, std::vector<std::vector<float>>& audio,
         uint32_t block = 480, bool enabled = true) {
  for (uint32_t offset = 0; offset < audio[0].size(); offset += block) {
    float* planes[] = {audio[0].data() + offset, audio[1].data() + offset};
    guard.process(planes, std::min(block, static_cast<uint32_t>(audio[0].size()) - offset), enabled);
  }
}

void repeated_peaks_do_not_pump() {
  for (const uint32_t block : {127u, 480u, 512u}) {
    OutputGuard guard(kRate, 2);
    // Twenty-two seconds: the first hits take the level a step further than
    // they ask, and that is given back over the fifteen seconds after
    // (`kLouderMarginDb`). The bed is judged once it is at rest.
    std::vector<std::vector<float>> audio(2, tone(1000, 0.1, kRate * 22, 0));
    for (uint32_t offset = 0; offset < audio[0].size(); offset += kRate / 2) {
      for (uint32_t frame = offset; frame < offset + 480; ++frame) {
        audio[0][frame] *= 20;
      }
    }
    audio[1] = audio[0];
    const auto control = audio[0];
    run(guard, audio, block);
    double minimum = 0, maximum = -100;
    for (uint32_t offset = kRate * 18; offset < kRate * 22; offset += kRate / 2) {
      const double early = rms_db(audio[0], offset + 4800, offset + 7200);
      const double late = rms_db(audio[0], offset + 19200, offset + 21600);
      minimum = std::min({minimum, early, late});
      maximum = std::max({maximum, early, late});
    }
    std::printf("block %u: repeated-peak bed modulation %.4f dB\n", block, maximum - minimum);
    CHECK(maximum - minimum < 0.15);
    CHECK(maximum > -36);
    CHECK(*std::max_element(control.begin(), control.end()) > 1.9f);
    CHECK(*std::max_element(audio[0].begin(), audio[0].end()) < 0.94f);
    CHECK(audio[0] == audio[1]);
    const double held = guard.gain_db();
    std::vector<std::vector<float>> silence(2, std::vector<float>(kRate * 10));
    run(guard, silence, block);
    CHECK(std::abs(guard.gain_db() - held) < 0.15);
    // 0.15 dB/s once 5 s have left room: 8 s of quiet is 0.45 dB back.
    std::vector<std::vector<float>> quiet(2, tone(1000, 0.1, kRate * 8, 0));
    run(guard, quiet, block);
    CHECK(guard.gain_db() > held + 0.2);
    CHECK(guard.gain_db() < held + 0.7);
  }
}

// A minute of sound far under the music — a fade's tail, a pause's faint
// noise, another program idling — says nothing about how loud the music is,
// and the level waits through it as it waits through silence: the next song
// comes in where the last one left it. Counted as room, it lifted the level
// to 0 dB and the next song came in 4.7 dB loud (2026-11-08). The control is
// a minute of music 25 dB under, which is room and is climbed into.
void faint_sound_does_not_lift_the_level() {
  for (const auto& [under_db, climbs] : {std::pair{45.0, false}, std::pair{25.0, true}}) {
    // A flat curve starts at 0 dB, and the loud music brings it down on its
    // second window over the ceiling: a step further than it asks, given
    // back by the twentieth second.
    OutputGuard guard(kRate, 2);
    guard.set_curve_level(0);
    std::vector<std::vector<float>> loud(2, tone(1000, 2.0, kRate * 20, 0));
    run(guard, loud);
    const double settled = guard.gain_db();
    CHECK(std::abs(settled + 7.02) < 0.1);  // -1 dBTP under a +6 dB peak
    const float faint = static_cast<float>(2.0 * std::pow(10.0, -under_db / 20.0));
    std::vector<std::vector<float>> gap(2, tone(1000, faint, kRate * 60, kRate * 20));
    run(guard, gap);
    std::printf("a minute %.0f dB under the music: level %.2f -> %.2f dB\n", under_db,
                settled, guard.gain_db());
    if (climbs) {
      CHECK(guard.gain_db() > settled + 5);
    } else {
      CHECK(std::abs(guard.gain_db() - settled) < 0.05);
      // And the next song comes in no louder than the last one left it (the
      // limiter's own gain dips for 150 ms on a first peak, which is no
      // level), and is at that level a second later.
      std::vector<std::vector<float>> next(2, tone(1000, 2.0, kRate, 0));
      run(guard, next);
      const float allowed = static_cast<float>(2.0 * std::pow(10.0, settled / 20.0) * 1.02);
      const float loudest =
          *std::max_element(next[0].begin(), next[0].begin() + kRate / 10,
                            [](float a, float b) { return std::abs(a) < std::abs(b); });
      CHECK(std::abs(loudest) <= allowed);
      CHECK(std::abs(guard.gain_db() - settled) < 0.1);
    }
  }
}

// Auto normalize as Ivan described it: the curve's level first, the volume
// brought back up as the music leaves room.
void starts_at_the_curve_level_and_recovers() {
  OutputGuard guard(kRate, 2);
  guard.set_curve_level(-10);
  std::vector<std::vector<float>> audio(2, tone(1000, 0.05, kRate * 2, 0));
  run(guard, audio);
  CHECK(std::abs(guard.gain_db() + 10) < 0.05);
  // Nothing over -10 dB reaches the output, from the very first sample.
  for (uint32_t frame = 0; frame < kRate / 10; ++frame) {
    CHECK(std::abs(audio[0][frame]) < 0.05f * 0.33f);
  }
  std::vector<std::vector<float>> more(2, tone(1000, 0.05, kRate * 10, kRate * 2));
  run(guard, more);
  // Twelve seconds in: five waited, seven at 0.15 dB/s.
  CHECK(guard.gain_db() > -10 + 0.8);
  CHECK(guard.gain_db() < -10 + 1.4);
  std::vector<std::vector<float>> long_run(2, tone(1000, 0.05, kRate * 80, 0));
  run(guard, long_run);
  CHECK(guard.gain_db() > -0.1);
}

void a_louder_curve_comes_down_at_once() {
  OutputGuard guard(kRate, 2);
  guard.set_curve_level(-6);
  std::vector<std::vector<float>> audio(2, tone(1000, 0.05, kRate, 0));
  run(guard, audio);
  CHECK(std::abs(guard.gain_db() + 6) < 0.05);
  guard.set_curve_level(-9);
  std::vector<std::vector<float>> after(2, tone(1000, 0.05, kRate / 10, kRate));
  run(guard, after);
  CHECK(std::abs(guard.gain_db() + 9) < 0.05);
  // A quieter curve is left to the recovery rather than jumping up.
  guard.set_curve_level(-4);
  std::vector<std::vector<float>> quieter(2, tone(1000, 0.05, kRate / 10, kRate));
  run(guard, quieter);
  CHECK(std::abs(guard.gain_db() + 9) < 0.05);
}

void switching_it_back_on_starts_from_the_curve_again() {
  OutputGuard guard(kRate, 2);
  guard.set_curve_level(-8);
  std::vector<std::vector<float>> quiet(2, tone(1000, 0.05, kRate * 20, 0));
  run(guard, quiet);
  CHECK(guard.gain_db() > -8 + 1.0);
  // Off releases towards unity on its one-second release.
  std::vector<std::vector<float>> off(2, tone(1000, 0.05, kRate * 6, 0));
  run(guard, off, 480, false);
  CHECK(guard.gain_db() > -0.1);
  std::vector<std::vector<float>> on(2, tone(1000, 0.05, kRate / 2, 0));
  run(guard, on);
  CHECK(std::abs(guard.gain_db() + 8) < 0.05);
}

// Windows opening the output again is a new guard on the same output. It
// used to start over at the curve's level and climb back for half a minute
// (Ivan, 2026-11-07: "the preamp kind of resets and needs to rise again");
// now it goes on where the music settled. The control is the same new guard
// with nothing remembered.
void a_new_lock_goes_on_where_the_output_settled() {
  AutoLevelMemory memory;
  CHECK(memory.start_for(-10) == -10);
  OutputGuard first(kRate, 2);
  first.remember_level_in(&memory);
  first.set_curve_level(-10);
  std::vector<std::vector<float>> music(2, tone(1000, 0.05, kRate * 20, 0));
  run(first, music);
  const double settled = first.gain_db();
  std::printf("settled at %.3f dB, remembered %.3f dB\n", settled, memory.start_for(-10));
  CHECK(settled > -10 + 1.5);
  // The level the guard is giving the music, not the limiter's gain this
  // instant: that trails a climbing level by a few hundredths (0.03 dB at
  // 0.15 dB/s), and on a peak it dips for 150 ms, which is not a level.
  CHECK(std::abs(memory.start_for(-10) - settled) < 0.05);

  OutputGuard next(kRate, 2);
  next.remember_level_in(&memory);
  next.set_curve_level(-10);
  std::vector<std::vector<float>> resumed(2, tone(1000, 0.05, kRate / 2, 0));
  run(next, resumed);
  CHECK(std::abs(next.gain_db() - settled) < 0.05);
  // From its very first sample: nothing louder than the settled level.
  const double allowed = 0.05 * std::pow(10.0, settled / 20.0) * 1.01;
  for (uint32_t frame = 0; frame < kRate / 10; ++frame) {
    CHECK(std::abs(resumed[0][frame]) < allowed);
  }

  OutputGuard forgetful(kRate, 2);
  forgetful.set_curve_level(-10);
  std::vector<std::vector<float>> cold(2, tone(1000, 0.05, kRate / 2, 0));
  run(forgetful, cold);
  CHECK(std::abs(forgetful.gain_db() + 10) < 0.05);
}

// A curve that changed while the output was closed: a louder one starts
// lower by the difference, the rule an edit follows, and a quieter one is
// left to the recovery rather than starting above where the music was.
void a_changed_curve_moves_the_start_as_an_edit_would() {
  for (const auto& [curve, start] : {std::pair{-12.0, -6.0}, std::pair{-8.0, -4.0},
                                     std::pair{-10.0, -4.0}}) {
    // Each its own memory: the guard writes its level back as it plays.
    AutoLevelMemory memory;
    memory.remember(-4, -10);
    OutputGuard guard(kRate, 2);
    guard.remember_level_in(&memory);
    guard.set_curve_level(curve);
    std::vector<std::vector<float>> audio(2, tone(1000, 0.05, kRate / 2, 0));
    run(guard, audio);
    std::printf("curve %.0f dB: starts at %.2f dB (expected %.0f)\n", curve,
                guard.gain_db(), start);
    CHECK(std::abs(guard.gain_db() - start) < 0.05);
  }
  // A quieter curve never lifts the start, and nothing starts above unity.
  AutoLevelMemory memory;
  memory.remember(-1, -20);
  CHECK(memory.start_for(0) == -1);
  memory.remember(3, -10);
  CHECK(memory.start_for(-10) == 0);
}

// What the next lock goes on from is only ever music at the guard's own
// level: not a silent stream locked on the same output, not an edit's
// estimate waiting for its prediction, not a guard that is switched off.
// The control is the same guard with music, which does write.
void only_music_at_the_guards_own_level_is_remembered() {
  AutoLevelMemory memory;
  memory.remember(-5, -10);
  OutputGuard silent(kRate, 2);
  silent.remember_level_in(&memory);
  silent.set_curve_level(-12);
  std::vector<std::vector<float>> nothing(2, std::vector<float>(kRate * 2));
  run(silent, nothing);
  CHECK(std::abs(memory.start_for(-10) + 5) < 0.01);

  OutputGuard off(kRate, 2);
  off.remember_level_in(&memory);
  off.set_curve_level(-12);
  std::vector<std::vector<float>> unprocessed(2, tone(1000, 0.05, kRate * 2, 0));
  run(off, unprocessed, 480, false);
  CHECK(std::abs(memory.start_for(-10) + 5) < 0.01);

  OutputGuard editing(kRate, 2);
  editing.remember_level_in(&memory);
  editing.set_curve_level(-10);
  std::vector<std::vector<float>> before(2, tone(1000, 0.05, kRate / 2, 0));
  run(editing, before);
  CHECK(std::abs(memory.start_for(-10) + 5) < 0.01);
  // A band raised 6 dB: the guard waits where it was for the edit's level.
  editing.hold(-16, kRate / 20, true);
  std::vector<std::vector<float>> waiting(2, tone(1000, 0.05, kRate, kRate / 2));
  run(editing, waiting);
  CHECK(editing.holding());
  CHECK(std::abs(editing.gain_db() + 5) < 0.05);
  CHECK(std::abs(memory.start_for(-10) + 5) < 0.01);
  // The level arrives: from here the guard's level is its own again.
  editing.settle(-2, kRate / 20);
  std::vector<std::vector<float>> after(2, tone(1000, 0.05, kRate / 2, kRate * 3 / 2));
  run(editing, after);
  CHECK(std::abs(memory.start_for(-16) + 7) < 0.05);
}

// Switching FluidEQ or Auto normalize off and on again, with the output's
// memory, goes on at the level the music was being heard at. Without one it
// still starts at the curve (`switching_it_back_on_starts_from_the_curve_again`).
void switching_it_back_on_goes_on_where_it_settled() {
  AutoLevelMemory memory;
  OutputGuard guard(kRate, 2);
  guard.remember_level_in(&memory);
  guard.set_curve_level(-8);
  std::vector<std::vector<float>> quiet(2, tone(1000, 0.05, kRate * 20, 0));
  run(guard, quiet);
  const double settled = guard.gain_db();
  CHECK(settled > -8 + 1.0);
  std::vector<std::vector<float>> off(2, tone(1000, 0.05, kRate * 6, 0));
  run(guard, off, 480, false);
  CHECK(guard.gain_db() > -0.1);
  std::vector<std::vector<float>> on(2, tone(1000, 0.05, kRate / 2, 0));
  run(guard, on);
  CHECK(std::abs(guard.gain_db() - settled) < 0.05);
}

// An edit whose level is predicted on the music just heard while the edit
// already plays: held where it was until the prediction arrives, then taken
// from the basis, up or down, with none of the old way's climb.
void a_predicted_level_is_taken_when_it_arrives() {
  OutputGuard guard(kRate, 2);
  guard.set_curve_level(-6);
  std::vector<std::vector<float>> audio(2, tone(1000, 0.05, kRate, 0));
  run(guard, audio);
  CHECK(std::abs(guard.gain_db() + 6) < 0.05);
  // The new curve's worst case says 3 dB down, and the level does not go
  // by it: what the music needs is on its way.
  guard.hold(-9, kRate / 20, true);
  CHECK(guard.holding());
  std::vector<std::vector<float>> waiting(2, tone(1000, 0.05, kRate / 5, kRate));
  run(guard, waiting);
  CHECK(std::abs(guard.gain_db() + 6) < 0.05);
  // POSITIVE CONTROL: with no level on its way (Auto normalize just switched
  // on, no chain settled) the same curve takes those 3 dB at once.
  OutputGuard unheld(kRate, 2);
  unheld.set_curve_level(-6);
  std::vector<std::vector<float>> same(2, tone(1000, 0.05, kRate, 0));
  run(unheld, same);
  unheld.set_curve_level(-9);
  std::vector<std::vector<float>> dropped(2, tone(1000, 0.05, kRate / 5, kRate));
  run(unheld, dropped);
  CHECK(std::abs(unheld.gain_db() + 9) < 0.05);
  // The music says 2.5 dB up from where the level was before the edit.
  guard.settle(+2.5, kRate / 20);
  CHECK(!guard.holding());
  std::vector<std::vector<float>> after(2, tone(1000, 0.05, kRate, kRate));
  run(guard, after);
  CHECK(std::abs(guard.gain_db() + 3.5) < 0.1);
  // And it stays there: no after-edit climb towards the next two seconds.
  std::vector<std::vector<float>> steady(2, tone(1000, 0.05, kRate * 3, kRate * 2));
  run(guard, steady);
  CHECK(std::abs(guard.gain_db() + 3.5) < 0.1);
  // Before the first enabled block the curve's own level is still the start.
  OutputGuard fresh(kRate, 2);
  fresh.hold(-8, 0, true);
  CHECK(!fresh.holding());
  std::vector<std::vector<float>> first(2, tone(1000, 0.05, kRate / 2, 0));
  run(fresh, first);
  CHECK(std::abs(fresh.gain_db() + 8) < 0.05);
}

/** The loudest millisecond above 5 kHz in `samples[from, to)`, in dBFS. */
double top_db(const std::vector<float>& samples, size_t from, size_t to) {
  // Two Butterworth sections, filtered from the start so they have settled.
  const auto section = [](double q) {
    const double w = 2.0 * kPi * 5000.0 / kRate;
    const double alpha = std::sin(w) / (2.0 * q);
    const double a0 = 1.0 + alpha;
    return std::array<double, 5>{(1.0 + std::cos(w)) / 2.0 / a0, -(1.0 + std::cos(w)) / a0,
                                 (1.0 + std::cos(w)) / 2.0 / a0, -2.0 * std::cos(w) / a0,
                                 (1.0 - alpha) / a0};
  };
  std::vector<double> filtered(samples.begin(), samples.end());
  for (const double q : {0.5412, 1.3066}) {
    const std::array<double, 5> c = section(q);
    double x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (double& value : filtered) {
      const double y = c[0] * value + c[1] * x1 + c[2] * x2 - c[3] * y1 - c[4] * y2;
      x2 = x1;
      x1 = value;
      y2 = y1;
      y1 = y;
      value = y;
    }
  }
  double loudest = 1e-12;
  for (size_t at = from; at + 48 <= to; at += 24) {
    double sum = 0;
    for (size_t k = 0; k < 48; ++k) sum += filtered[at + k] * filtered[at + k];
    loudest = std::max(loudest, std::sqrt(sum / 48));
  }
  return 20.0 * std::log10(loudest);
}

// An edit's level glides into place rather than stepping at the limiter's
// look-ahead, which was heard as a click: the same 10 dB taken in one sample
// is the control the measurement has to catch.
void an_edits_level_glides_without_a_click() {
  OutputGuard guard(kRate, 2);
  guard.set_curve_level(-1);
  std::vector<std::vector<float>> audio(2, tone(55, 0.25, kRate * 2, 0));
  const std::vector<float> source = audio[0];
  std::vector<std::vector<float>> first(2, std::vector<float>(audio[0].begin(),
                                                              audio[0].begin() + kRate));
  run(guard, first);
  // A level that comes with its edit: what is remembered of the chain.
  guard.hold(-11, kRate / 20, true);
  guard.estimate(-10, OutputGuard::Arrival::kWithTheEdit);
  std::vector<std::vector<float>> second(2, std::vector<float>(audio[0].begin() + kRate,
                                                               audio[0].end()));
  run(guard, second);
  CHECK(std::abs(guard.gain_db() + 11) < 0.05);
  std::vector<float> out = first[0];
  out.insert(out.end(), second[0].begin(), second[0].end());
  const double steady = top_db(out, kRate / 2, kRate - kRate / 20);
  const double edit = top_db(out, kRate, kRate + kRate / 10);
  // The control: the guard's output before the edit, stepped down 10 dB in
  // one sample where the glide begins.
  std::vector<float> stepped(kRate * 2);
  const uint32_t delay = guard.latency();
  const double before = std::pow(10.0, -1.0 / 20.0), after = std::pow(10.0, -11.0 / 20.0);
  for (uint32_t at = delay; at < stepped.size(); ++at) {
    stepped[at] = static_cast<float>(source[at - delay] * (at < kRate + delay ? before : after));
  }
  const double step = top_db(stepped, kRate, kRate + kRate / 10);
  std::printf("glide: steady %.1f dBFS above 5 kHz, the edit %.1f, a step %.1f\n", steady,
              edit, step);
  // A pure tone leaves nothing up there but rounding (-164 dBFS), and the
  // glide only rounding's worth more: under what a 16-bit output can carry.
  CHECK(edit < -100.0);
  CHECK(step > -60.0);
}

void safe_audio_is_only_delayed() {
  OutputGuard guard(kRate, 2);
  std::vector<std::vector<float>> audio(2, tone(1000, 0.2, kRate, 0));
  const auto original = audio[0];
  run(guard, audio);
  CHECK(guard.gain_db() == 0);
  CHECK(guard.latency() == 96);
  for (uint32_t frame = guard.latency(); frame < kRate; ++frame) {
    CHECK(audio[0][frame] == original[frame - guard.latency()]);
  }
}

void isolated_peak_does_not_set_the_programme_level() {
  OutputGuard guard(kRate, 2);
  std::vector<std::vector<float>> audio(2, tone(1000, 0.1, kRate * 3, 0));
  audio[0][kRate / 2] = 4;
  audio[1][kRate / 2] = -2;
  run(guard, audio);
  CHECK(guard.gain_db() > -0.01);
  CHECK(rms_db(audio[0], kRate * 2, kRate * 3) > -23.1);
  CHECK(*std::max_element(audio[0].begin(), audio[0].end()) < 0.94f);
}

void true_peaks_and_stereo_are_protected() {
  for (const uint32_t rate : {44100u, 48000u, 96000u}) {
    OutputGuard guard(rate, 2);
    std::vector<std::vector<float>> audio(2, std::vector<float>(rate * 2));
    for (uint32_t frame = 0; frame < audio[0].size(); ++frame) {
      audio[0][frame] = static_cast<float>(2 * std::sin(2 * kPi * frame * 0.23));
      audio[1][frame] = -audio[0][frame] * 0.5f;
    }
    run(guard, audio, 127);
    FeqTruePeak detector{};
    feq_true_peak_init(&detector, 4);
    const double peak = feq_true_peak_block(&detector, audio[0].data(), static_cast<uint32_t>(audio[0].size()));
    CHECK(peak < 0.99);
    CHECK(peak > 0.7);
    for (uint32_t frame = 0; frame < audio[0].size(); ++frame) {
      CHECK(audio[1][frame] == -audio[0][frame] * 0.5f);
    }
    std::vector<std::vector<float>> bypass(2, std::vector<float>(rate * 12, 0.1f));
    run(guard, bypass, 480, false);
    CHECK(guard.gain_db() > -0.001);
  }
}

int main() {
  repeated_peaks_do_not_pump();
  safe_audio_is_only_delayed();
  isolated_peak_does_not_set_the_programme_level();
  true_peaks_and_stereo_are_protected();
  starts_at_the_curve_level_and_recovers();
  faint_sound_does_not_lift_the_level();
  a_louder_curve_comes_down_at_once();
  a_predicted_level_is_taken_when_it_arrives();
  an_edits_level_glides_without_a_click();
  switching_it_back_on_starts_from_the_curve_again();
  a_new_lock_goes_on_where_the_output_settled();
  a_changed_curve_moves_the_start_as_an_edit_would();
  only_music_at_the_guards_own_level_is_remembered();
  switching_it_back_on_goes_on_where_it_settled();
  return report();
}
