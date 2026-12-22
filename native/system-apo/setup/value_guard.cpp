/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "value_guard.h"

#include <optional>
#include <string>

#include "com_paths.h"

namespace fluideq_engine::setup {

namespace {

using Value = std::optional<std::wstring>;

// One exception, and it is narrow in both directions: a value that holds
// Equalizer APO's own class id may be REMOVED, never replaced. That is the
// one thing the user can ask for that lives in those slots — Equalizer
// APO's "Install as SFX/MFX" writes itself there — and it is recorded
// before it goes, so restoring puts it back exactly. Both directions of it:
// Equalizer APO's class id may be taken out of a slot, and put back into a
// slot it was taken out of. Writing any other class id into one of these is
// refused: whatever a vendor registered there is not ours to overwrite.
bool apo_only(const Value& was, const Value& now) {
  if (was.has_value() && !now.has_value()) {
    return is_equalizer_apo(*was);
  }
  if (!was.has_value() && now.has_value()) {
    return is_equalizer_apo(*now);
  }
  return false;
}

// And one for our own: it may go into a value that holds nothing or Windows'
// own default effect, and come out of one again, leaving what was there.
// Those are the lower rungs of the slot ladder, for a driver that reads an
// older generation and never a list. Either side naming any other effect is
// refused: ours never replaces a vendor's, and never becomes one.
//
// Pids 5 to 7 were admitted here for a Bluetooth headset whose endpoint
// carried Windows' own two effects in them, no list anywhere, and an engine
// Windows never once created in a list added beside them.
bool empty_or_ours(const Value& value) {
  return !value.has_value() || value->empty() ||
         equal_ci(*value, kEngineClsid) || is_windows_default_apo(*value);
}

bool ours_only(const Value& was, const Value& now) {
  return empty_or_ours(was) && empty_or_ours(now);
}

// And one for an output's own effects, which somebody switched off by hand
// (`output_effects.h`): where the engine sits in a one-value slot no list
// may be made to shadow a vendor's value, so the value itself is REMOVED —
// and only a value the caller's record of this endpoint holds, character
// for character, so that what goes is exactly what can be put back. The way
// back is the same test: a value written into an absent one only as the
// record has it. Never a replacement, and never without the record in hand.
bool recorded_only(const Value& was, const Value& now, const Value* kept) {
  if (kept == nullptr || !kept->has_value()) {
    return false;
  }
  if (was.has_value() && !now.has_value()) {
    return *kept == was;
  }
  if (!was.has_value() && now.has_value()) {
    return *kept == now;
  }
  return false;
}

// And the way back from where the two meet: ours in a slot Equalizer APO was
// taken out of, which is where the slot ladder ends on a driver that reads no
// list. The slot goes from ours to Equalizer APO's own class id, and only to
// the one the record of that output has there. Without it that output could
// never have Equalizer APO again, nor be rid of this engine.
bool ours_to_recorded_apo(const Value& was, const Value& now,
                          const Value* found) {
  return found != nullptr && was.has_value() && now.has_value() &&
         equal_ci(*was, kEngineClsid) && is_equalizer_apo(*now) &&
         *found == now;
}

bool allowed(const Value& was, const Value& now, const Value* kept,
             const Value* found) {
  return was == now || apo_only(was, now) || ours_only(was, now) ||
         recorded_only(was, now, kept) ||
         ours_to_recorded_apo(was, now, found);
}

}  // namespace

RefusedValues refused_value_change(const FxValues& before,
                                   const FxValues& after,
                                   const FxValues* own_record,
                                   const FxValues* first_found) {
  for (int slot = 0; slot < kSlotCount; ++slot) {
    if (!allowed(before.single[slot], after.single[slot],
                 own_record == nullptr ? nullptr : &own_record->single[slot],
                 first_found == nullptr ? nullptr
                                        : &first_found->single[slot])) {
      return RefusedValues::Single;
    }
  }
  for (int slot = 0; slot < kLegacyCount; ++slot) {
    if (!allowed(before.legacy[slot], after.legacy[slot],
                 own_record == nullptr ? nullptr : &own_record->legacy[slot],
                 first_found == nullptr ? nullptr
                                        : &first_found->legacy[slot])) {
      return RefusedValues::Legacy;
    }
  }
  return RefusedValues::None;
}

}  // namespace fluideq_engine::setup
