/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The DSP rack running system-wide: the file the app writes, what the DLL
 * makes of it, and where it sits in the graph.
 *
 * The reference line in `dsp_chain_fixture.h` is the whole point of this
 * file: it was produced by the app's own encoder, and the checks below are
 * what catch the two sides of the wire disagreeing about its layout.
 */

#include "../src/dsp_chain.h"

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <map>
#include <memory>
#include <string>
#include <vector>

#include "fluideq/chain.h"
#include "fluideq/linear_phase.h"
#include "fluideq_engine/config.h"
#include "fluideq_engine/graph.h"
#include "../src/room_head.h"
#include "../src/source_analysis.h"
#include "dsp_chain_fixture.h"
#include "graph_test_support.h"
#include "knob_eq_line_fixture.h"

using fluideq_engine::Chain;
using fluideq_engine::decode_dsp_chain;
using fluideq_engine::Graph;
using fluideq_engine::parse_dsp_values;
using fluideq_engine::resolve_chain;
using fluideq_engine_test::chain_with;
using fluideq_engine_test::dsp_file;
using fluideq_engine_test::endpoint;
using fluideq_engine_test::Files;
using fluideq_engine_test::join;
using fluideq_engine_test::kBandCount;
using fluideq_engine_test::kSurroundAllChannels;
using fluideq_engine_test::kConfigDir;
using fluideq_engine_test::kConfigPath;
using fluideq_engine_test::kDenoiseEnabled;
using fluideq_engine_test::kDspPath;
using fluideq_engine_test::kEqEnabled;
using fluideq_engine_test::kEqPhase;
using fluideq_engine_test::kExciterEnabled;
using fluideq_engine_test::kMaximizerCeilingDb;
using fluideq_engine_test::kMaximizerDriveDb;
using fluideq_engine_test::kMaximizerEnabled;
using fluideq_engine_test::kRackEnabled;
using fluideq_engine_test::kRate;
using fluideq_engine_test::kRoomEnabled;
using fluideq_engine_test::kReferenceLine;
using fluideq_engine_test::reference_values;
using fluideq_engine_test::mentions;
using fluideq_engine_test::provider;
using fluideq_engine_test::report;
using fluideq_engine_test::run_blocks;
using fluideq_engine_test::tone;

namespace {

/** Largest magnitude in `samples` over `[from, to)`, in dBFS. */
double peak_db(const std::vector<float>& samples, size_t from, size_t to) {
  double peak = 0.0;
  for (size_t at = from; at < to; ++at) {
    const double value = std::fabs(static_cast<double>(samples[at]));
    if (value > peak) {
      peak = value;
    }
  }
  return peak > 0.0 ? 20.0 * std::log10(peak) : -200.0;
}

/**
 * A second of 1 kHz at -6 dBFS through `chain`, and the peak of its last half.
 *
 * The last half rather than the whole buffer because the maximizer has a
 * 5 ms look-ahead and a 100 ms release: the first block comes out before the
 * gain computer has seen anything, which is the one place the ceiling is
 * legitimately over-shot.
 */
double limited_peak_db(const Chain& chain) {
  constexpr uint32_t kFrames = kRate;
  std::vector<std::vector<float>> channels(2, tone(1000.0, 0.5, kFrames, 0));
  Graph graph(chain, kRate, 2, 480);
  run_blocks(graph, channels, 480);
  const double left = peak_db(channels[0], kFrames / 2, kFrames);
  const double right = peak_db(channels[1], kFrames / 2, kFrames);
  CHECK(std::fabs(left - right) < 0.1);
  return left;
}

// ---------------------------------------------------------------------------

void the_encoder_s_own_line_decodes() {
  std::printf("the line the app writes decodes into the rack\n");
  const std::vector<double> values = reference_values();
  CHECK(values.size() ==
        FEQ_CHAIN_PARAM_LEAD + 15u * FEQ_CHAIN_BAND_PARAMS + 3);
  CHECK(values[kBandCount] == 15.0);

  const Chain chain = chain_with(values);
  CHECK(chain.dsp_values.size() == values.size());

  FeqChainSettings settings = {};
  CHECK(decode_dsp_chain(chain.dsp_values, &settings));
  CHECK(settings.enabled == 1);
  CHECK(settings.exciter.enabled == 1);
  CHECK(settings.eq.band_count == 15);
  CHECK(settings.normalizer.mode == 1);
  CHECK(settings.normalizer.ceiling_db == -1);
  CHECK(settings.normalizer.target_lufs == -14);
  // The room's block, read where the encoder put it: off, the living room,
  // its dials, and the seventh speaker's angle as the last angle before
  // the levels — one value out and this reads a level as an angle.
  CHECK(settings.room.enabled == 0);
  CHECK(settings.room.preset == 1);
  CHECK(settings.room.size_m == 4.2);
  CHECK(settings.room.walls == 0.55);
  CHECK(settings.room.distance_m == 1.8);
  CHECK(settings.room.head == 1);
  // The Room's retired headphone slot, which carries the EQ's Treble choice
  // since 1.16: Precise, the app's default. It still occupies one value,
  // because every angle and level after it is found by counting from here.
  CHECK(settings.eq.matched == 1);
  CHECK(settings.room.angle_deg[0] == -30 && settings.room.angle_deg[6] == 140);
  CHECK(settings.room.level_db[6] == 0);
  CHECK(settings.surround_all_channels == 1);
  auto legacy = values;
  legacy.resize(legacy.size() - 3);
  CHECK(decode_dsp_chain(legacy, &settings));
  CHECK(settings.normalizer.mode == 0);
  CHECK(settings.eq.band_count == 15);
}

/**
 * THE DE-ESSER IS READ ONLY FROM A LINE THAT SIGNS ITS WORDS.
 *
 * Its twelve words sit in the multiband compressor's retired eighteen, and
 * the reference line was frozen while the compressor was still in them: its
 * corners, 200 and 3000, stand where the De-esser's switch and Isolate now
 * are. Read as the De-esser, that line would switch it on and monitor it.
 */
void the_de_esser_reads_only_from_a_signed_line() {
  std::printf("the De-esser is read only from a line that signs its words\n");
  // After the master switch, the retired guard, the Exciter, the EQ and the
  // compressor's own switch (`kDeEsserSlot` in `chain_decode.cpp`).
  constexpr size_t kDeEsser = 2 + 9 + 18 + 11 + 1;
  const std::vector<double> frozen = reference_values();
  FeqChainSettings settings = {};
  CHECK(frozen[kDeEsser] == 200.0 && frozen[kDeEsser + 1] == 3000.0);
  CHECK(decode_dsp_chain(frozen, &settings));
  CHECK(settings.deesser.enabled == 0 && settings.deesser.isolate == 0);
  // The rest of the old line is read as before.
  CHECK(settings.exciter.enabled == 1 && settings.eq.band_count == 15);

  // The same line with the De-esser's words as the app writes them now.
  std::vector<double> signed_line = frozen;
  const double words[17] = {1,   0,  0.4, 5000, 10000, 8, 0.5, 2, 1.5,
                            120, 1,  0.3, FEQ_CHAIN_DEESSER_SIGNATURE,
                            FEQ_CHAIN_DEESSER_FIELDS, 0, 0, 0};
  for (size_t at = 0; at < 17; ++at) signed_line[kDeEsser + at] = words[at];
  CHECK(decode_dsp_chain(signed_line, &settings));
  CHECK(settings.deesser.enabled == 1 && settings.deesser.isolate == 0);
  CHECK(settings.deesser.sensitivity == 0.4);
  CHECK(settings.deesser.low_hz == 5000 && settings.deesser.high_hz == 10000);
  CHECK(settings.deesser.range_db == 8 && settings.deesser.width_oct == 0.5);
  CHECK(settings.deesser.mode == FEQ_DEESSER_WHOLE);
  CHECK(settings.deesser.attack_ms == 1.5 &&
        settings.deesser.release_ms == 120);
  CHECK(settings.deesser.centre_only == 1 &&
        settings.deesser.keep_cymbals == 0.3);
  // Nothing after the eighteen moved.
  CHECK(settings.eq.band_count == 15 && settings.normalizer.mode == 1);

  // A signed line naming a fourth mode is one this engine does not know.
  std::vector<double> unknown = signed_line;
  unknown[kDeEsser + 7] = 3;
  CHECK(!decode_dsp_chain(unknown, &settings));
  // The same unknown mode in an unsigned line is the compressor's band, read
  // as nothing: the control that the refusal above is the signature's.
  std::vector<double> unsigned_line = unknown;
  unsigned_line[kDeEsser + FEQ_CHAIN_DEESSER_FIELDS] = 0;
  CHECK(decode_dsp_chain(unsigned_line, &settings));
  CHECK(settings.deesser.enabled == 0);

  // The Exciter's oversampling is the first word after the signature pair:
  // Standard on the line as it was, High and Off as named, and a value no
  // choice has refused. Unsigned, the word is the compressor's and the
  // Exciter runs as it always did.
  constexpr size_t kOversampling = kDeEsser + FEQ_CHAIN_DEESSER_FIELDS + 2;
  CHECK(decode_dsp_chain(signed_line, &settings));
  CHECK(settings.exciter.oversampling == FEQ_EXCITER_OVERSAMPLING_STANDARD);
  std::vector<double> high = signed_line;
  high[kOversampling] = FEQ_EXCITER_OVERSAMPLING_HIGH;
  CHECK(decode_dsp_chain(high, &settings));
  CHECK(settings.exciter.oversampling == FEQ_EXCITER_OVERSAMPLING_HIGH);
  // Nothing around it moved.
  CHECK(settings.deesser.keep_cymbals == 0.3 && settings.eq.band_count == 15);
  std::vector<double> off = signed_line;
  off[kOversampling] = FEQ_EXCITER_OVERSAMPLING_OFF;
  CHECK(decode_dsp_chain(off, &settings));
  CHECK(settings.exciter.oversampling == FEQ_EXCITER_OVERSAMPLING_OFF);
  std::vector<double> unknown_choice = signed_line;
  unknown_choice[kOversampling] = 3;
  CHECK(!decode_dsp_chain(unknown_choice, &settings));
  std::vector<double> unsigned_choice = high;
  unsigned_choice[kDeEsser + FEQ_CHAIN_DEESSER_FIELDS] = 0;
  CHECK(decode_dsp_chain(unsigned_choice, &settings));
  CHECK(settings.exciter.oversampling == FEQ_EXCITER_OVERSAMPLING_STANDARD);
}

void room_payload_bound_is_shared_with_the_file_parser() {
  std::string text;
  for (size_t index = 0; index < FEQ_CHAIN_MAX_PARAMS; ++index) text += "0 ";
  CHECK(parse_dsp_values(dsp_file(text)).size() == FEQ_CHAIN_MAX_PARAMS);
  CHECK(parse_dsp_values(dsp_file(text + "0")).empty());
}

void a_header_only_or_broken_file_is_no_rack() {
  std::printf("a file with no numbers, or a bad token, is no rack\n");
  CHECK(parse_dsp_values("# FluidEQ Engine DSP chain v1\r\n").empty());
  CHECK(parse_dsp_values(dsp_file("1 2 three 4")).empty());
  // The positive control: the same shape, all numeric, does parse. Without it
  // an `empty()` that came back for every input would look identical.
  CHECK(parse_dsp_values(dsp_file("1 2 3 4")).size() == 4);
}

void denoise_runs_without_the_neural_runtime() {
  std::printf("wire decoding retains Voice; a legacy rack keeps local restoration\n");
  std::vector<double> values = reference_values();
  values[kDenoiseEnabled] = 1.0;
  values[kDenoiseEnabled + 16] = 1.0;

  FeqChainSettings settings = {};
  CHECK(decode_dsp_chain(values, &settings));
  CHECK(settings.denoise.enabled == 1);
  CHECK(settings.denoise.voice.enabled == 1);
  CHECK(settings.denoise.profile_source == FEQ_DENOISE_PROFILE_SCANNED);
  // Decoding is shared. Source ownership decides availability during rack
  // preparation, so a modern engine can prepare its own Voice worker.
  CHECK(feq_chain_settings_decode(values.data(), static_cast<uint32_t>(values.size()), &settings));
  CHECK(settings.denoise.voice.enabled == 1);
  CHECK(settings.denoise.profile_source == FEQ_DENOISE_PROFILE_SCANNED);
  CHECK(settings.exciter.enabled == 1);
  std::vector<std::string> warnings;
  const auto legacy = fluideq_engine::build_rack(values, kRate, 2, 480, warnings);
  CHECK(legacy.chain != nullptr && !legacy.failed && !legacy.voice_ready);
  CHECK((feq_chain_active_stages(legacy.chain.get()) & (1u << 1)) != 0);
}

/**
 * A live output whose Voice cannot run — the sidecar says a model was
 * downloaded, but there is no trusted runtime beside the DLL and no verified
 * model — plays the rest of its rack with Voice off. It used to fail the whole
 * build, and the graph before it went on playing with every edit unheard.
 */
void a_live_output_without_voice_plays_its_rack() {
  std::printf("a live output without the voice runtime plays its rack with voice off\n");
  std::vector<double> values = reference_values();
  values[kDenoiseEnabled] = 1.0;
  values[kDenoiseEnabled + 16] = 1.0;
  fluideq_engine::SourceAnalysis live;
  live.library = false;
  live.voice_available = true;
  std::vector<std::string> warnings;
  const auto played = fluideq_engine::build_rack(
      values, kRate, 2, 480, warnings, nullptr, 0, nullptr, false, &live);
  CHECK(played.chain != nullptr && !played.failed && !played.voice_ready);
  CHECK(!warnings.empty());
  // The rack is there: the stages that need no Voice still run.
  CHECK((feq_chain_active_stages(played.chain.get()) & (1u << 1)) != 0);

  // Positive control: the Library's own source with the same facts still
  // refuses, because its host keeps the sound until all it asked for is ready.
  fluideq_engine::SourceAnalysis library = live;
  library.library = true;
  library.engine_owner = true;
  warnings.clear();
  const auto refused = fluideq_engine::build_rack(
      values, kRate, 2, 480, warnings, nullptr, 0, nullptr, false, &library);
  CHECK(refused.failed && refused.chain == nullptr);

  // A runtime and a model that are there by every check but will not load
  // (here, paths to nothing) take the second way to the same place: the
  // prepare fails, Voice goes off, and the rack is prepared again without it.
  fluideq_engine::SourceAnalysis unloadable = live;
  unloadable.voice_model = "C:\\FluidEQ-test\\absent\\fluideq-voice.onnx";
  unloadable.voice_runtime = "C:\\FluidEQ-test\\absent\\onnxruntime.dll";
  unloadable.voice_model_guard = std::make_shared<int>(0);
  warnings.clear();
  const auto retried = fluideq_engine::build_rack(
      values, kRate, 2, 480, warnings, nullptr, 0, nullptr, false, &unloadable);
  CHECK(retried.chain != nullptr && !retried.failed && !retried.voice_ready);
  CHECK(mentions(warnings, "could not be prepared"));
  CHECK((feq_chain_active_stages(retried.chain.get()) & (1u << 1)) != 0);
  // And the Library's source, a real one this time, still refuses on it.
  fluideq_engine::SourceAnalysis library_unloadable = unloadable;
  library_unloadable.library = true;
  library_unloadable.engine_owner = true;
  library_unloadable.source = 7;
  warnings.clear();
  const auto held = fluideq_engine::build_rack(values, kRate, 2, 480, warnings,
      nullptr, 0, nullptr, false, &library_unloadable);
  CHECK(held.failed && held.chain == nullptr);
}

void a_wrong_band_count_is_refused_and_the_eq_still_runs() {
  std::printf("a line with the wrong band count leaves the EQ running\n");
  std::vector<double> values = reference_values();
  values[kBandCount] = 14.0;  // The tail is still 15 bands long.

  FeqChainSettings settings = {};
  CHECK(!decode_dsp_chain(values, &settings));

  const Chain chain = chain_with(values, "Preamp: -6 dB\r\n");
  Graph graph(chain, kRate, 2, 480);
  CHECK(mentions(graph.warnings(), "DSP rack"));
  CHECK(mentions(graph.problems(), "dsp-rack"));
  CHECK(!graph.is_passthrough());
  // The EQ half of the same chain is untouched: -6 dB of preamp on a
  // -6 dBFS tone is -12 dBFS, with no rack in front of it.
  std::vector<std::vector<float>> channels(2, tone(1000.0, 0.5, 4800, 0));
  run_blocks(graph, channels, 480);
  CHECK(std::fabs(peak_db(channels[0], 2400, 4800) + 12.0) < 0.1);
}

void switching_the_rack_off_is_not_a_failure() {
  std::printf("disabled and absent racks are healthy, malformed racks fail\n");
  std::vector<double> values = reference_values();
  values[0] = 0.0;
  Graph disabled(chain_with(values), kRate, 2, 480);
  CHECK(disabled.problems().empty());
  CHECK(disabled.warnings().empty());
  CHECK(disabled.is_passthrough());

  Graph absent(chain_with({}), kRate, 2, 480);
  CHECK(absent.problems().empty());
  CHECK(absent.is_passthrough());

  values[0] = 1.0;
  Graph enabled(chain_with(values), kRate, 2, 480);
  CHECK(enabled.problems().empty());
  CHECK(!enabled.is_passthrough());

  values[kBandCount] = 14.0;
  Graph malformed(chain_with(values), kRate, 2, 480);
  CHECK(mentions(malformed.problems(), "dsp-rack"));
}

void the_maximizer_holds_its_ceiling() {
  std::printf("the rack's maximizer holds -20 dBFS on a -6 dBFS tone\n");
  std::vector<double> values = reference_values();
  values[kExciterEnabled] = 0.0;  // Harmonics would move the peak.
  values[kMaximizerEnabled] = 1.0;
  values[kMaximizerDriveDb] = 0.0;
  values[kMaximizerCeilingDb] = -20.0;

  const double peak = limited_peak_db(chain_with(values));
  CHECK(std::fabs(peak + 20.0) < 0.5);
}

void the_rack_runs_before_the_eq() {
  std::printf("the rack runs first, then the EQ\n");
  std::vector<double> values = reference_values();
  values[kExciterEnabled] = 0.0;
  values[kMaximizerEnabled] = 1.0;
  values[kMaximizerDriveDb] = 0.0;
  values[kMaximizerCeilingDb] = -20.0;

  // Rack first: the limiter holds -20 dBFS and the preamp then lifts what
  // came out of it to -14. The other order would put +6 dB into a limiter
  // set to -20 and come out at -20, so these two numbers are the whole
  // difference between the two orders.
  const double peak = limited_peak_db(chain_with(values, "Preamp: 6 dB\r\n"));
  CHECK(std::fabs(peak + 14.0) < 0.5);
}

void latency_includes_the_rack() {
  std::printf("the reported latency includes the rack's own\n");
  const std::vector<double> values = reference_values();
  FeqChainSettings settings = {};
  CHECK(decode_dsp_chain(values, &settings));

  FeqChain* reference = feq_chain_create(static_cast<double>(kRate), 2, 480);
  CHECK(reference != nullptr);
  feq_chain_configure(reference, &settings);
  CHECK(feq_chain_enable_live_normalizer(reference) == 1);
  const uint32_t rack = feq_chain_latency_frames(reference);
  feq_chain_destroy(reference);
  // A null test needs a positive control: the rack's own latency has to be a
  // real number, or `latency_frames()` matching it proves nothing.
  CHECK(rack > 0);

  const Chain chain = chain_with(values);
  Graph graph(chain, kRate, 2, 480);
  CHECK(graph.latency_frames() == rack);
}

/**
 * A filter that is on is in what the delay menu is told, whatever it adds:
 * the Knob EQ and Dynamics add nothing and were left out for it (Ivan,
 * 2026-12-17: "knob eq still not counted in the lag").
 */
void the_knob_eq_and_dynamics_are_listed_when_on() {
  std::printf("the Knob EQ and Dynamics are listed when on\n");
  std::vector<double> values;
  const char* at = fluideq_engine_test::kKnobEqAfterDynamicsLine;
  char* end = nullptr;
  for (double value = std::strtod(at, &end); end != at;
       value = std::strtod(at, &end)) {
    values.push_back(value);
    at = end;
  }
  const auto listed = [](const std::vector<double>& rack, const char* name) {
    const Graph graph(chain_with(rack), kRate, 2, 480);
    const auto& stages = graph.active_stages();
    return std::find(stages.begin(), stages.end(), name) != stages.end();
  };
  CHECK(listed(values, "knobEq") && listed(values, "dynamics"));
  // CONTROL: the reference rack has neither on, and lists neither.
  CHECK(!listed(reference_values(), "knobEq") &&
        !listed(reference_values(), "dynamics"));
}

void final_guard_follows_the_rack_and_eq() {
  auto values = reference_values();
  values[kExciterEnabled] = 0.0;
  values[kMaximizerEnabled] = 1.0;
  values[kMaximizerDriveDb] = 0.0;
  values[kMaximizerCeilingDb] = -6.0;
  const auto chain = chain_with(values,
      "Filter: ON PK Fc 1000 Hz Gain 18 dB Q 2\n"
      "Preamp: 0 dB\n# FluidEQAutoPreamp: ON\n");
  auto raw = chain;
  raw.output_guard = false;
  CHECK(limited_peak_db(raw) > 1.0);
  // Under the ceiling, and no further under it than the guard means to go.
  // Since 3f453ee1f ("A song is turned down once", 2026-12-14) the first step
  // down of louder music goes half as far again as it was asked, 1.5 dB at
  // most, and gives that back at 0.15 dB/s only after five seconds with
  // nothing over: asked 13 dB here, the level stands 1.5 dB under the -1 dBTP
  // ceiling for the second this measures, -2.43 dBFS. The window was -2.0 to
  // -0.7, from when the step went exactly as far as it was asked.
  const double protected_peak = limited_peak_db(chain);
  std::printf("  guarded peak %.2f dBFS\n", protected_peak);
  CHECK(protected_peak > -2.6 && protected_peak < -0.7);
}

void linear_phase_latency_is_known_before_the_first_block() {
  std::printf("linear phase reports its delay before any audio has run\n");
  std::vector<double> values = reference_values();
  values[kEqEnabled] = 1.0;
  values[kEqPhase] = 1.0;

  const Chain chain = chain_with(values);
  Graph graph(chain, kRate, 2, 480);
  // The number `GetLatency` hands Windows is read once, at publish time, from
  // a graph that has never processed a block — so a chain that only learns
  // its own latency after the audio thread has adopted its kernel would tell
  // Windows the effect adds nothing while delaying it by 171 ms. That is what
  // every video player's audio/video sync is computed from.
  CHECK(graph.latency_frames() >= feq_linear_phase_latency());
  // And the control: with minimum phase, the same rack does not report it.
  const Chain minimum = chain_with(reference_values());
  Graph plain(minimum, kRate, 2, 480);
  CHECK(plain.latency_frames() < feq_linear_phase_latency());
}

/**
 * A 5.1 stream runs the rack on all six channels by default, and on the
 * front pair alone once the rack's surround switch is off — which is the
 * one thing the app can change about it, and the wire slot that carries it.
 */
void channels_beyond_two_pass_the_rack_by() {
  std::printf("a surround stream runs the rack on every channel, or the pair\n");
  const Chain all = chain_with(reference_values());
  Graph wide(all, kRate, 6, 480);
  CHECK(wide.warnings().empty());
  CHECK(!wide.is_passthrough());

  std::vector<double> values = reference_values();
  values[kSurroundAllChannels] = 0.0;
  const Chain pair = chain_with(values);
  Graph narrow(pair, kRate, 6, 480);
  CHECK(mentions(narrow.warnings(), "first 2"));
  CHECK(mentions(narrow.warnings(), "surround is switched off"));
  CHECK(!narrow.is_passthrough());
}

/** Where a lone impulse on `channel` leaves the graph, or -1. */
long impulse_frame(Graph& graph, uint32_t channels, uint32_t channel,
                   uint32_t latency) {
  const uint32_t block = 480;
  const uint32_t blocks = latency / block + 3;
  std::vector<std::vector<float>> audio(channels,
                                        std::vector<float>(block, 0.0f));
  std::vector<float*> planes(channels, nullptr);
  for (uint32_t at = 0; at < channels; ++at) {
    planes[at] = audio[at].data();
  }
  for (uint32_t pass = 0; pass < blocks; ++pass) {
    for (std::vector<float>& one : audio) {
      std::fill(one.begin(), one.end(), 0.0f);
    }
    if (pass == 0) {
      audio[channel][0] = 1.0f;
    }
    graph.process(planes.data(), block);
    for (uint32_t frame = 0; frame < block; ++frame) {
      if (std::fabs(audio[channel][frame]) > 0.5f) {
        return static_cast<long>(pass) * block + frame;
      }
    }
  }
  return -1;
}

/**
 * A CHANNEL THE RACK SKIPS LEAVES AS LATE AS THE ONES IT PROCESSED.
 *
 * Untouched used to mean early. In front-pair mode the rack's own latency
 * applies to L and R alone — Bass Punch's FIR carries it whatever else is
 * off, and a linear-phase EQ makes it 8704 frames — while a centre, an LFE
 * or a surround passed straight through beside them. The line this prints is
 * the size of it on the plainest rack there is: 645 frames, 13 ms at 48 kHz,
 * which is dialogue arriving before the scene it belongs to. At 181 ms it is
 * a different take, and every phantom image between the front pair and
 * anything else is torn apart.
 */
void the_channels_the_rack_skips_stay_in_step() {
  std::printf("a channel the rack skips is held back by what the rack adds\n");
  std::vector<double> values = reference_values();
  values[kSurroundAllChannels] = 0.0;
  const Chain pair = chain_with(values);
  Graph narrow(pair, kRate, 6, 480);
  const uint32_t latency = narrow.latency_frames();
  // Without a delay of its own to match there is nothing to prove here.
  CHECK(latency > 0);
  std::printf("  the front pair is %u frames late at %u Hz\n", latency, kRate);
  // The centre, which the rack never runs on in this mode.
  CHECK(impulse_frame(narrow, 6, 2, latency) == static_cast<long>(latency));

  // POSITIVE CONTROL: the same measurement on a rack that is switched off,
  // where nothing is delayed and the impulse leaves in the block it arrived.
  std::vector<double> off = reference_values();
  off[0] = 0.0;
  const Chain bypassed = chain_with(off);
  Graph none(bypassed, kRate, 6, 480);
  CHECK(none.latency_frames() == 0);
  CHECK(impulse_frame(none, 6, 2, 0) == 0);
}

void a_rack_alone_is_not_a_pass_through() {
  std::printf("a rack with no EQ configuration still processes\n");
  Files files;
  files[kDspPath] = dsp_file(kReferenceLine);
  // No config.txt at all: `matched` stays false, and this endpoint's rack
  // still applies before its first curve creates a Device block.
  const Chain chain = resolve_chain(kConfigDir, endpoint(), provider(files));
  CHECK(!chain.matched);
  CHECK(!chain.dsp_values.empty());
  Graph graph(chain, kRate, 2, 480);
  CHECK(!graph.is_passthrough());
}

/**
 * An EQ-only edit — a band dragged — keeps the rack that is running.
 *
 * Every edit publishes a graph, and a Room rack takes 13 to 43 ms to build:
 * a drag on a Room preset was heard every 100 to 135 ms inside audiodg. With
 * everything the rack is built from unchanged, the new graph runs the chain
 * already running (`rack_from`), and it is the very chain: primed, with its
 * history, nothing to hand over. The control is a chain built fresh, which
 * under linear phase has nothing to give for its first 8192 frames.
 */
void an_eq_only_edit_keeps_the_rack_running() {
  std::printf("an EQ-only edit keeps the rack chain that is already primed\n");
  std::vector<double> values = reference_values();
  values[kEqEnabled] = 1.0;
  values[kEqPhase] = 1.0;  // Linear: a fresh chain is silent while it primes.

  const Chain before = chain_with(values, "Preamp: 0 dB\r\n");
  Graph running(before, kRate, 2, 480);
  // A second of tone, so this graph is well past its own priming.
  std::vector<std::vector<float>> primed(2, tone(1000.0, 0.5, kRate, 0));
  run_blocks(running, primed, 480);

  // The same rack file, a different EQ line: exactly the shape a band drag
  // produces.
  const Chain after = chain_with(values, "Preamp: -3 dB\r\n");
  Graph inheriting(after, kRate, 2, 480, nullptr, 0, nullptr, false, &running);
  Graph fresh(after, kRate, 2, 480);
  CHECK(inheriting.rack_is_shared_with(running));
  CHECK(!fresh.rack_is_shared_with(running));
  // What the build reported comes with the chain.
  CHECK(inheriting.latency_frames() == fresh.latency_frames());
  CHECK(inheriting.active_stages() == fresh.active_stages());
  CHECK(inheriting.latency_parts().rack.eq == fresh.latency_parts().rack.eq);

  std::vector<std::vector<float>> through_inherited(
      2, tone(1000.0, 0.5, 480, 0));
  run_blocks(inheriting, through_inherited, 480);
  std::vector<std::vector<float>> through_fresh(2, tone(1000.0, 0.5, 480, 0));
  run_blocks(fresh, through_fresh, 480);

  const double inherited_peak = peak_db(through_inherited[0], 0, 480);
  const double fresh_peak = peak_db(through_fresh[0], 0, 480);
  std::printf("       first block: inherited %.1f dBFS, fresh %.1f dBFS\n",
              inherited_peak, fresh_peak);
  // Audio comes straight out of the shared chain...
  CHECK(inherited_peak > -20.0);
  // ...and the control says what the alternative sounds like: a chain that
  // starts from nothing has nothing to give for its first 8192 frames.
  CHECK(fresh_peak < -60.0);
}

void dsp_edits_keep_audio_in_flight() {
  std::printf("DSP edits keep delayed audio instead of starting with silence\n");
  for (const double phase : {0.0, 1.0}) {
    std::vector<double> values = reference_values();
    values[kExciterEnabled] = 0.0;
    values[kEqEnabled] = 1.0;
    values[kEqPhase] = phase;
    values[kMaximizerEnabled] = 1.0;
    values[kMaximizerDriveDb] = 0.0;
    values[kMaximizerCeilingDb] = -3.0;
    auto running = std::make_unique<Graph>(chain_with(values), kRate, 2, 128);
    std::vector<std::vector<float>> warm(2, tone(1000.0, 0.5, kRate, 0));
    run_blocks(*running, warm, 128);
    for (uint32_t edit = 0; edit < 12; ++edit) {
      values[kMaximizerCeilingDb] = edit % 2 == 0 ? -6.0 : -3.0;
      auto next = std::make_unique<Graph>(chain_with(values), kRate, 2, 128, nullptr, 0,
                                          nullptr, false, running.get());
      next->request_state_transfer();
      // A rack value changed: a chain of its own, handed the running one's state.
      CHECK(!next->rack_is_shared_with(*running));
      next->adopt_state(running.get());
      std::vector<std::vector<float>> block(
          2, tone(1000.0, 0.5, 128, kRate + edit * 128));
      run_blocks(*next, block, 128);
      const double peak = peak_db(block[0], 0, 128);
      std::printf("       phase %.0f edit %u: %.1f dBFS\n", phase, edit, peak);
      CHECK(peak > -30.0);
      running = std::move(next);
    }
    Graph cold(chain_with(values), kRate, 2, 128);
    std::vector<std::vector<float>> control(2, tone(1000.0, 0.5, 128, 0));
    run_blocks(cold, control, 128);
    CHECK(peak_db(control[0], 0, 128) < -60.0);
  }
}

/**
 * A head that renders every direction as a plain impulse.
 *
 * The room's geometry is not what the test below is about — its continuity
 * is — and a flat head keeps the measurement about the handover rather than
 * about what a measured ear does to a 1 kHz tone.
 */
fluideq_engine::RoomHead flat_head() {
  fluideq_engine::RoomHead head;
  head.directions = 24;
  head.taps = 256;
  head.sample_rate = static_cast<double>(kRate);
  head.left.assign(head.directions * head.taps, 0.0f);
  head.right.assign(head.directions * head.taps, 0.0f);
  for (uint32_t direction = 0; direction < head.directions; ++direction) {
    head.left[direction * head.taps] = 1.0f;
    head.right[direction * head.taps] = 1.0f;
  }
  return head;
}

/**
 * THE WHOLE PATH'S DELAY, REPORTED AS IT IS — AND GAME MODE FROM EITHER SIDE.
 *
 * A configuration shaped like a real listener's: bands on the EQ page, the
 * curve stage held in place for them, the output guard, the rack and its
 * room. The graph's latency is what `GetLatency` hands Windows and what the
 * DSP page shows, so it is measured with an impulse; its parts must add up
 * to it. Then game mode twice — from the rack's own value (the Gaming
 * preset) and from the EQ side's line (the Games voicing) — each of which
 * must take the comfort delays out of the WHOLE path, not only its own half.
 *
 * Game mode is a shared output preference independent of rack power. It
 * continues to remove the EQ's optional buffers with the rack bypassed.
 */
void the_whole_path_reports_its_delay_and_game_mode_shortens_it() {
  std::printf("the whole path's delay is reported as measured; game mode\n");
  const fluideq_engine::RoomHead head = flat_head();
  const std::string eq_page =
      "Filter: ON PK Fc 1000 Hz Gain 0 dB Q 1\n"
      "# FluidEQAutoPreamp: ON\n# FluidEQCurveStage: ON\n";
  std::vector<double> values = reference_values();
  values[kExciterEnabled] = 0.0;
  values[kRoomEnabled] = 1.0;
  const auto sum_of = [](const Graph::LatencyParts& parts) {
    const FeqChainLatencyParts& rack = parts.rack;
    return rack.eq + rack.restoration + rack.deesser + rack.leveler +
           rack.room + rack.bass_punch + rack.maximizer + rack.headroom +
           rack.dialogue + parts.curves + parts.eq_phase + parts.curve_phase +
           parts.convolution + parts.guard;
  };

  Graph normal(chain_with(values, eq_page), kRate, 2, 480, nullptr, 0, &head);
  std::vector<double> gaming = values;
  gaming.push_back(1.0);  // The Gaming preset's value, last on the wire.
  Graph from_rack(chain_with(gaming, eq_page), kRate, 2, 480, nullptr, 0,
                  &head);
  Graph from_voicing(
      chain_with(values, eq_page + "# FluidEQLowLatency: ON\n"), kRate, 2,
      480, nullptr, 0, &head);
  // The rack switched off, with and without the Gaming preset on it.
  std::vector<double> off = values;
  off[kRackEnabled] = 0.0;
  std::vector<double> gaming_off = gaming;
  gaming_off[kRackEnabled] = 0.0;
  Graph rack_off(chain_with(off, eq_page), kRate, 2, 480, nullptr, 0, &head);
  Graph gaming_rack_off(chain_with(gaming_off, eq_page), kRate, 2, 480,
                        nullptr, 0, &head);
  // Everything off: the rack, Auto normalize and its guard with it, and no
  // curve for a curves stage to hold a place for. Nothing is held back.
  Graph nothing_on(
      chain_with(off, "Filter: ON PK Fc 1000 Hz Gain 0 dB Q 1\n"
                      "# FluidEQAutoPreamp: OFF\n"),
      kRate, 2, 480, nullptr, 0, &head);

  struct Seen {
    const char* name;
    Graph* graph;
  };
  for (const Seen one : {Seen{"as it runs", &normal},
                         Seen{"Gaming preset", &from_rack},
                         Seen{"Games voicing", &from_voicing},
                         Seen{"Gaming, rack off", &gaming_rack_off},
                         Seen{"everything off", &nothing_on}}) {
    const uint32_t reported = one.graph->latency_frames();
    const long measured = impulse_frame(*one.graph, 2, 0, reported + 4800);
    std::printf("  %-16s reported %5u (%.1f ms), measured %5ld\n", one.name,
                reported, 1000.0 * reported / kRate, measured);
    CHECK(measured == static_cast<long>(reported));
    CHECK(sum_of(one.graph->latency_parts()) == reported);
  }
  // A page with every filter off holds nothing back (Ivan, 2026-12-16); the
  // same page with Auto normalize on has its guard's look-ahead, and that
  // alone (control).
  CHECK(nothing_on.latency_frames() == 0u);
  CHECK(rack_off.latency_parts().guard > 0u);
  CHECK(!normal.low_latency());
  CHECK(from_rack.low_latency() && from_voicing.low_latency());
  // No sampled curve, so no curves stage, in game mode or out of it: it was
  // held in place empty with `# FluidEQCurveStage: ON`, 11 ms that only game
  // mode would not pay.
  CHECK(normal.latency_parts().curves == 0u);
  CHECK(from_rack.latency_parts().curves == 0u &&
        from_voicing.latency_parts().curves == 0u);
  // And the rack's, from either side: its room runs on time.
  CHECK(normal.latency_parts().rack.room == feq_convolver_latency());
  CHECK(from_voicing.latency_parts().rack.room == 0u);
  CHECK(from_rack.latency_frames() == from_voicing.latency_frames());
  CHECK(from_rack.latency_frames() < normal.latency_frames() / 3);
  // Game mode belongs to the output, independently of rack power.
  CHECK(gaming_rack_off.low_latency());
  // With the rack off and no sampled curve, the guard is all either holds.
  CHECK(gaming_rack_off.latency_frames() == rack_off.latency_frames());
  CHECK(gaming_rack_off.latency_parts().curves == 0u);
  // POSITIVE CONTROL: the legacy EQ-side directive has the same independent
  // behavior with the rack off.
  Graph voicing_rack_off(
      chain_with(off, eq_page + "# FluidEQLowLatency: ON\n"), kRate, 2, 480,
      nullptr, 0, &head);
  CHECK(voicing_rack_off.low_latency());
  CHECK(voicing_rack_off.latency_parts().curves == 0u);
}

void room_protection_is_reflected_in_the_control_stage_plan() {
  const auto head = flat_head();
  auto values = reference_values();
  values[kRoomEnabled] = 1;
  values[58] = 1;  // Dimension enabled, immediately after compressor's bands.
  // Fixed Game word followed by the shared Room schema trailer.
  values.insert(values.end(), {1, FEQ_CHAIN_ROOM_TAG, FEQ_CHAIN_ROOM_SCHEMA,
      FEQ_CHAIN_ROOM_FIELDS, 2, -18, .2, .8, 6000, 1, 0, 0});
  const auto contains = [](const Graph& graph, const char* stage) {
    const auto& stages = graph.active_stages();
    return std::find(stages.begin(), stages.end(), stage) != stages.end();
  };
  // Protection changes Dimension's effective plan only.
  Graph protected_room(chain_with(values), kRate, 2, 128, nullptr, 0, &head);
  CHECK(contains(protected_room, "room"));
  CHECK(!contains(protected_room, "dimension"));
  CHECK(protected_room.low_latency());
  // A recorded room whose file is not there yet: the Room waits for it, and
  // the rest of the rack plays. The line itself used to be refused.
  auto recorded = values;
  recorded[recorded.size() - 8] = 3;
  Graph waiting(chain_with(recorded), kRate, 2, 128, nullptr, 0, &head);
  const auto& said = waiting.problems();
  CHECK(std::find(said.begin(), said.end(), "dsp-rack") == said.end());
  CHECK(waiting.low_latency());
  values.back() = 1;
  Graph bypassed(chain_with(values), kRate, 2, 128, nullptr, 0, &head);
  CHECK(!contains(bypassed, "room"));
  CHECK(contains(bypassed, "dimension"));
  CHECK(bypassed.latency_parts().rack.room == 0);
}

/**
 * THE SAME, WITH THE ROOM ON, WHICH IS WHERE IT IS AUDIBLE.
 *
 * Every other stage is one voice in a mix, so a stage that restarts loses an
 * effect for a moment. The room is not: every channel is folded through its
 * convolution, so the room IS the signal path and a handover that leaves it
 * cold is not a lost effect, it is silence.
 *
 * It happens in bursts. Measured in the engine's own log on a listener's
 * machine: one gesture wrote six different racks in eighty milliseconds, and
 * the engine built a chain for each — 504 builds in a day, the worst run 52
 * of them in 7.6 seconds. One hole is a click; a run of them is the sound
 * going away, which is how it was reported.
 */
void a_room_change_keeps_audio_in_flight() {
  std::printf("rack edits with the room on keep the sound going\n");
  const fluideq_engine::RoomHead head = flat_head();
  std::vector<double> values = reference_values();
  values[kRoomEnabled] = 1.0;
  auto running = std::make_unique<Graph>(chain_with(values), kRate, 2, 128,
                                         nullptr, 0, &head);
  // The room really is running: it costs the convolver's partition, and
  // without that this test would be measuring a chain with no room in it.
  CHECK(running->latency_frames() >= feq_convolver_latency());
  std::vector<std::vector<float>> warm(2, tone(1000.0, 0.5, kRate, 0));
  run_blocks(*running, warm, 128);
  CHECK(peak_db(warm[0], kRate - 128, kRate) > -30.0);
  for (uint32_t edit = 0; edit < 12; ++edit) {
    values[kMaximizerCeilingDb] = edit % 2 == 0 ? -6.0 : -3.0;
    auto next = std::make_unique<Graph>(chain_with(values), kRate, 2, 128,
                                        nullptr, 0, &head, false, running.get());
    next->request_state_transfer();
    // A rack value changed: a chain of its own, handed the running one's state.
    CHECK(!next->rack_is_shared_with(*running));
    next->adopt_state(running.get());
    std::vector<std::vector<float>> block(
        2, tone(1000.0, 0.5, 128, kRate + edit * 128));
    run_blocks(*next, block, 128);
    const double peak = peak_db(block[0], 0, 128);
    std::printf("       room edit %u: %.1f dBFS\n", edit, peak);
    CHECK(peak > -30.0);
    running = std::move(next);
  }
  // What one of those rebuilds costs, printed rather than asserted: it is
  // why the design can afford to answer a settings change with a whole new
  // graph. The room was the suspect for a listener's dropouts — a kernel set
  // per speaker, rebuilt inside audiodg.exe on every change in a folder that
  // saw 504 of them in a day — and the measurement cleared it: about a
  // millisecond, barely more than the same chain with the room off.
  {
    const Chain chain = chain_with(values);
    const auto started = std::chrono::steady_clock::now();
    constexpr int kBuilds = 10;
    for (int at = 0; at < kBuilds; ++at) {
      Graph timed(chain, kRate, 2, 128, nullptr, 0, &head);
      CHECK(timed.latency_frames() > 0);
    }
    const double ms = std::chrono::duration<double, std::milli>(
                          std::chrono::steady_clock::now() - started)
                          .count() /
                      kBuilds;
    std::printf("       one graph build with the room on: %.1f ms\n", ms);
    const auto bare = std::chrono::steady_clock::now();
    std::vector<double> without = values;
    without[kRoomEnabled] = 0.0;
    const Chain plain = chain_with(without);
    for (int at = 0; at < kBuilds; ++at) {
      Graph timed(plain, kRate, 2, 128);
      CHECK(!timed.is_passthrough());
    }
    std::printf("       one graph build with it off:      %.1f ms\n",
                std::chrono::duration<double, std::milli>(
                    std::chrono::steady_clock::now() - bare)
                        .count() /
                    kBuilds);
  }

  // POSITIVE CONTROL: a room that starts from nothing IS silent for its first
  // block, which is exactly what the handover above has to prevent.
  Graph cold(chain_with(values), kRate, 2, 128, nullptr, 0, &head);
  std::vector<std::vector<float>> control(2, tone(1000.0, 0.5, 128, 0));
  run_blocks(cold, control, 128);
  std::printf("       a cold room's first block: %.1f dBFS\n",
              peak_db(control[0], 0, 128));
  CHECK(peak_db(control[0], 0, 128) < -60.0);
}

void a_changed_rack_is_never_shared() {
  std::printf("a rack built from anything different is built fresh\n");
  std::vector<double> values = reference_values();
  values[kEqEnabled] = 1.0;
  values[kRoomEnabled] = 1.0;
  const fluideq_engine::RoomHead head = flat_head();
  const Chain before = chain_with(values);
  Graph running(before, kRate, 2, 480, nullptr, 0, &head);
  // POSITIVE CONTROL: the same everything is the same chain.
  Graph same(before, kRate, 2, 480, nullptr, 0, &head, false, &running);
  CHECK(same.rack_is_shared_with(running));
  CHECK(same.room_state() == running.room_state());

  std::vector<double> edited = values;
  edited[kMaximizerEnabled] = 1.0;  // One value in the rack itself.
  Graph rebuilt(chain_with(edited), kRate, 2, 480, nullptr, 0, &head, false, &running);
  CHECK(!rebuilt.rack_is_shared_with(running));

  // The same array at another rate builds other buffers and another kernel.
  Graph other_rate(before, 44100, 2, 480, nullptr, 0, &head, false, &running);
  CHECK(!other_rate.rack_is_shared_with(running));

  // `max_frames` sizes the chain's buffers: sharing across it would have
  // `feq_chain_process` write past buffers never sized for the block.
  Graph other_block_size(before, kRate, 2, 960, nullptr, 0, &head, false, &running);
  CHECK(!other_block_size.rack_is_shared_with(running));

  // Game mode asked for by the EQ side (the Games voicing) changes the rack
  // with every one of its values the same.
  Chain gaming = before;
  gaming.low_latency = true;
  Graph game_mode(gaming, kRate, 2, 480, nullptr, 0, &head, false, &running);
  CHECK(!game_mode.rack_is_shared_with(running));

  // And the room folds through the head: without one it is another rack.
  Graph headless(before, kRate, 2, 480, nullptr, 0, nullptr, false, &running);
  CHECK(!headless.rack_is_shared_with(running));
}

}  // namespace

int main() {
  std::printf("fluideq engine system-wide DSP rack\n");
  the_encoder_s_own_line_decodes();
  the_de_esser_reads_only_from_a_signed_line();
  a_header_only_or_broken_file_is_no_rack();
  room_payload_bound_is_shared_with_the_file_parser();
  denoise_runs_without_the_neural_runtime();
  a_live_output_without_voice_plays_its_rack();
  a_wrong_band_count_is_refused_and_the_eq_still_runs();
  switching_the_rack_off_is_not_a_failure();
  the_maximizer_holds_its_ceiling();
  the_rack_runs_before_the_eq();
  latency_includes_the_rack();
  the_knob_eq_and_dynamics_are_listed_when_on();
  final_guard_follows_the_rack_and_eq();
  linear_phase_latency_is_known_before_the_first_block();
  channels_beyond_two_pass_the_rack_by();
  the_channels_the_rack_skips_stay_in_step();
  a_rack_alone_is_not_a_pass_through();
  an_eq_only_edit_keeps_the_rack_running();
  a_changed_rack_is_never_shared();
  dsp_edits_keep_audio_in_flight();
  a_room_change_keeps_audio_in_flight();
  room_protection_is_reflected_in_the_control_stage_plan();
  the_whole_path_reports_its_delay_and_game_mode_shortens_it();
  return report();
}
