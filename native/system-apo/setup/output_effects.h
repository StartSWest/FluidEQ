/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * An output's own effects: what a headset's or a sound card's software
 * registers on it — THX on a Razer headset, Nahimic, Sonic Studio, Realtek's
 * — taken off so only the FluidEQ Engine shapes the sound, and put back
 * exactly (Ivan, 2026-12-02: "same way we were able to disable mic brand FX
 * for mic lets have an option ... disable headset branding FX, THX or what
 * ever thing comes with that headset software").
 *
 * A microphone's switch (`own_effects.h`) edits lists alone. An output cannot
 * always: the slot ladder may have left the engine in one of pids 5 to 7 or
 * in the pre-8.1 pair, on a driver that reads that generation and no list,
 * and there a list made to shadow the vendor's value is the thing that stops
 * the engine being read (`plan_attach`'s own rule). So the edit follows the
 * generation the engine sits in:
 *
 *   - in a list, it is the microphone's edit: lists only, the vendor's
 *     single and pre-8.1 values never written;
 *   - in a value that holds one class id, no list is made and none is
 *     deleted: every other effect comes out of the lists that exist, and a
 *     vendor's own value Windows would read is REMOVED — never replaced —
 *     under the record written first.
 *
 * Putting them back writes that record again, word for word, wherever the
 * endpoint is still as the switch left it. Where somebody else has written
 * there since, only what the switch took is put back, beside what is there.
 */
#ifndef FLUIDEQ_ENGINE_SETUP_OUTPUT_EFFECTS_H
#define FLUIDEQ_ENGINE_SETUP_OUTPUT_EFFECTS_H

#include <string_view>

#include "fx_list.h"

namespace fluideq_engine::setup {

/**
 * The values `before` should become with every effect but `keep` off the
 * output. `refused` where `keep` is not on it at all: taking the maker's
 * effects off an output the engine is not on leaves nothing processing it.
 * Unchanged (`changed` false) where nothing but `keep` is there.
 */
FxPlan plan_suspend_output_others(const FxValues& before,
                                  std::wstring_view keep);

/**
 * The values `current` should become with the recorded `saved` back.
 *
 * `saved` itself, word for word, where `current` is exactly what the
 * switch-off left. Anywhere else — Equalizer APO's Device Selector run
 * since, a driver update, a vendor uninstalled — only what the switch took
 * goes back: its entries into the lists beside whatever is there now, and a
 * value it removed only while that value is still absent. `keep` stays
 * wherever it is in `current`.
 */
FxPlan plan_restore_output_own(const FxValues& current, const FxValues& saved,
                               std::wstring_view keep);

}  // namespace fluideq_engine::setup

#endif  // FLUIDEQ_ENGINE_SETUP_OUTPUT_EFFECTS_H
