/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The knob EQ's trailer on the rack's line, read by the engine from lines
 * the app's own encoder wrote (`knob_eq_line_fixture.h`). Every range's
 * three values land where the engine reads them, with a curve after it and
 * Dynamics before it; a line from before the stage has it off; and a knob EQ
 * this engine does not know is refused whole, so the rack that was playing
 * goes on playing.
 */

#include "../src/dsp_chain.h"

#include <cstdio>
#include <vector>

#include "dsp_chain_fixture.h"
#include "fluideq/chain.h"
#include "fluideq_engine/config.h"
#include "graph_test_support.h"
#include "knob_eq_line_fixture.h"

using fluideq_engine::decode_dsp_chain;
using fluideq_engine::parse_dsp_values;
using fluideq_engine_test::dsp_file;
using fluideq_engine_test::kKnobEqAfterDynamicsLine;
using fluideq_engine_test::kKnobEqAloneLine;
using fluideq_engine_test::kKnobEqToneLine;
using fluideq_engine_test::reference_values;
using fluideq_engine_test::report;

namespace {

std::vector<double> values_of(const char* line) {
  return parse_dsp_values(dsp_file(line));
}

size_t knob_eq_at(const std::vector<double>& values) {
  for (size_t at = 0; at < values.size(); ++at) {
    if (values[at] == FEQ_CHAIN_KNOB_EQ_TAG) return at;
  }
  return values.size();
}

bool band_is(const FeqKnobEqBand& band, double gain, double hz, double focus) {
  return band.gain_db == gain && band.frequency_hz == hz && band.focus == focus;
}

bool is_the_tuned_one(const FeqKnobEqSettings& knob_eq) {
  return knob_eq.enabled == 1 && knob_eq.isolate == 1 &&
         band_is(knob_eq.bands[0], 4.5, 90, 0.3) &&
         band_is(knob_eq.bands[1], -2.5, 1800, 0.65) &&
         band_is(knob_eq.bands[2], 3.5, 9500, 0.15) && knob_eq.texture == 0.4 &&
         knob_eq.voice == FEQ_KNOB_EQ_TAPE;
}

void every_value_lands_where_it_belongs() {
  std::printf("every knob lands where the engine reads it\n");
  FeqChainSettings settings = {};
  CHECK(decode_dsp_chain(values_of(kKnobEqAloneLine), &settings));
  CHECK(is_the_tuned_one(settings.knob_eq));
  // The game word before it was written off, and is read so.
  CHECK(settings.low_latency == 0);
  CHECK(settings.compander.enabled == 0);
  CHECK(settings.tone.band_count == 0);
}

void a_curve_after_it_is_read_too() {
  std::printf("a curve after the knob EQ is read too\n");
  FeqChainSettings settings = {};
  CHECK(decode_dsp_chain(values_of(kKnobEqToneLine), &settings));
  CHECK(is_the_tuned_one(settings.knob_eq));
  CHECK(settings.tone.band_count == 1);
  CHECK(settings.tone.bands[0].frequency == 3150);
}

void it_stands_after_dynamics() {
  std::printf("it stands after Dynamics, with game mode on\n");
  FeqChainSettings settings = {};
  CHECK(decode_dsp_chain(values_of(kKnobEqAfterDynamicsLine), &settings));
  CHECK(settings.low_latency == 1);
  CHECK(settings.compander.enabled == 1 && settings.compander.mix == 0.75);
  CHECK(is_the_tuned_one(settings.knob_eq));
  CHECK(settings.tone.band_count == 1);
}

void a_line_from_before_has_it_off() {
  std::printf("a line from before the stage has it off\n");
  FeqChainSettings settings = {};
  CHECK(decode_dsp_chain(reference_values(), &settings));
  CHECK(settings.knob_eq.enabled == 0);
  CHECK(settings.knob_eq.isolate == 0);
  CHECK(settings.knob_eq.bands[1].gain_db == 0);
  CHECK(settings.knob_eq.texture == 0);
}

void a_knob_eq_it_does_not_know_is_refused() {
  std::printf("a knob EQ this engine does not know is refused whole\n");
  const std::vector<double> good = values_of(kKnobEqToneLine);
  const size_t at = knob_eq_at(good);
  FeqChainSettings settings = {};
  CHECK(at < good.size());
  CHECK(decode_dsp_chain(good, &settings));  // control

  const auto refused = [&](std::vector<double> line, const char* what) {
    FeqChainSettings untouched = {};
    untouched.knob_eq.texture = 0.123;
    const bool read = decode_dsp_chain(line, &untouched);
    std::printf("  %s: %s\n", what, read ? "read" : "refused");
    CHECK(!read && untouched.knob_eq.texture == 0.123);
  };
  std::vector<double> line = good;
  line[at + 1] = 3;
  refused(line, "a schema it does not know");
  line = good;
  line[at + 1] = 1;
  refused(line, "schema 1, which had no Isolate and was in no release");
  line = good;
  line[at + 2] = 12;
  refused(line, "a field count it does not know");
  line = good;
  line[at + 3] = 2;
  refused(line, "a switch that is not a flag");
  line = good;
  line[at + 4] = 0.5;
  refused(line, "an Isolate that is not a flag");
  line = good;
  line[at + 5] = 12.5;
  refused(line, "a bass gain past twelve");
  line = good;
  line[at + 6] = 301;
  refused(line, "a bass frequency past its sweep");
  line = good;
  line[at + 9] = 199;
  refused(line, "a mid frequency under its sweep");
  line = good;
  line[at + 12] = 1999;
  refused(line, "a treble frequency under its sweep");
  line = good;
  line[at + 13] = 1.1;
  refused(line, "a focus past one");
  line = good;
  line[at + 14] = -0.1;
  refused(line, "a texture under none");
  line = good;
  line[at + 15] = FEQ_KNOB_EQ_VOICES;
  refused(line, "a voice it does not have");
  line = good;
  line[at + 15] = 1.5;
  refused(line, "a voice that is not a whole number");
  line = good;
  line.erase(line.begin() + at, line.begin() + at + FEQ_CHAIN_KNOB_EQ_TRAILER);
  const std::vector<double> trailer(
      good.begin() + at, good.begin() + at + FEQ_CHAIN_KNOB_EQ_TRAILER);
  line.insert(line.end(), trailer.begin(), trailer.end());
  refused(line, "the trailer after the curve");
  line = good;
  line.resize(at + FEQ_CHAIN_KNOB_EQ_TRAILER - 1);
  refused(line, "a trailer cut short");
}

}  // namespace

int main() {
  std::printf("The knob EQ on the rack's line\n");
  every_value_lands_where_it_belongs();
  a_curve_after_it_is_read_too();
  it_stands_after_dynamics();
  a_line_from_before_has_it_off();
  a_knob_eq_it_does_not_know_is_refused();
  return report();
}
