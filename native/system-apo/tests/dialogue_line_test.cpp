/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Dialogue's trailer on the rack's line, read by the engine from lines the
 * app's own encoder wrote (`dialogue_line_fixture.h`). Every value lands
 * where the engine reads it, with a curve after it and the knob EQ and
 * Dynamics before it; a line from before the stage has it off; and a
 * Dialogue this engine does not know is refused whole, so the rack that was
 * playing goes on playing.
 */

#include "../src/dsp_chain.h"

#include <cstdio>
#include <vector>

#include "dialogue_line_fixture.h"
#include "dsp_chain_fixture.h"
#include "fluideq/chain.h"
#include "fluideq_engine/config.h"
#include "graph_test_support.h"

using fluideq_engine::decode_dsp_chain;
using fluideq_engine::parse_dsp_values;
using fluideq_engine_test::dsp_file;
using fluideq_engine_test::kDialogueAfterKnobEqLine;
using fluideq_engine_test::kDialogueAloneLine;
using fluideq_engine_test::kDialogueToneLine;
using fluideq_engine_test::reference_values;
using fluideq_engine_test::report;

namespace {

std::vector<double> values_of(const char* line) {
  return parse_dsp_values(dsp_file(line));
}

size_t dialogue_at(const std::vector<double>& values) {
  for (size_t at = 0; at < values.size(); ++at) {
    if (values[at] == FEQ_CHAIN_DIALOGUE_TAG) return at;
  }
  return values.size();
}

bool is_the_tuned_one(const FeqDialogueSettings& dialogue) {
  return dialogue.enabled == 1 && dialogue.isolate == 1 &&
         dialogue.clarity == 0.37 && dialogue.guard == 0.83 && dialogue.ai == 1;
}

void every_value_lands_where_it_belongs() {
  std::printf("every dial lands where the engine reads it\n");
  FeqChainSettings settings = {};
  CHECK(decode_dsp_chain(values_of(kDialogueAloneLine), &settings));
  CHECK(is_the_tuned_one(settings.dialogue));
  // The game word before it was written off, and is read so.
  CHECK(settings.low_latency == 0);
  CHECK(settings.knob_eq.enabled == 0);
  CHECK(settings.tone.band_count == 0);
}

void a_curve_after_it_is_read_too() {
  std::printf("a curve after Dialogue is read too\n");
  FeqChainSettings settings = {};
  CHECK(decode_dsp_chain(values_of(kDialogueToneLine), &settings));
  CHECK(is_the_tuned_one(settings.dialogue));
  CHECK(settings.tone.band_count == 1);
  CHECK(settings.tone.bands[0].frequency == 3150);
}

void it_stands_after_the_knob_eq() {
  std::printf("it stands after Dynamics and the knob EQ, with game mode on\n");
  FeqChainSettings settings = {};
  CHECK(decode_dsp_chain(values_of(kDialogueAfterKnobEqLine), &settings));
  CHECK(settings.low_latency == 1);
  CHECK(settings.compander.enabled == 1 && settings.compander.mix == 0.75);
  CHECK(settings.knob_eq.enabled == 1 && settings.knob_eq.texture == 0.4);
  CHECK(is_the_tuned_one(settings.dialogue));
  CHECK(settings.tone.band_count == 1);
}

void a_line_from_before_has_it_off() {
  std::printf("a line from before the stage has it off\n");
  FeqChainSettings settings = {};
  CHECK(decode_dsp_chain(reference_values(), &settings));
  CHECK(settings.dialogue.enabled == 0);
  CHECK(settings.dialogue.isolate == 0);
  CHECK(settings.dialogue.ai == 0);
}

void a_dialogue_it_does_not_know_is_refused() {
  std::printf("a Dialogue this engine does not know is refused whole\n");
  const std::vector<double> good = values_of(kDialogueToneLine);
  const size_t at = dialogue_at(good);
  FeqChainSettings settings = {};
  CHECK(at < good.size());
  CHECK(decode_dsp_chain(good, &settings));  // control

  const auto refused = [&](std::vector<double> line, const char* what) {
    FeqChainSettings untouched = {};
    untouched.dialogue.clarity = 0.123;
    const bool read = decode_dsp_chain(line, &untouched);
    std::printf("  %s: %s\n", what, read ? "read" : "refused");
    CHECK(!read && untouched.dialogue.clarity == 0.123);
  };
  std::vector<double> line = good;
  line[at + 1] = 2;
  refused(line, "a schema it does not know");
  line = good;
  line[at + 2] = 4;
  refused(line, "a field count it does not know");
  line = good;
  line[at + 3] = 2;
  refused(line, "a switch that is not a flag");
  line = good;
  line[at + 4] = 0.5;
  refused(line, "an Isolate that is not a flag");
  line = good;
  line[at + 5] = 1.01;
  refused(line, "a Clarity past one");
  line = good;
  line[at + 6] = -0.01;
  refused(line, "a Guard under none");
  line = good;
  line[at + 7] = 3;
  refused(line, "a model switch that is not a flag");
  line = good;
  line.erase(line.begin() + at, line.begin() + at + FEQ_CHAIN_DIALOGUE_TRAILER);
  const std::vector<double> trailer(
      good.begin() + at, good.begin() + at + FEQ_CHAIN_DIALOGUE_TRAILER);
  line.insert(line.end(), trailer.begin(), trailer.end());
  refused(line, "the trailer after the curve");
  line = good;
  line.resize(at + FEQ_CHAIN_DIALOGUE_TRAILER - 1);
  refused(line, "a trailer cut short");
}

}  // namespace

int main() {
  std::printf("Dialogue on the rack's line\n");
  every_value_lands_where_it_belongs();
  a_curve_after_it_is_read_too();
  it_stands_after_the_knob_eq();
  a_line_from_before_has_it_off();
  a_dialogue_it_does_not_know_is_refused();
  return report();
}
