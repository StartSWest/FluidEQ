/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The frozen rack line of `dsp_chain_fixture.h` and the positions in it that
 * need nothing of the engine to name, apart from that header so a test of
 * the built DLL — which links none of the engine, on purpose — can write a
 * rack file from the same line every other engine test uses. How the line
 * is made, and why it is frozen from the real encoder, is said there.
 */
#ifndef FLUIDEQ_ENGINE_DSP_REFERENCE_LINE_H
#define FLUIDEQ_ENGINE_DSP_REFERENCE_LINE_H

#include <cstddef>

namespace fluideq_engine_test {

/** `DSP_DEFAULTS` with `exciter.enabled = 1` (`dsp_chain_fixture.h` says how). */
inline const char* const kReferenceLine =
    "1 1 1 0 0 0 0.45 0 0.35 700 0.3 1 77 0.3568123043805345 1.8 0.15 0.05 "
    "1 950 0.3 2 0.2 0.18 1 7700 0.23727782085891017 2.6 0.38 0.6 0 0 0 1 0 "
    "0 0 0 1 0 0 0 200 3000 -18 2 10 120 0 -18 2 10 120 0 -18 2 10 120 0 0 "
    "0.9 1.05 1.25 200 3000 0.25 0 0 -1 5 100 0 0 0 -14 -1 200 0 0 0 0 1 "
    "0.15 -6 -1 0.95 0 0 6 24 30 0 0.5 32 0 0 1 0 0 90 0 0 0 0.8 0 0 0 120 "
    "0.65 -0.3 0 80 0 1 0 1 4.2 0.55 1.8 0 0 1 1 -30 30 0 -100 100 -140 140 "
    "0 0 0 0 0 0 0 1 80 0 0.6 1.8 1.8 1.8 1.8 1.8 1.8 1.8 0 0 0 0 0 0 0 0 1 "
    "9 15 1 2 32 0 0.7 0 -24 1 0 50 0 1.4 0 -24 1 0 80 0 1.4 0 -24 1 0 125 "
    "0 1.4 0 -24 1 0 200 0 1.4 0 -24 1 0 315 0 1.4 0 -24 1 0 500 0 1.4 0 "
    "-24 1 0 800 0 1.4 0 -24 1 0 1250 0 1.4 0 -24 1 0 2000 0 1.4 0 -24 1 0 "
    "3150 0 1.4 0 -24 1 0 5000 0 1.4 0 -24 1 0 8000 0 1.4 0 -24 1 0 12500 0 "
    "1.4 0 -24 1 3 16000 0 0.7 0 -24 1 -1 -14";

// The rack's own power switch, first on the wire.
inline constexpr size_t kRackEnabled = 0;
inline constexpr size_t kExciterEnabled = 2;
inline constexpr size_t kMaximizerEnabled = 65;
inline constexpr size_t kMaximizerDriveDb = 66;
// The normalizer is appended after the bands: mode, ceiling, target, counted
// from the end. `['off', 'truePeak', 'loudness'].indexOf(mode)`.
inline constexpr size_t kNormalizerModeFromEnd = 3;

}  // namespace fluideq_engine_test

#endif  // FLUIDEQ_ENGINE_DSP_REFERENCE_LINE_H
