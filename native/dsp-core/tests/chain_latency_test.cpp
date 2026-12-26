/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The delay the rack says it adds, against the delay it has; a stage that is
 * off adding none; and game mode.
 *
 * `feq_chain_latency_frames` is what the engine hands Windows for video sync
 * and what the DSP page shows a listener as their lag. A stage that delays
 * the audio without being counted makes both of those lie, silently, by
 * however long its buffer is; so every configuration here is measured with an
 * impulse rather than trusted.
 *
 * A stage switched off is out of the rack and holds nothing back (Ivan,
 * 2026-12-16): five of them used to keep their look-ahead while off, 20 ms
 * on a rack with every filter off. Game mode takes away what is left to
 * take, the room's convolution partition, and the room has to come out the
 * same room, just on time.
 */

#include "fluideq/chain.h"
#include "fluideq/bass_punch.h"
#include "fluideq/convolver.h"
#include "fluideq/knob_eq.h"

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <memory>
#include <vector>

#include "dsp_test_support.h"

namespace {

using feq_test::check;
using feq_test::finish;
using feq_test::kFrames;
using feq_test::kRate;
using feq_test::Pink;

constexpr size_t kBlocks = 60;

struct ChainDeleter {
  void operator()(FeqChain* chain) const { feq_chain_destroy(chain); }
};
using Chain = std::unique_ptr<FeqChain, ChainDeleter>;

/** Every stage off: what is left is what the rack does to audio regardless. */
FeqChainSettings bare() {
  FeqChainSettings settings{};
  feq_chain_settings_defaults(&settings);
  settings.enabled = 1;
  settings.exciter.enabled = 0;
  settings.eq.enabled = 0;
  settings.maximizer.enabled = 0;
  settings.master.enabled = 0;
  settings.bass_forge.enabled = 0;
  settings.bass_punch.enabled = 0;
  settings.dimension.enabled = 0;
  settings.denoise.enabled = 0;
  settings.room.enabled = 0;
  settings.normalizer.mode = 0;
  return settings;
}

/**
 * A head whose every direction is a short decaying burst rather than a bare
 * impulse, so a kernel reaches well past its first partition once the walls
 * add their reflections — the part of game mode's split that a head of unit
 * impulses would never exercise.
 */
std::vector<float> burst_head(uint32_t directions, uint32_t taps) {
  std::vector<float> ring(static_cast<size_t>(directions) * taps, 0.0f);
  for (uint32_t direction = 0; direction < directions; ++direction) {
    for (uint32_t tap = 0; tap < taps; ++tap) {
      const double decay = std::exp(-static_cast<double>(tap) / 24.0);
      const double sign = ((tap * 7u + direction * 3u) % 5u) < 3u ? 1.0 : -0.6;
      ring[static_cast<size_t>(direction) * taps + tap] =
          static_cast<float>(decay * sign);
    }
  }
  return ring;
}

/**
 * Built as the engine builds its rack: configured, given the live leveler
 * when asked (the engine always asks; the Library's host never does), primed
 * with one silent block so published kernels are adopted, then reset to a
 * stream's start.
 */
Chain make_chain(const FeqChainSettings& settings, bool with_head,
                 bool with_leveler = false) {
  Chain chain(feq_chain_create(kRate, 2, kFrames));
  if (!chain) {
    return chain;
  }
  if (with_head) {
    constexpr uint32_t directions = 24;
    constexpr uint32_t taps = 64;
    const std::vector<float> ring = burst_head(directions, taps);
    const int speakers[FEQ_CHAIN_MAX_CHANNELS] = {0, 1, -1, -1, -1, -1, -1, -1};
    feq_chain_set_room_layout(chain.get(), speakers);
    feq_chain_set_room_head(chain.get(), ring.data(), ring.data(), directions,
                            taps, 0);
  }
  feq_chain_configure(chain.get(), &settings);
  if (with_leveler) {
    feq_chain_enable_live_normalizer(chain.get());
  }
  std::vector<float> silence(static_cast<size_t>(kFrames) * 2, 0.0f);
  float* planes[2] = {silence.data(), silence.data() + kFrames};
  feq_chain_process(chain.get(), planes, kFrames);
  feq_chain_reset(chain.get(), FEQ_CHAIN_RESET_STREAM_START);
  return chain;
}

/** In blocks of `block` frames, the last one short if it has to be. */
void run(FeqChain* chain, std::vector<std::vector<float>>& buffers,
         uint32_t block = kFrames) {
  float* pointers[2] = {};
  const size_t total = buffers[0].size();
  for (size_t at = 0; at < total; at += block) {
    const auto span = static_cast<uint32_t>(std::min<size_t>(block, total - at));
    for (size_t channel = 0; channel < 2; ++channel) {
      pointers[channel] = buffers[channel].data() + at;
    }
    feq_chain_process(chain, pointers, span);
  }
}

/** The frame an impulse put in at `at` first comes out above half its size. */
long arrival(FeqChain* chain, size_t at) {
  std::vector<std::vector<float>> audio(
      2, std::vector<float>(kBlocks * kFrames, 0.0f));
  audio[0][at] = 0.5f;
  audio[1][at] = 0.5f;
  run(chain, audio);
  for (size_t frame = 0; frame < audio[0].size(); ++frame) {
    if (std::fabs(audio[0][frame]) > 0.25f) {
      return static_cast<long>(frame) - static_cast<long>(at);
    }
  }
  return -1;
}

struct Case {
  const char* name;
  FeqChainSettings settings;
  bool with_head;
  bool with_leveler = false;
};

/**
 * THE LATENCY THE RACK REPORTS IS THE DELAY THE AUDIO HAS.
 *
 * Measured, one configuration at a time: an impulse in, the frame it comes
 * out, against `feq_chain_latency_frames`. A room is measured with a head of
 * unit impulses for this, so its peak is its arrival.
 */
void reported_latency_is_the_measured_delay() {
  std::printf("the latency the rack reports is the delay the audio has\n");
  std::vector<Case> cases;
  cases.push_back({"bare", bare(), false});
  {
    FeqChainSettings one = bare();
    one.maximizer.enabled = 1;
    cases.push_back({"maximizer", one, false});
  }
  {
    FeqChainSettings one = bare();
    one.maximizer.look_ahead_ms = 1.0;
    cases.push_back({"maximizer 1 ms", one, false});
  }
  {
    FeqChainSettings one = bare();
    one.maximizer.look_ahead_ms = 0.0;
    one.low_latency = 1;
    cases.push_back({"nothing at all", one, false});
  }
  {
    FeqChainSettings one = bare();
    one.bass_punch.enabled = 1;
    one.bass_punch.mix = 0.0;
    cases.push_back({"bass punch", one, false});
  }
  {
    FeqChainSettings one = bare();
    one.low_latency = 1;
    cases.push_back({"game mode", one, false});
  }
  {
    FeqChainSettings one = bare();
    one.low_latency = 1;
    one.maximizer.enabled = 1;
    cases.push_back({"game + maximizer", one, false});
  }
  {
    FeqChainSettings one = bare();
    one.deesser.enabled = 1;
    cases.push_back({"de-esser", one, false});
  }
  // The engine's chain, with the live leveler: its peak guard delays the
  // sound while the Normalizer is on, in game mode too, and not while off.
  cases.push_back({"leveler, off", bare(), false, true});
  {
    FeqChainSettings one = bare();
    one.normalizer.mode = 1;
    cases.push_back({"leveler, peak", one, false, true});
  }
  {
    FeqChainSettings one = bare();
    one.low_latency = 1;
    cases.push_back({"game leveler, off", one, false, true});
  }
  {
    FeqChainSettings one = bare();
    one.low_latency = 1;
    one.normalizer.mode = 1;
    cases.push_back({"game leveler, peak", one, false, true});
  }
  // The EQ's own round trips, its oversampling and its Colour stage, which
  // went uncounted until 2026-10-14: 31 and 46 frames, and 46 more.
  {
    FeqChainSettings one = bare();
    one.eq.enabled = 1;
    one.eq.oversample = 2;
    cases.push_back({"eq 2x", one, false});
    one.eq.oversample = 4;
    cases.push_back({"eq 4x", one, false});
    one.eq.oversample = 1;
    one.eq.fuzz_amount = 0.3;
    cases.push_back({"eq colour", one, false});
    one.eq.oversample = 4;
    cases.push_back({"eq 4x + colour", one, false});
    one.eq.phase = FEQ_PHASE_LINEAR;
    cases.push_back({"eq linear + colour", one, false});
  }
  for (const Case& one : cases) {
    Chain chain = make_chain(one.settings, one.with_head, one.with_leveler);
    check(chain != nullptr, "chain built");
    if (!chain) {
      continue;
    }
    const uint32_t reported = feq_chain_latency_frames(chain.get());
    const long measured = arrival(chain.get(), kFrames * 4 + 11);
    std::printf("  %-18s reported %5u, measured %5ld\n", one.name, reported,
                measured);
    check(measured == static_cast<long>(reported),
          "the reported latency is the measured delay");
  }
}

/**
 * A STAGE SWITCHED OFF HOLDS NOTHING BACK, AND ONE SWITCHED ON COSTS WHAT IT
 * COSTS.
 *
 * Five stages held the audio back while they had nothing to do, so that
 * switching them on never moved it: Bass Punch's FIR alignment, the
 * De-esser's and the Maximizer's look-aheads, the Master's auto headroom and,
 * in the engine, the Normalizer's peak guard. Only game mode took them away.
 * Now each, while off, costs nothing anywhere, and each, while on, still
 * costs what it did, in game mode too, because then the delay is the effect.
 */
void a_stage_switched_off_holds_nothing_back() {
  std::printf("a stage switched off holds nothing back\n");
  const FeqChainSettings off = bare();
  Chain idle = make_chain(off, false, true);
  check(idle != nullptr, "chain built");
  if (!idle) {
    return;
  }
  FeqChainLatencyParts none{};
  feq_chain_latency_parts(idle.get(), &none);
  std::printf("  every stage off: punch %u, de-esser %u, maximizer %u, "
              "headroom %u, leveler %u\n",
              none.bass_punch, none.deesser, none.maximizer, none.headroom,
              none.leveler);
  check(none.bass_punch == 0u, "Bass Punch off holds nothing");
  check(none.deesser == 0u, "the De-esser off holds nothing");
  check(none.maximizer == 0u, "the Maximizer off holds nothing");
  check(none.headroom == 0u, "the auto headroom with nothing to hold holds nothing");
  check(none.leveler == 0u, "the Normalizer off holds nothing");
  check(feq_chain_latency_frames(idle.get()) == 0u,
        "a rack with every stage off reports no delay");
  check(arrival(idle.get(), kFrames * 4 + 11) == 0,
        "and has none: an impulse comes out on the frame it went in");

  // POSITIVE CONTROL: each stage switched on alone brings its own delay and
  // no other's, the same in game mode, and the rack is no longer the rack
  // that was off as far as a handover is concerned.
  struct One {
    const char* name;
    void (*on)(FeqChainSettings&);
    uint32_t FeqChainLatencyParts::* part;
  };
  const One stages[] = {
      {"Bass Punch", [](FeqChainSettings& s) { s.bass_punch.enabled = 1; },
       &FeqChainLatencyParts::bass_punch},
      {"De-esser", [](FeqChainSettings& s) { s.deesser.enabled = 1; },
       &FeqChainLatencyParts::deesser},
      {"Maximizer", [](FeqChainSettings& s) { s.maximizer.enabled = 1; },
       &FeqChainLatencyParts::maximizer},
      {"auto headroom",
       [](FeqChainSettings& s) {
         s.master.enabled = 1;
         s.master.loudness_maximize = 1;
       },
       &FeqChainLatencyParts::headroom},
      {"Normalizer", [](FeqChainSettings& s) { s.normalizer.mode = 1; },
       &FeqChainLatencyParts::leveler},
  };
  uint32_t headroom_alone = 0;
  uint32_t deesser_alone = 0;
  FeqChainLatencyParts headroom_parts{};
  FeqChainLatencyParts deesser_parts{};
  for (const One& stage : stages) {
    FeqChainSettings normal = off;
    stage.on(normal);
    FeqChainSettings game = normal;
    game.low_latency = 1;
    Chain running = make_chain(normal, false, true);
    Chain running_game = make_chain(game, false, true);
    check(running != nullptr && running_game != nullptr, "chains built");
    if (!running || !running_game) {
      continue;
    }
    FeqChainLatencyParts parts{};
    FeqChainLatencyParts game_parts{};
    feq_chain_latency_parts(running.get(), &parts);
    feq_chain_latency_parts(running_game.get(), &game_parts);
    const uint32_t own = parts.*(stage.part);
    std::printf("  %-14s on: %u frames, %u of them its own; game mode %u\n",
                stage.name, feq_chain_latency_frames(running.get()), own,
                feq_chain_latency_frames(running_game.get()));
    check(own > 0u, "switched on, the stage brings its delay");
    check(feq_chain_latency_frames(running.get()) == own,
          "and no other stage's");
    check(feq_chain_latency_parts_equal(&parts, &game_parts) == 1,
          "a stage that runs keeps its delay in game mode");
    check(feq_chain_latency_parts_equal(&parts, &none) == 0,
          "and its rack does not delay as the rack that is off does");
    if (stage.part == &FeqChainLatencyParts::headroom) {
      headroom_alone = own;
      headroom_parts = parts;
    }
    if (stage.part == &FeqChainLatencyParts::deesser) {
      deesser_alone = own;
      deesser_parts = parts;
    }
  }
  check(feq_bass_punch_latency_frames(kRate) > 0u, "Bass Punch has a delay (control)");
  // Two racks can hold the sound back by the same total at different
  // stages, and a host must still not hand one's state to the other.
  std::printf("  de-esser alone %u, auto headroom alone %u\n", deesser_alone,
              headroom_alone);
  check(feq_chain_latency_parts_equal(&deesser_parts, &headroom_parts) == 0,
        "racks delayed at different stages are told apart, whatever the totals");
  check(feq_chain_latency_parts_equal(&deesser_parts, &deesser_parts) == 1,
        "and a rack is its own equal (control)");
}

/**
 * EVERY FILTER OF THE RACK, ON ALONE, AT THREE RATES: LISTED, AND DELAYED BY
 * WHAT IT REPORTS.
 *
 * The delay menu lists every filter that is on with what it adds (Ivan,
 * 2026-12-17: "add all the filters that we currently have to that count and
 * make sure they are accurate"; "knob eq still not counted in the lag"). So
 * each one is switched on by itself here, at 44.1, 48 and 96 kHz, and two
 * things are read: that the rack names it as on (`feq_chain_active_stages`),
 * and that the sound comes out as late as the rack says and no later.
 *
 * Measured with noise, not an impulse: the lag at which the output best
 * matches the input. An impulse is a click to the restoration and a peak to
 * every limiter, and a filter spreads it; the best match of half a second of
 * noise is the delay whatever the stage does to the sound on the way.
 */
struct Stage {
  const char* name;
  uint32_t bit;
  void (*on)(FeqChainSettings&);
  bool with_leveler = false;
  bool with_head = false;
};

/** White noise, the same every time. */
std::vector<float> steady_noise(size_t frames) {
  std::vector<float> out(frames);
  uint32_t seed = 22222u;
  for (float& sample : out) {
    seed = seed * 1664525u + 1013904223u;
    sample = (static_cast<float>(seed >> 8) / 8388608.0f - 1.0f) * 0.05f;
  }
  return out;
}

/** The frames by which `chain`'s output best matches its input. */
long measured_lag(FeqChain* chain, uint32_t rate, uint32_t block) {
  const size_t total = static_cast<size_t>(block) * 100;  // a second
  const std::vector<float> input = steady_noise(total);
  std::vector<std::vector<float>> audio(2, input);
  float* pointers[2] = {};
  for (size_t at = 0; at < total; at += block) {
    pointers[0] = audio[0].data() + at;
    pointers[1] = audio[1].data() + at;
    feq_chain_process(chain, pointers, block);
  }
  // Half a second in, once every stage has settled, over a tenth of a second.
  const size_t from = total / 2;
  const size_t span = rate / 10;
  const size_t furthest = rate / 5;  // 200 ms: more than any rack here has
  long best = -1;
  double best_match = 0.0;
  for (size_t lag = 0; lag < furthest && from + span + lag <= total; ++lag) {
    double match = 0.0;
    for (size_t at = from; at < from + span; ++at) {
      match += static_cast<double>(input[at]) * static_cast<double>(audio[0][at + lag]);
    }
    if (match > best_match) {
      best_match = match;
      best = static_cast<long>(lag);
    }
  }
  return best;
}

void every_filter_is_listed_and_delays_by_what_it_reports() {
  std::printf("every filter on alone: listed, and as late as it says\n");
  const Stage stages[] = {
      {"Normalizer", 0, [](FeqChainSettings& s) { s.normalizer.mode = 1; }, true},
      {"Denoise, hiss", 1,
       [](FeqChainSettings& s) {
         s.denoise.enabled = 1;
         s.denoise.hiss.enabled = 1;
         s.denoise.hum.enabled = 0;
         s.denoise.click.enabled = 0;
         s.denoise.voice.enabled = 0;
       }},
      {"Denoise, clicks", 1,
       [](FeqChainSettings& s) {
         s.denoise.enabled = 1;
         s.denoise.hiss.enabled = 0;
         s.denoise.hum.enabled = 0;
         s.denoise.click.enabled = 1;
         s.denoise.voice.enabled = 0;
       }},
      {"De-esser", 11, [](FeqChainSettings& s) { s.deesser.enabled = 1; }},
      {"Exciter", 2, [](FeqChainSettings& s) { s.exciter.enabled = 1; }},
      {"Bass Forge", 3, [](FeqChainSettings& s) { s.bass_forge.enabled = 1; }},
      {"Equaliser", 4, [](FeqChainSettings& s) { s.eq.enabled = 1; }},
      {"Equaliser, game mode", 4,
       [](FeqChainSettings& s) {
         s.eq.enabled = 1;
         s.eq.phase = FEQ_PHASE_LINEAR;
         s.low_latency = 1;
       }},
      {"Knob EQ, valve", 13,
       [](FeqChainSettings& s) {
         s.knob_eq.enabled = 1;
         s.knob_eq.texture = 0.5;
         s.knob_eq.voice = FEQ_KNOB_EQ_VALVE;
       }},
      {"Knob EQ, tape", 13,
       [](FeqChainSettings& s) {
         s.knob_eq.enabled = 1;
         s.knob_eq.texture = 0.5;
         s.knob_eq.voice = FEQ_KNOB_EQ_TAPE;
       }},
      {"Knob EQ, iron", 13,
       [](FeqChainSettings& s) {
         s.knob_eq.enabled = 1;
         s.knob_eq.texture = 0.5;
         s.knob_eq.voice = FEQ_KNOB_EQ_IRON;
       }},
      {"Knob EQ, transistor", 13,
       [](FeqChainSettings& s) {
         s.knob_eq.enabled = 1;
         s.knob_eq.texture = 0.5;
         s.knob_eq.voice = FEQ_KNOB_EQ_TRANSISTOR;
       }},
      {"Knob EQ, silk", 13,
       [](FeqChainSettings& s) {
         s.knob_eq.enabled = 1;
         s.knob_eq.texture = 0.5;
         s.knob_eq.voice = FEQ_KNOB_EQ_SILK;
       }},
      {"Bass Punch", 5, [](FeqChainSettings& s) { s.bass_punch.enabled = 1; }},
      {"Room", 6,
       [](FeqChainSettings& s) {
         s.room.enabled = 1;
         s.room.walls = 0.7;
       },
       false, true},
      {"Dimension", 7, [](FeqChainSettings& s) { s.dimension.enabled = 1; }},
      {"Dynamics", 14, [](FeqChainSettings& s) { s.compander.enabled = 1; }},
      {"Dialogue", 15, [](FeqChainSettings& s) { s.dialogue.enabled = 1; }},
      {"Maximizer", 8, [](FeqChainSettings& s) { s.maximizer.enabled = 1; }},
      {"Master, auto headroom", 9,
       [](FeqChainSettings& s) {
         s.master.enabled = 1;
         s.master.loudness_maximize = 1;
       }},
  };
  for (const uint32_t rate : {44100u, 48000u, 96000u}) {
    const uint32_t block = rate / 100;
    const auto build = [&](const FeqChainSettings& settings, const Stage* stage) {
      Chain chain(feq_chain_create(static_cast<double>(rate), 2, block));
      if (!chain) {
        return chain;
      }
      if (stage != nullptr && stage->with_head) {
        constexpr uint32_t directions = 24;
        constexpr uint32_t taps = 64;
        const std::vector<float> ring = burst_head(directions, taps);
        const int speakers[FEQ_CHAIN_MAX_CHANNELS] = {0, 1, -1, -1, -1, -1, -1, -1};
        feq_chain_set_room_layout(chain.get(), speakers);
        feq_chain_set_room_head(chain.get(), ring.data(), ring.data(), directions,
                                taps, 0);
      }
      feq_chain_configure(chain.get(), &settings);
      if (stage != nullptr && stage->with_leveler) {
        feq_chain_enable_live_normalizer(chain.get());
      }
      std::vector<float> silence(static_cast<size_t>(block) * 2, 0.0f);
      float* planes[2] = {silence.data(), silence.data() + block};
      feq_chain_process(chain.get(), planes, block);
      feq_chain_reset(chain.get(), FEQ_CHAIN_RESET_STREAM_START);
      return chain;
    };
    std::printf("  at %u Hz\n", rate);
    Chain off = build(bare(), nullptr);
    check(off != nullptr, "chain built");
    if (!off) {
      continue;
    }
    const uint32_t off_reported = feq_chain_latency_frames(off.get());
    check(feq_chain_active_stages(off.get()) == 0u, "with every filter off none is listed");
    check(off_reported == 0u && measured_lag(off.get(), rate, block) == 0,
          "and nothing is held back");
    long maximizer_measured = -1;
    for (const Stage& stage : stages) {
      FeqChainSettings settings = bare();
      stage.on(settings);
      Chain chain = build(settings, &stage);
      check(chain != nullptr, "chain built");
      if (!chain) {
        continue;
      }
      const uint32_t reported = feq_chain_latency_frames(chain.get());
      const uint32_t listed = feq_chain_active_stages(chain.get());
      const long measured = measured_lag(chain.get(), rate, block);
      std::printf("    %-22s reported %5u (%5.2f ms), measured %5ld%s\n", stage.name,
                  reported, 1000.0 * reported / rate, measured,
                  (listed & (1u << stage.bit)) != 0u ? "" : "  NOT LISTED");
      check((listed & (1u << stage.bit)) != 0u, "a filter that is on is listed");
      check(measured == static_cast<long>(reported),
            "and the sound is as late as the rack reports");
      if (stage.bit == 8) {
        maximizer_measured = measured;
      }
    }
    // POSITIVE CONTROL: a report that is wrong does not pass. The Maximizer's
    // measured delay against the report of the rack with nothing on.
    check(maximizer_measured > 0 &&
              maximizer_measured != static_cast<long>(off_reported),
          "control: a wrong report is told from the measured delay");
  }
}

/**
 * A HANDOVER KEEPS THE NEW CHAIN'S DELAY.
 *
 * A host builds a chain for every change of the rack and, where it cannot
 * cross over to it, hands the playing one's state to it on the audio thread
 * (`feq_chain_transfer_state`), which swaps whole limiters, and the leveler,
 * across. The auto headroom's limiter and the leveler came over with the
 * previous chain's look-ahead: a chain whose stages were off went on holding
 * the sound back by 4 ms it reported as gone, and one whose stages were on
 * ran 4 ms short of what it reported. The report is taken where the engine
 * takes it, when the chain is built.
 */
void a_handover_keeps_the_new_chains_delay() {
  std::printf("a handover keeps the new chain's delay\n");
  // Off, and with every stage that brings a look-ahead on: the Maximizer
  // with nothing to limit, so the impulse comes through at its own height.
  const FeqChainSettings off = bare();
  FeqChainSettings on = bare();
  on.deesser.enabled = 1;
  on.bass_punch.enabled = 1;
  on.bass_punch.mix = 0.0;
  on.maximizer.enabled = 1;
  on.maximizer.drive_db = 0.0;
  on.maximizer.ceiling_db = 0.0;
  on.normalizer.mode = 1;
  FeqChainSettings game = on;
  game.low_latency = 1;
  struct Switch {
    const char* name;
    const FeqChainSettings* from;
    const FeqChainSettings* to;
  };
  const Switch switches[] = {{"stages switched off", &on, &off},
                             {"stages switched on", &off, &on},
                             {"into game mode", &on, &game},
                             {"out of game mode", &game, &on}};
  for (const Switch& one : switches) {
    Chain previous = make_chain(*one.from, false, true);
    Chain prepared = make_chain(*one.to, false, true);
    check(previous != nullptr && prepared != nullptr, "chains built");
    if (!previous || !prepared) {
      continue;
    }
    // The playing chain has been playing, so its lines are full — of silence,
    // so that nothing in them can be mistaken for the impulse.
    std::vector<std::vector<float>> quiet(
        2, std::vector<float>(static_cast<size_t>(kFrames) * 4, 0.0f));
    run(previous.get(), quiet);
    const uint32_t reported = feq_chain_latency_frames(prepared.get());
    check(feq_chain_transfer_state(prepared.get(), previous.get()) == 1,
          "the state is handed over");
    const long measured = arrival(prepared.get(), kFrames * 4 + 11);
    std::printf("  %-20s reported %5u, measured %5ld\n", one.name, reported,
                measured);
    check(measured == static_cast<long>(reported),
          "the new chain delays the sound by what it reported");
    check(feq_chain_latency_frames(prepared.get()) == reported,
          "and reports the same after the handover");
  }
}

/**
 * GAME MODE'S ROOM IS THE SAME ROOM, ON TIME.
 *
 * The kernel's first partition runs as a direct FIR and the convolver takes
 * the rest one partition in, so the pair is the whole convolution with no
 * delay of its own. Proved against the room as it always ran: the same
 * programme, and game mode's output one partition EARLIER must match it
 * sample for sample, to float rounding.
 *
 * It is also what holds the room's bass in step. Under bass management the
 * part below the crossover is not convolved, and it used to go straight to
 * the ears while everything above it waited a partition — 10.7 ms early, a
 * Linkwitz-Riley pair out of step. Game mode's room has no partition for
 * the bass to be ahead of, so it is the reference: with the bass early this
 * comparison read 2.4e-2, and with it held back by the partition, 3e-8. It
 * was this test that found it.
 */
void game_mode_room_is_the_room_on_time() {
  std::printf("game mode's room is the same room, one partition earlier\n");
  FeqChainSettings normal = bare();
  normal.room.enabled = 1;
  normal.room.walls = 0.7;
  // The stages game mode would change, held the same in both chains and
  // kept LINEAR: Punch running with nothing mixed in, the Maximizer running
  // with no drive and a programme it never has to limit. A stage that adapts
  // per block (the Master's loudness) cannot be in this comparison at all:
  // the room shifts the programme against the block grid, and a gain decided
  // once a block is then decided on different audio in each chain.
  normal.bass_punch.enabled = 1;
  normal.bass_punch.mix = 0.0;
  normal.maximizer.enabled = 1;
  normal.maximizer.drive_db = 0.0;
  normal.maximizer.ceiling_db = 0.0;
  FeqChainSettings game = normal;
  game.low_latency = 1;
  Chain late = make_chain(normal, true);
  Chain on_time = make_chain(game, true);
  check(late != nullptr && on_time != nullptr, "chains built");
  if (!late || !on_time) {
    return;
  }
  check(feq_chain_room_active(late.get()) == 1 &&
            feq_chain_room_active(on_time.get()) == 1,
        "the room runs in both");
  // The room's own part: a partition, and nothing in game mode. The rest of
  // the difference is what game mode takes from the stages that are off —
  // measured by the first test — so the comparison below shifts by all of it.
  FeqChainLatencyParts late_parts{};
  FeqChainLatencyParts on_time_parts{};
  feq_chain_latency_parts(late.get(), &late_parts);
  feq_chain_latency_parts(on_time.get(), &on_time_parts);
  check(late_parts.room == feq_convolver_latency(), "the room adds a partition");
  check(on_time_parts.room == 0u, "game mode's room adds nothing");
  const uint32_t partition = feq_chain_latency_frames(late.get()) -
                             feq_chain_latency_frames(on_time.get());
  // The Master and the De-esser are off here and hold nothing back in
  // either chain: the room's partition, and nothing else.
  check(late_parts.headroom == 0u && late_parts.deesser == 0u,
        "the stages that are off hold nothing in the room's chain");
  check(partition == feq_convolver_latency(),
        "game mode gives up the room's partition, no more");
  std::vector<std::vector<float>> a(2), b(2);
  Pink source;
  source.noise.seed = 97u;
  std::vector<float> programme(kBlocks * kFrames);
  for (float& sample : programme) {
    sample = static_cast<float>(source.next() * 0.004);
  }
  a[0] = programme;
  a[1] = programme;
  b[0] = programme;
  b[1] = programme;
  // Both in blocks that are not a partition long, where the heads' reach
  // across a block boundary would go wrong — and the same size in both,
  // because the Master's loudness moves per block, and two block sizes are
  // two different programmes to it before the room is even reached.
  run(late.get(), a, 480u);
  run(on_time.get(), b, 480u);
  double worst = 0.0;
  double level = 0.0;
  for (size_t frame = kFrames * 2; frame + partition < a[0].size(); ++frame) {
    for (size_t ear = 0; ear < 2; ++ear) {
      const double difference = std::fabs(
          static_cast<double>(a[ear][frame + partition]) -
          static_cast<double>(b[ear][frame]));
      worst = difference > worst ? difference : worst;
      level = std::fabs(static_cast<double>(a[ear][frame])) > level
                  ? std::fabs(static_cast<double>(a[ear][frame]))
                  : level;
    }
  }
  std::printf("  largest difference %.2e against a peak of %.2f\n", worst,
              level);
  check(level > 0.01, "the room put out real sound (control)");
  check(worst < 1e-4, "game mode's room matches the room, a partition early");
}

/**
 * THE HEAD AND THE SHIFTED TAIL ARE THE WHOLE CONVOLUTION, ON TIME.
 *
 * The primitive under game mode's room, on its own: a kernel longer than a
 * partition through the convolver as always, against its first partition as
 * a direct head plus the rest through a convolver built one partition in.
 * The pair must equal the plain convolver's output one partition early, for
 * every sample and in blocks that are not a partition long.
 */
void the_head_and_the_tail_are_the_whole_convolution() {
  std::printf("a direct head and a shifted tail are the whole convolution\n");
  const uint32_t partition = feq_convolver_head_taps();
  constexpr uint32_t kLength = 2048;
  std::vector<float> kernel(kLength);
  for (uint32_t tap = 0; tap < kLength; ++tap) {
    kernel[tap] = static_cast<float>(
        std::exp(-static_cast<double>(tap) / 400.0) *
        (((tap * 13u) % 7u) < 4u ? 1.0 : -0.8));
  }
  FeqConvolverKernel* whole_kernel =
      feq_convolver_kernel_create(kernel.data(), kLength);
  FeqConvolverKernel* tail_kernel = feq_convolver_kernel_create(
      kernel.data() + partition, kLength - partition);
  FeqConvolver* whole = feq_convolver_create(whole_kernel);
  FeqConvolver* tail = feq_convolver_create(tail_kernel);
  std::vector<float> head(partition);
  feq_convolver_head_prepare(kernel.data(), kLength, head.data());
  check(whole != nullptr && tail != nullptr, "convolvers built");
  if (whole != nullptr && tail != nullptr) {
    Pink source;
    source.noise.seed = 5u;
    constexpr size_t kTotal = 40000;
    std::vector<float> input(kTotal);
    for (float& sample : input) {
      sample = static_cast<float>(source.next() * 0.2);
    }
    std::vector<float> late = input;
    for (size_t at = 0; at < kTotal; at += kFrames) {
      const auto span =
          static_cast<uint32_t>(std::min<size_t>(kFrames, kTotal - at));
      feq_convolve(whole, late.data() + at, span);
    }
    std::vector<float> on_time(kTotal, 0.0f);
    std::vector<float> history(partition - 1, 0.0f);
    std::vector<float> laid(partition - 1 + 480, 0.0f);
    std::vector<float> heard(480, 0.0f);
    std::vector<float> block(480, 0.0f);
    for (size_t at = 0; at < kTotal; at += 480) {
      const auto span = static_cast<uint32_t>(std::min<size_t>(480, kTotal - at));
      std::copy(history.begin(), history.end(), laid.begin());
      std::copy(input.begin() + static_cast<std::ptrdiff_t>(at),
                input.begin() + static_cast<std::ptrdiff_t>(at + span),
                laid.begin() + static_cast<std::ptrdiff_t>(partition - 1));
      feq_convolver_head_run(head.data(), laid.data(), heard.data(), span);
      std::copy(input.begin() + static_cast<std::ptrdiff_t>(at),
                input.begin() + static_cast<std::ptrdiff_t>(at + span),
                block.begin());
      feq_convolve(tail, block.data(), span);
      for (uint32_t one = 0; one < span; ++one) {
        on_time[at + one] = heard[one] + block[one];
      }
      std::copy(laid.begin() + span, laid.begin() + span + (partition - 1),
                history.begin());
    }
    double worst = 0.0;
    for (size_t at = 0; at + partition < kTotal; ++at) {
      const double difference = std::fabs(
          static_cast<double>(late[at + partition]) -
          static_cast<double>(on_time[at]));
      worst = difference > worst ? difference : worst;
    }
    std::printf("  largest difference %.2e\n", worst);
    check(worst < 1e-4, "head plus tail equals the whole, a partition early");
  }
  feq_convolver_destroy(whole);
  feq_convolver_destroy(tail);
  feq_convolver_kernel_destroy(whole_kernel);
  feq_convolver_kernel_destroy(tail_kernel);
}

/** The left channel of an impulse put in on the left alone, from it on. */
std::vector<float> left_alone(const FeqChainSettings& settings) {
  Chain chain = make_chain(settings, false);
  std::vector<std::vector<float>> audio(
      2, std::vector<float>(kBlocks * kFrames, 0.0f));
  const size_t at = kFrames * 4 + 11;
  audio[0][at] = 0.5f;
  run(chain.get(), audio);
  return {audio[0].begin() + static_cast<long>(at), audio[0].end()};
}

/**
 * Where a second arrival is, more than two frames from the first and over a
 * quarter of its height; -1 for none.
 */
long second_arrival(const std::vector<float>& out) {
  size_t loudest = 0;
  for (size_t frame = 0; frame < out.size(); ++frame) {
    if (std::fabs(out[frame]) > std::fabs(out[loudest])) loudest = frame;
  }
  for (size_t frame = 0; frame < out.size(); ++frame) {
    const size_t apart = frame > loudest ? frame - loudest : loudest - frame;
    if (apart > 2 && std::fabs(out[frame]) > 0.25f * std::fabs(out[loudest])) {
      return static_cast<long>(frame);
    }
  }
  return -1;
}

/**
 * MID ONLY AND SIDES ONLY COME BACK IN ONE PIECE.
 *
 * The half the EQ leaves alone is held back by the same round trips as the
 * half it works on. It was not, until 2026-10-14: with the EQ's oversampling
 * or its Colour stage on, the two halves decoded 31 to 93 frames apart and a
 * sound on one side came out twice. With no band and no Colour, Mid only is
 * then Stereo, sample for sample; with Colour, which bends what it works on,
 * the sound still arrives once.
 */
void mid_or_sides_only_comes_back_in_one_piece() {
  std::printf("mid only and sides only come back in one piece\n");
  // CONTROL: the measure finds a second arrival where there is one.
  std::vector<float> twice(400, 0.0f);
  twice[10] = 0.5f;
  twice[56] = 0.3f;
  check(second_arrival(twice) == 56, "control: two arrivals are seen as two");
  for (const FeqStereoMode mode : {FEQ_STEREO_MID, FEQ_STEREO_SIDE}) {
    for (const uint32_t factor : {2u, 4u}) {
      FeqChainSettings stereo = bare();
      stereo.eq.enabled = 1;
      stereo.eq.oversample = factor;
      FeqChainSettings half = stereo;
      half.eq.stereo = mode;
      const std::vector<float> one = left_alone(half);
      const std::vector<float> both = left_alone(stereo);
      double worst = 0.0;
      for (size_t frame = 0; frame < one.size(); ++frame) {
        worst = std::fmax(worst, std::fabs(static_cast<double>(one[frame]) -
                                           static_cast<double>(both[frame])));
      }
      std::printf("  %s, %ux: largest difference from Stereo %.2e\n",
                  mode == FEQ_STEREO_MID ? "mid only" : "sides only", factor,
                  worst);
      check(worst < 1e-6, "with nothing in it, it is Stereo exactly");
    }
    FeqChainSettings coloured = bare();
    coloured.eq.enabled = 1;
    coloured.eq.stereo = mode;
    coloured.eq.fuzz_amount = 0.3;
    for (const uint32_t factor : {1u, 4u}) {
      coloured.eq.oversample = factor;
      const long again = second_arrival(left_alone(coloured));
      std::printf("  %s, colour, %ux: second arrival %ld\n",
                  mode == FEQ_STEREO_MID ? "mid only" : "sides only", factor,
                  again);
      check(again < 0, "with Colour, it arrives once");
    }
  }
}

/**
 * THE EQ'S ISOLATE MONITOR MATCHES COLOUR AT EVERY RATE.
 *
 * Isolate plays the sound less a dry reference sent through the round trips
 * the sound went through. Colour runs at 4x up to 48 kHz and 2x at 88.2 and
 * 96, and the reference always went through 4x: at 96 kHz it came out 15
 * frames late and the monitor played a comb of the music instead of what
 * the EQ took. With a flat EQ and Colour alone, the tone itself must cancel
 * and only Colour's harmonics remain.
 */
void the_eq_monitor_matches_colour_at_every_rate() {
  std::printf("the EQ's Isolate matches Colour's round trip at every rate\n");
  for (const double rate : {48000.0, 96000.0}) {
    FeqChainSettings settings = bare();
    settings.eq.enabled = 1;
    settings.eq.isolate = 1;
    settings.eq.fuzz_amount = 0.6;
    Chain chain(feq_chain_create(rate, 2, kFrames));
    feq_chain_configure(chain.get(), &settings);
    const size_t length = static_cast<size_t>(rate);  // one second
    std::vector<std::vector<float>> audio(2, std::vector<float>(length));
    for (size_t frame = 0; frame < length; ++frame) {
      const double t = static_cast<double>(frame) / rate;
      audio[0][frame] = audio[1][frame] =
          static_cast<float>(0.5 * std::sin(2.0 * 3.14159265358979323846 * 1000.0 * t));
    }
    run(chain.get(), audio);
    // The last half second, past every fade: the tone's bin and its second
    // harmonic's, as a fraction of the tone put in.
    const size_t from = length / 2;
    const auto bin = [&](double hz) {
      double re = 0.0;
      double im = 0.0;
      for (size_t frame = from; frame < length; ++frame) {
        const double angle = 2.0 * 3.14159265358979323846 * hz *
                             static_cast<double>(frame) / rate;
        re += audio[0][frame] * std::cos(angle);
        im += audio[0][frame] * std::sin(angle);
      }
      return 2.0 * std::sqrt(re * re + im * im) /
             static_cast<double>(length - from) / 0.5;
    };
    const double tone = bin(1000.0);
    const double colour = bin(3000.0) + bin(2000.0);
    std::printf("  %.0f kHz: the tone left %.1f dB, Colour's harmonics %.1f dB\n",
                rate / 1000.0, 20.0 * std::log10(std::fmax(tone, 1e-12)),
                20.0 * std::log10(std::fmax(colour, 1e-12)));
    check(tone < 0.01, "the tone cancels: the reference is as late as the sound");
    check(colour > 0.001, "control: what Colour adds is what the monitor plays");
  }
}

}  // namespace

/**
 * Game mode plays the rack's Equaliser in minimum phase whatever was chosen
 * (Ivan, 2026-12-24), as the EQ after the rack has always done: linear phase
 * is 8703 frames of waiting, 181 ms at 48 kHz, for the same curve. The same
 * curve, sample for sample what choosing Minimum plays.
 */
void game_mode_plays_a_linear_equaliser_in_minimum_phase() {
  std::printf("game mode and an Equaliser in linear phase\n");
  FeqChainSettings linear = bare();
  linear.eq.enabled = 1;
  linear.eq.phase = FEQ_PHASE_LINEAR;
  linear.eq.band_count = 2;
  linear.eq.bands[0] = {1, 0, FEQ_FILTER_PK, 300.0, 6.0, 1.0, 0.0, 0, 0.0};
  linear.eq.bands[1] = {1, 0, FEQ_FILTER_HSC, 6000.0, -4.0, 0.7, 0.0, 0, 0.0};
  FeqChainSettings minimum = linear;
  minimum.eq.phase = FEQ_PHASE_MINIMUM;
  FeqChainSettings game = linear;
  game.low_latency = 1;
  Chain waits = make_chain(linear, false);
  Chain plays = make_chain(game, false);
  Chain chosen = make_chain(minimum, false);
  check(waits && plays && chosen, "chains built");
  if (!waits || !plays || !chosen) {
    return;
  }
  const uint32_t before = feq_chain_latency_frames(waits.get());
  const uint32_t after = feq_chain_latency_frames(plays.get());
  std::printf("  %u frames, %u in game mode\n", before, after);
  check(before > 8000u, "control: linear phase holds the sound back");
  check(after == 0u, "in game mode it does not");
  check(measured_lag(waits.get(), 48000, kFrames) == static_cast<long>(before) &&
            measured_lag(plays.get(), 48000, kFrames) == 0,
        "and neither does the sound");
  const std::vector<float> noise = steady_noise(kBlocks * kFrames);
  std::vector<std::vector<float>> one(2, noise);
  std::vector<std::vector<float>> other(2, noise);
  Chain again = make_chain(game, false);
  run(again.get(), one);
  run(chosen.get(), other);
  double apart = 0.0;
  double changed = 0.0;
  for (size_t at = 0; at < noise.size(); ++at) {
    apart = std::max(apart, std::fabs(static_cast<double>(one[0][at]) - other[0][at]));
    changed = std::max(changed, std::fabs(static_cast<double>(one[0][at]) - noise[at]));
  }
  check(apart == 0.0 && changed > 1e-3, "it is the curve that Minimum plays, to the bit");
}

int main() {
  std::printf("chain latency\n\n");
  game_mode_plays_a_linear_equaliser_in_minimum_phase();
  the_head_and_the_tail_are_the_whole_convolution();
  reported_latency_is_the_measured_delay();
  mid_or_sides_only_comes_back_in_one_piece();
  the_eq_monitor_matches_colour_at_every_rate();
  a_stage_switched_off_holds_nothing_back();
  every_filter_is_listed_and_delays_by_what_it_reports();
  a_handover_keeps_the_new_chains_delay();
  game_mode_room_is_the_room_on_time();
  return finish();
}
