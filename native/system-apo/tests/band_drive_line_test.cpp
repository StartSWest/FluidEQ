/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Each band's Saturation on the rack's line, read by the engine from lines
 * the app's own encoder wrote (`band_drive_line_fixture.h`). Every band's
 * amount lands on that band, with a curve after it and the knob EQ before
 * it; a line from before it drives no band; and a trailer this engine does
 * not know is refused whole, so the rack that was playing goes on playing.
 */

#include "../src/dsp_chain.h"

#include <cstdio>
#include <vector>

#include "band_drive_line_fixture.h"
#include "dsp_chain_fixture.h"
#include "fluideq/chain.h"
#include "fluideq_engine/config.h"
#include "graph_test_support.h"

using fluideq_engine::decode_dsp_chain;
using fluideq_engine::parse_dsp_values;
using fluideq_engine_test::dsp_file;
using fluideq_engine_test::kBandDriveAfterKnobEqLine;
using fluideq_engine_test::kBandDriveAloneLine;
using fluideq_engine_test::kBandDriveToneLine;
using fluideq_engine_test::reference_values;
using fluideq_engine_test::report;

namespace {

std::vector<double> values_of(const char* line) {
  return parse_dsp_values(dsp_file(line));
}

size_t band_drive_at(const std::vector<double>& values) {
  for (size_t at = 0; at < values.size(); ++at) {
    if (values[at] == FEQ_CHAIN_BAND_DRIVE_TAG) return at;
  }
  return values.size();
}

/** Bands 3, 7 and 14 at amounts no other band has; every other at none. */
bool is_the_driven_one(const FeqChainEqSettings& eq) {
  if (eq.band_count != 15) return false;
  for (uint32_t band = 0; band < eq.band_count; ++band) {
    const double want = band == 2 ? 0.35 : band == 6 ? 0.6 : band == 13 ? 1.0 : 0.0;
    if (eq.bands[band].drive != want) return false;
  }
  return true;
}

void every_amount_lands_on_its_band() {
  std::printf("every band's amount lands on that band\n");
  FeqChainSettings settings = {};
  CHECK(decode_dsp_chain(values_of(kBandDriveAloneLine), &settings));
  CHECK(is_the_driven_one(settings.eq));
  // The game word before it was written off, and is read so.
  CHECK(settings.low_latency == 0);
  CHECK(settings.knob_eq.enabled == 0);
  CHECK(settings.tone.band_count == 0);
}

void a_curve_after_it_is_read_too() {
  std::printf("a curve after it is read too\n");
  FeqChainSettings settings = {};
  CHECK(decode_dsp_chain(values_of(kBandDriveToneLine), &settings));
  CHECK(is_the_driven_one(settings.eq));
  CHECK(settings.tone.band_count == 1);
  CHECK(settings.tone.bands[0].frequency == 3150);
}

void it_stands_after_the_knob_eq() {
  std::printf("it stands after the knob EQ, with game mode on\n");
  FeqChainSettings settings = {};
  CHECK(decode_dsp_chain(values_of(kBandDriveAfterKnobEqLine), &settings));
  CHECK(settings.low_latency == 1);
  CHECK(settings.knob_eq.enabled == 1 && settings.knob_eq.texture == 0.4);
  CHECK(is_the_driven_one(settings.eq));
  CHECK(settings.tone.band_count == 1);
}

void a_line_from_before_drives_no_band() {
  std::printf("a line from before it drives no band\n");
  FeqChainSettings settings = {};
  // Every band's word set first, so a decoder leaving it alone shows.
  for (FeqChainEqBand& band : settings.eq.bands) band.drive = 0.77;
  CHECK(decode_dsp_chain(reference_values(), &settings));
  for (uint32_t band = 0; band < settings.eq.band_count; ++band) {
    CHECK(settings.eq.bands[band].drive == 0.0);
  }
}

void a_trailer_it_does_not_know_is_refused() {
  std::printf("a Saturation this engine does not know is refused whole\n");
  const std::vector<double> good = values_of(kBandDriveToneLine);
  const size_t at = band_drive_at(good);
  FeqChainSettings settings = {};
  CHECK(at < good.size());
  CHECK(decode_dsp_chain(good, &settings));  // control

  const auto refused = [&](std::vector<double> line, const char* what) {
    FeqChainSettings untouched = {};
    untouched.eq.bands[2].drive = 0.123;
    const bool read = decode_dsp_chain(line, &untouched);
    std::printf("  %s: %s\n", what, read ? "read" : "refused");
    CHECK(!read && untouched.eq.bands[2].drive == 0.123);
  };
  std::vector<double> line = good;
  line[at + 1] = 2;
  refused(line, "a schema it does not know");
  line = good;
  line[at + 2] = 14;
  refused(line, "a band count that is not the line's");
  line = good;
  line[at + 3 + 6] = 1.01;
  refused(line, "an amount past all");
  line = good;
  line[at + 3 + 2] = -0.01;
  refused(line, "an amount under none");
  line = good;
  line.erase(line.begin() + static_cast<std::ptrdiff_t>(at),
             line.begin() + static_cast<std::ptrdiff_t>(at + 3 + 15));
  const std::vector<double> trailer(
      good.begin() + static_cast<std::ptrdiff_t>(at),
      good.begin() + static_cast<std::ptrdiff_t>(at + 3 + 15));
  line.insert(line.end(), trailer.begin(), trailer.end());
  refused(line, "the trailer after the curve");
  line = good;
  line.resize(at + 3 + 14);
  refused(line, "a trailer cut short");
}

}  // namespace

int main() {
  std::printf("Each band's Saturation on the rack's line\n");
  every_amount_lands_on_its_band();
  a_curve_after_it_is_read_too();
  it_stands_after_the_knob_eq();
  a_line_from_before_drives_no_band();
  a_trailer_it_does_not_know_is_refused();
  return report();
}
