/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The per-endpoint effect lists: reading one output's or microphone's
 * `FxProperties` and writing back only what changed.
 *
 * These values belong to whoever wrote the audio driver, not to FluidEQ, and
 * every one of them has to come back exactly as found. The registration of
 * FluidEQ's own class id lives in `com_registration.h` instead — that is state
 * this product creates, and mixing the two put both in one file past the size
 * a person can hold in their head.
 *
 * Everything opens with `KEY_WOW64_64KEY`, for the reason `reg_key.h` gives.
 */
#ifndef FLUIDEQ_ENGINE_SETUP_REGISTRY_H
#define FLUIDEQ_ENGINE_SETUP_REGISTRY_H

#include <string>
#include <string_view>

#include "fx_list.h"

namespace fluideq_engine::setup {

/**
 * Whether `guid` is exactly `{XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX}`.
 *
 * Not a nicety: this string is concatenated into a registry path, so anything
 * looser lets a caller name a key somewhere else entirely — and this program
 * runs elevated.
 */
bool is_valid_endpoint_guid(std::wstring_view guid);

/** Whether the audio stack knows an output or a microphone with this guid. */
bool endpoint_key_exists(const std::wstring& guid);

/**
 * Whether Windows has no such output or microphone any more. Not the other
 * side of `endpoint_key_exists`: a key that cannot be opened is neither, and
 * what is recorded for it must not be thrown away as if it were gone.
 */
bool endpoint_is_gone(const std::wstring& guid);

/** Whether this guid is a microphone (a capture endpoint), not an output. */
bool endpoint_is_capture(const std::wstring& guid);

/**
 * Whether Windows 11 has folded this endpoint together with another — the
 * one Bluetooth headset that is both a stereo output and a hands-free
 * device, shown as one. Windows creates no endpoint effect on such an
 * output at all, so the engine has to go in as a mode effect there. The
 * same property Equalizer APO's installer reads for the same decision.
 * Unreadable reads as "no".
 */
bool endpoint_is_combined(const std::wstring& guid);

/**
 * Reads one endpoint's `FxProperties`. An absent key reads as empty.
 *
 * A composite value found as a `REG_SZ` reads as a one-entry list, with
 * `composite_was_sz` remembering that it was not one — see `FxValues`.
 */
bool read_fx_values(const std::wstring& guid, FxValues& out,
                    std::wstring& error);

/**
 * Whether the endpoint has an `FxProperties` key at all. One whose driver
 * registers no effects has none, and `effects_key.h` is about what that
 * takes. A key that is there and cannot be opened counts as there.
 */
bool effects_key_exists(const std::wstring& guid);

/**
 * Takes away the `FxProperties` key an attach made, if nothing is in it any
 * more. Whatever anybody else has put there since keeps it.
 */
bool remove_effects_key_if_empty(const std::wstring& guid,
                                 std::wstring& error);

/**
 * Writes back only what `after` changed, in an `FxProperties` made for it
 * where the endpoint has none (`effects_key.h`).
 *
 * A vendor's own registration in pids 1, 2, 5, 6 and 7, the two older shapes,
 * is never rewritten, whatever the plan says: `value_guard.h` has the few
 * changes that may be made there, and it is asked here rather than in the
 * planner so that no future rule can quietly break it.
 *
 * `own_record` is the record of an output's own effects somebody switched
 * off (`output_effects.h`), and only those two commands pass one: with it, a
 * vendor's value may be removed while the record holds exactly that value,
 * and written back into an absent one exactly as the record has it. Without
 * it, as everywhere else, neither.
 *
 * `first_found` is what the output had before this engine or before
 * Equalizer APO was switched off, for the commands that put it back.
 */
bool write_fx_values(const std::wstring& guid, const FxValues& before,
                     const FxValues& after, std::wstring& error,
                     const FxValues* own_record = nullptr,
                     const FxValues* first_found = nullptr);

}  // namespace fluideq_engine::setup

#endif  // FLUIDEQ_ENGINE_SETUP_REGISTRY_H
