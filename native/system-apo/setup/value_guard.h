/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What a write may do to the values that hold one class id each — pids 5, 6
 * and 7, and the pre-8.1 pair. They are where a machine's own audio vendor
 * registers its effects, and `write_fx_values` asks here before it opens the
 * key: one change outside the three exceptions below and nothing at all is
 * written, because a partial write to an endpoint's effect chain is worse
 * than none.
 *
 * Apart from the registry access so the rule can be run against fixtures:
 * it used to live inside the writer, where nothing could test it.
 */
#ifndef FLUIDEQ_ENGINE_SETUP_VALUE_GUARD_H
#define FLUIDEQ_ENGINE_SETUP_VALUE_GUARD_H

#include "fx_list.h"

namespace fluideq_engine::setup {

/** Which of the two generations a refused change was in. */
enum class RefusedValues { None, Single, Legacy };

/**
 * Whether going from `before` to `after` changes a one-value slot in a way
 * this program may not, and in which generation.
 *
 * `own_record` is the record of an output's own effects somebody switched
 * off (`output_effects.h`), or null: only with it may a vendor's value be
 * removed or put back, and only as the record has it.
 *
 * `first_found` is the record of what the output had before this engine, or
 * before Equalizer APO was switched off, or null: only with it may ours give
 * way to Equalizer APO's own class id, and only where the record has it.
 */
RefusedValues refused_value_change(const FxValues& before,
                                   const FxValues& after,
                                   const FxValues* own_record,
                                   const FxValues* first_found = nullptr);

}  // namespace fluideq_engine::setup

#endif  // FLUIDEQ_ENGINE_SETUP_VALUE_GUARD_H
