/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Racks with bands driven, as the app writes them, for
 * `band_drive_line_test.cpp`.
 *
 * Produced by the one encoder there is — `encodeChainSettings` and
 * `appendPresetTone` in `src/common/dsp/chainWire.ts` — for the reason
 * `dsp_chain_fixture.h` gives: a layout the two sides disagree about does
 * not fail loudly. Regenerate with a script printing the defaults with three
 * bands driven, each by an amount no other has — band 3 at 0.35, band 7 at
 * 0.6, band 14 at 1 — the same with a 3150 Hz +2.8 dB bell at Q 1.4
 * appended, and that with game mode and the knob EQ (on, texture 0.4) as
 * well. `dspBandDrive.test.ts` reads this header and writes the three lines
 * again from the same settings.
 */
#ifndef FLUIDEQ_ENGINE_BAND_DRIVE_LINE_FIXTURE_H
#define FLUIDEQ_ENGINE_BAND_DRIVE_LINE_FIXTURE_H

namespace fluideq_engine_test {

/** Three bands driven, after a game word written off. */
inline const char* const kBandDriveAloneLine =
    "1 0 0 0 0 0 0.45 0 0.35 700 0.3 1 77 0.3568123043805345 1.8 0.15 0.05 1 950 0.3 "
    "2 0.2 0.18 1 7700 0.23727782085891017 2.6 0.38 0.6 0 0 0 1 0 0 0 0 1 0 0 0 0 0 "
    "0.35 4500 11000 3 0.67 0 1 60 1 0.85 4207 12 1 0 0 0 0.9 1.05 1.25 200 3000 "
    "0.25 0 0 -1 5 100 0 0 0 -14 -1 200 0 0 0 0 1 0.7 -6 -1 0.95 0 0 6 24 30 0 0.5 "
    "32 0 0 1 0 0 90 0 0 0 0.8 0 0 0 120 0.65 -0.3 0 80 0 1 0 1 4.2 0.55 1.8 0 0 1 1 "
    "-30 30 0 -100 100 -140 140 0 0 0 0 0 0 0 1 80 0 0.6 1.8 1.8 1.8 1.8 1.8 1.8 1.8 "
    "0 0 0 0 0 0 0 0 1 9 15 1 2 32 0 0.7 0 -24 1 0 50 0 2.23 0 -24 1 0 80 0 2.23 0 "
    "-24 1 0 125 0 2.23 0 -24 1 0 200 0 2.23 0 -24 1 0 315 0 2.23 0 -24 1 0 500 0 "
    "2.23 0 -24 1 0 800 0 2.23 0 -24 1 0 1250 0 2.23 0 -24 1 0 2000 0 2.23 0 -24 1 0 "
    "3150 0 2.23 0 -24 1 0 5000 0 2.23 0 -24 1 0 8000 0 2.23 0 -24 1 0 12500 0 2.23 "
    "0 -24 1 3 16000 0 0.7 0 -24 0 -1 -14 0 1146243414 1 15 0 0 0.35 0 0 0 0.6 0 0 0 "
    "0 0 0 1 0";

/** The same with a curve after it. */
inline const char* const kBandDriveToneLine =
    "1 0 0 0 0 0 0.45 0 0.35 700 0.3 1 77 0.3568123043805345 1.8 0.15 0.05 1 950 0.3 "
    "2 0.2 0.18 1 7700 0.23727782085891017 2.6 0.38 0.6 0 0 0 1 0 0 0 0 1 0 0 0 0 0 "
    "0.35 4500 11000 3 0.67 0 1 60 1 0.85 4207 12 1 0 0 0 0.9 1.05 1.25 200 3000 "
    "0.25 0 0 -1 5 100 0 0 0 -14 -1 200 0 0 0 0 1 0.7 -6 -1 0.95 0 0 6 24 30 0 0.5 "
    "32 0 0 1 0 0 90 0 0 0 0.8 0 0 0 120 0.65 -0.3 0 80 0 1 0 1 4.2 0.55 1.8 0 0 1 1 "
    "-30 30 0 -100 100 -140 140 0 0 0 0 0 0 0 1 80 0 0.6 1.8 1.8 1.8 1.8 1.8 1.8 1.8 "
    "0 0 0 0 0 0 0 0 1 9 15 1 2 32 0 0.7 0 -24 1 0 50 0 2.23 0 -24 1 0 80 0 2.23 0 "
    "-24 1 0 125 0 2.23 0 -24 1 0 200 0 2.23 0 -24 1 0 315 0 2.23 0 -24 1 0 500 0 "
    "2.23 0 -24 1 0 800 0 2.23 0 -24 1 0 1250 0 2.23 0 -24 1 0 2000 0 2.23 0 -24 1 0 "
    "3150 0 2.23 0 -24 1 0 5000 0 2.23 0 -24 1 0 8000 0 2.23 0 -24 1 0 12500 0 2.23 "
    "0 -24 1 3 16000 0 0.7 0 -24 0 -1 -14 0 1146243414 1 15 0 0 0.35 0 0 0 0.6 0 0 0 "
    "0 0 0 1 0 1414483525 1 1 1 0 3150 2.8 1.4";

/** Game mode and the knob EQ before it, the curve after it. */
inline const char* const kBandDriveAfterKnobEqLine =
    "1 0 0 0 0 0 0.45 0 0.35 700 0.3 1 77 0.3568123043805345 1.8 0.15 0.05 1 950 0.3 "
    "2 0.2 0.18 1 7700 0.23727782085891017 2.6 0.38 0.6 0 0 0 1 0 0 0 0 1 0 0 0 0 0 "
    "0.35 4500 11000 3 0.67 0 1 60 1 0.85 4207 12 1 0 0 0 0.9 1.05 1.25 200 3000 "
    "0.25 0 0 -1 5 100 0 0 0 -14 -1 200 0 0 0 0 1 0.7 -6 -1 0.95 0 0 6 24 30 0 0.5 "
    "32 0 0 1 0 0 90 0 0 0 0.8 0 0 0 120 0.65 -0.3 0 80 0 1 0 1 4.2 0.55 1.8 0 0 1 1 "
    "-30 30 0 -100 100 -140 140 0 0 0 0 0 0 0 1 80 0 0.6 1.8 1.8 1.8 1.8 1.8 1.8 1.8 "
    "0 0 0 0 0 0 0 0 1 9 15 1 2 32 0 0.7 0 -24 1 0 50 0 2.23 0 -24 1 0 80 0 2.23 0 "
    "-24 1 0 125 0 2.23 0 -24 1 0 200 0 2.23 0 -24 1 0 315 0 2.23 0 -24 1 0 500 0 "
    "2.23 0 -24 1 0 800 0 2.23 0 -24 1 0 1250 0 2.23 0 -24 1 0 2000 0 2.23 0 -24 1 0 "
    "3150 0 2.23 0 -24 1 0 5000 0 2.23 0 -24 1 0 8000 0 2.23 0 -24 1 0 12500 0 2.23 "
    "0 -24 1 3 16000 0 0.7 0 -24 0 -1 -14 1 1263423298 2 13 1 0 0 80 0.2 0 1000 0.5 "
    "0 9000 0.2 0.4 0 1146243414 1 15 0 0 0.35 0 0 0 0.6 0 0 0 0 0 0 1 0 1414483525 "
    "1 1 1 0 3150 2.8 1.4";

}  // namespace fluideq_engine_test

#endif  // FLUIDEQ_ENGINE_BAND_DRIVE_LINE_FIXTURE_H
