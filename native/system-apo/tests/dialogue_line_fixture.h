/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Racks with Dialogue on, as the app writes them, for
 * `dialogue_line_test.cpp`.
 *
 * Produced by the one encoder there is — `encodeChainSettings` and
 * `appendPresetTone` in `src/common/dsp/chainWire.ts` — for the reason
 * `dsp_chain_fixture.h` gives: a layout the two sides disagree about does
 * not fail loudly. Each value is one no other field carries, so a field read
 * from the wrong place cannot match: the defaults with Dialogue on, isolated
 * and with the voice model (a 1 where a 0 would prove nothing), Clarity 0.37
 * and Guard 0.83; the same with a 3150 Hz +2.8 dB bell at Q 1.4 appended;
 * and that with game mode, Dynamics (its defaults, mix 0.75) and the knob EQ
 * (bass +4.5 dB at 90 Hz, focus 0.3; mid -2.5 dB at 1800 Hz, focus 0.65;
 * treble +3.5 dB at 9500 Hz, focus 0.15; texture 0.4, Tape) on as well.
 * `dspDialogue.test.ts` reads this header and writes the three lines again
 * from the same settings.
 */
#ifndef FLUIDEQ_ENGINE_DIALOGUE_LINE_FIXTURE_H
#define FLUIDEQ_ENGINE_DIALOGUE_LINE_FIXTURE_H

namespace fluideq_engine_test {

/** Dialogue alone, after a game word written off. */
inline const char* const kDialogueAloneLine =
    "1 0 0 0 0 0 0.45 0 0.35 700 0.3 1 77 0.3568123043805345 1.8 0.15 0.05 1 950 0.3 2 "
    "0.2 0.18 1 7700 0.23727782085891017 2.6 0.38 0.6 0 0 0 1 0 0 0 0 1 0 0 0 0 0 0.35 "
    "4500 11000 3 0.67 0 1 60 1 0.85 4207 12 1 0 0 0 0.9 1.05 1.25 200 3000 0.25 0 0 "
    "-1 5 100 0 0 0 -14 -1 200 0 0 0 0 1 0.7 -6 -1 0.95 0 0 6 24 30 0 0.5 32 0 0 1 0 0 "
    "90 0 0 0 0.8 0 0 0 120 0.65 -0.3 0 80 0 1 0 1 4.2 0.55 1.8 0 0 1 1 -30 30 0 -100 "
    "100 -140 140 0 0 0 0 0 0 0 1 80 0 0.6 1.8 1.8 1.8 1.8 1.8 1.8 1.8 0 0 0 0 0 0 0 0 "
    "1 9 15 1 2 32 0 0.7 0 -24 1 0 50 0 2.23 0 -24 1 0 80 0 2.23 0 -24 1 0 125 0 2.23 "
    "0 -24 1 0 200 0 2.23 0 -24 1 0 315 0 2.23 0 -24 1 0 500 0 2.23 0 -24 1 0 800 0 "
    "2.23 0 -24 1 0 1250 0 2.23 0 -24 1 0 2000 0 2.23 0 -24 1 0 3150 0 2.23 0 -24 1 0 "
    "5000 0 2.23 0 -24 1 0 8000 0 2.23 0 -24 1 0 12500 0 2.23 0 -24 1 3 16000 0 0.7 0 "
    "-24 0 -1 -14 0 1145651532 1 5 1 1 0.37 0.83 1";

/** The same with the preset curve after it. */
inline const char* const kDialogueToneLine =
    "1 0 0 0 0 0 0.45 0 0.35 700 0.3 1 77 0.3568123043805345 1.8 0.15 0.05 1 950 0.3 2 "
    "0.2 0.18 1 7700 0.23727782085891017 2.6 0.38 0.6 0 0 0 1 0 0 0 0 1 0 0 0 0 0 0.35 "
    "4500 11000 3 0.67 0 1 60 1 0.85 4207 12 1 0 0 0 0.9 1.05 1.25 200 3000 0.25 0 0 "
    "-1 5 100 0 0 0 -14 -1 200 0 0 0 0 1 0.7 -6 -1 0.95 0 0 6 24 30 0 0.5 32 0 0 1 0 0 "
    "90 0 0 0 0.8 0 0 0 120 0.65 -0.3 0 80 0 1 0 1 4.2 0.55 1.8 0 0 1 1 -30 30 0 -100 "
    "100 -140 140 0 0 0 0 0 0 0 1 80 0 0.6 1.8 1.8 1.8 1.8 1.8 1.8 1.8 0 0 0 0 0 0 0 0 "
    "1 9 15 1 2 32 0 0.7 0 -24 1 0 50 0 2.23 0 -24 1 0 80 0 2.23 0 -24 1 0 125 0 2.23 "
    "0 -24 1 0 200 0 2.23 0 -24 1 0 315 0 2.23 0 -24 1 0 500 0 2.23 0 -24 1 0 800 0 "
    "2.23 0 -24 1 0 1250 0 2.23 0 -24 1 0 2000 0 2.23 0 -24 1 0 3150 0 2.23 0 -24 1 0 "
    "5000 0 2.23 0 -24 1 0 8000 0 2.23 0 -24 1 0 12500 0 2.23 0 -24 1 3 16000 0 0.7 0 "
    "-24 0 -1 -14 0 1145651532 1 5 1 1 0.37 0.83 1 1414483525 1 1 1 0 3150 2.8 1.4";

/** After Dynamics and the knob EQ, game mode on, with the curve after it. */
inline const char* const kDialogueAfterKnobEqLine =
    "1 0 0 0 0 0 0.45 0 0.35 700 0.3 1 77 0.3568123043805345 1.8 0.15 0.05 1 950 0.3 2 "
    "0.2 0.18 1 7700 0.23727782085891017 2.6 0.38 0.6 0 0 0 1 0 0 0 0 1 0 0 0 0 0 0.35 "
    "4500 11000 3 0.67 0 1 60 1 0.85 4207 12 1 0 0 0 0.9 1.05 1.25 200 3000 0.25 0 0 "
    "-1 5 100 0 0 0 -14 -1 200 0 0 0 0 1 0.7 -6 -1 0.95 0 0 6 24 30 0 0.5 32 0 0 1 0 0 "
    "90 0 0 0 0.8 0 0 0 120 0.65 -0.3 0 80 0 1 0 1 4.2 0.55 1.8 0 0 1 1 -30 30 0 -100 "
    "100 -140 140 0 0 0 0 0 0 0 1 80 0 0.6 1.8 1.8 1.8 1.8 1.8 1.8 1.8 0 0 0 0 0 0 0 0 "
    "1 9 15 1 2 32 0 0.7 0 -24 1 0 50 0 2.23 0 -24 1 0 80 0 2.23 0 -24 1 0 125 0 2.23 "
    "0 -24 1 0 200 0 2.23 0 -24 1 0 315 0 2.23 0 -24 1 0 500 0 2.23 0 -24 1 0 800 0 "
    "2.23 0 -24 1 0 1250 0 2.23 0 -24 1 0 2000 0 2.23 0 -24 1 0 3150 0 2.23 0 -24 1 0 "
    "5000 0 2.23 0 -24 1 0 8000 0 2.23 0 -24 1 0 12500 0 2.23 0 -24 1 3 16000 0 0.7 0 "
    "-24 0 -1 -14 1 1146703425 1 20 1 -40 1 0 -20 1 -40 1 0 -20 1 -40 1 0 -20 1 10 200 "
    "0.75 0 1263423298 2 13 1 0 4.5 90 0.3 -2.5 1800 0.65 3.5 9500 0.15 0.4 1 "
    "1145651532 1 5 1 1 0.37 0.83 1 1414483525 1 1 1 0 3150 2.8 1.4";

}  // namespace fluideq_engine_test

#endif  // FLUIDEQ_ENGINE_DIALOGUE_LINE_FIXTURE_H
