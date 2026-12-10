/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A rack file as the app writes it, for every engine test that needs a rack.
 *
 * The reference line below was produced by the ONE encoder there is —
 * `encodeChainSettings` in `src/common/dsp/chainWire.ts` — rather than
 * hand-written here, because a layout the two sides disagree about does not
 * fail: it decodes a Q as a threshold and still sounds like music. A line
 * frozen from the real encoder is the only thing that can catch that, and
 * `dsp_chain_test.cpp` is where it is checked.
 *
 * Regenerate it, from the repository root, with:
 *
 *   pnpm exec cross-env TS_NODE_TRANSPILE_ONLY=true ts-node gen-chain-line.ts
 *
 * where `gen-chain-line.ts` is:
 *
 *   import { encodeChainSettings } from './src/common/dsp/chainWire';
 *   import { DSP_DEFAULTS } from './src/common/dsp/chain';
 *   const s = JSON.parse(JSON.stringify(DSP_DEFAULTS));
 *   s.exciter.enabled = true;
 *   console.log(encodeChainSettings(s, { outputSafetyEnabled: true })
 *     .join(' '));
 */
#ifndef FLUIDEQ_ENGINE_DSP_CHAIN_FIXTURE_H
#define FLUIDEQ_ENGINE_DSP_CHAIN_FIXTURE_H

#include <cstddef>
#include <cstdio>
#include <string>
#include <vector>

#include "fluideq/chain.h"
#include "fluideq_engine/config.h"
#include "dsp_reference_line.h"
#include "graph_test_support.h"

namespace fluideq_engine_test {

// The reference line itself is in `dsp_reference_line.h`, with the positions
// that need nothing of the engine to name.
//
// Positions in that array, counted off `encodeChainSettings`. Named rather
// than spelled inline because every one of them is a place a reader has to be
// able to check against the encoder: the wire is a flat list, so an index is
// the only name a field has.
inline constexpr size_t kEqEnabled = 29;
// `EQ_PHASE_MODES.indexOf(phase)`: 0 is minimum, 1 is linear.
inline constexpr size_t kEqPhase = 34;
inline constexpr size_t kMaximizerCeilingDb = 67;
inline constexpr size_t kMaximizerLookAheadMs = 68;
inline constexpr size_t kDenoiseEnabled = 77;
// The room's switch, first of its forty-two scalars, which sit just
// before the surround switch.
inline constexpr size_t kRoomEnabled = FEQ_CHAIN_PARAM_LEAD - 45;
// The rack's surround switch, the last scalar before the band count.
inline constexpr size_t kSurroundAllChannels = FEQ_CHAIN_PARAM_LEAD - 3;
// `CHAIN_PARAM_LEAD - 1`, which both sides read the tail's length from.
inline constexpr size_t kBandCount = FEQ_CHAIN_PARAM_LEAD - 1;

inline const std::wstring kConfigDir = L"C:\\cfg";
inline const std::wstring kDspPath = L"C:\\cfg\\fluideq-dsp-aaaaaaaa-1111-2222-3333-444455556666.txt";
inline const std::wstring kConfigPath = L"C:\\cfg\\config.txt";

/** The file the app writes: a `#` header line, the numbers, CRLF endings. */
inline std::string dsp_file(const std::string& numbers) {
  return "# FluidEQ Engine DSP chain v1\r\n" + numbers + "\r\n";
}

/** The reference array, ready to be edited one index at a time. */
inline std::vector<double> reference_values() {
  return fluideq_engine::parse_dsp_values(dsp_file(kReferenceLine));
}

inline std::string join(const std::vector<double>& values) {
  std::string out;
  char text[40] = {};
  for (const double value : values) {
    if (!out.empty()) {
      out.push_back(' ');
    }
    const int written = std::snprintf(text, sizeof(text), "%.17g", value);
    out.append(text, written > 0 ? static_cast<size_t>(written) : 0);
  }
  return out;
}

/** A chain resolved from a rack file, and optionally an APO config beside it. */
inline fluideq_engine::Chain chain_with(const std::vector<double>& values,
                                        const std::string& config = "") {
  Files files;
  files[kDspPath] = dsp_file(join(values));
  files[kConfigPath] = config;
  return fluideq_engine::resolve_chain(kConfigDir, endpoint(), provider(files));
}

}  // namespace fluideq_engine_test

#endif  // FLUIDEQ_ENGINE_DSP_CHAIN_FIXTURE_H
