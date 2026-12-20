/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * An output's own effects taken off and put back (`output_effects.h`), in
 * every generation the slot ladder can leave the engine in: a list (a wired
 * Razer headset with THX beside the engine), one of pids 5 to 7 (a Sound
 * BlasterX G6, Creative's effects in pids 5 and 6; a Bluetooth headset with
 * Windows' own two), and the pre-8.1 pair (an RME DAC). Each case stands
 * beside its control: what ran before, what the microphone's list-only edit
 * would have done to the same output, or what the writer's guard refuses
 * without the record.
 */
#include "../setup/output_effects.h"

#include <cstdio>
#include <string>
#include <vector>

#include "../setup/own_effects.h"
#include "../setup/slot_report.h"
#include "../setup/value_guard.h"
#include "fx_list_test_support.h"

using namespace feq_fx_list_test;
using fluideq_engine::setup::RefusedValues;
using fluideq_engine::setup::effects_run;
using fluideq_engine::setup::equal_ci;
using fluideq_engine::setup::held_slots;
using fluideq_engine::setup::kLegacyCount;
using fluideq_engine::setup::kSlotCount;
using fluideq_engine::setup::plan_restore_output_own;
using fluideq_engine::setup::plan_restore_own;
using fluideq_engine::setup::plan_suspend_others;
using fluideq_engine::setup::plan_suspend_output_others;
using fluideq_engine::setup::refused_value_change;

namespace {

constexpr wchar_t kThx[] = L"{868989EE-5D2F-42AE-A7E4-EA830D24A684}";
constexpr wchar_t kNahimic[] = L"{0A5B2A0C-7C8D-4E7B-8B0C-5F6A1B2C3D4E}";
constexpr wchar_t kCreativeSfx[] = L"{F7E5A1C2-3B4D-4E6F-8A9B-0C1D2E3F4A5B}";
constexpr wchar_t kCreativeMfx[] = L"{F7E5A1C2-3B4D-4E6F-8A9B-0C1D2E3F4A5C}";

/** How many lists the endpoint has at all, empty ones included. */
int lists(const FxValues& values) {
  int count = 0;
  for (int at = 0; at < kSlotCount; ++at) {
    if (values.composite[at].has_value()) ++count;
  }
  return count;
}

/** How many places name `clsid`: more than one is an engine heard twice. */
int places(const FxValues& values, const wchar_t* clsid) {
  int count = 0;
  for (int at = 0; at < kSlotCount; ++at) {
    if (values.single[at] && equal_ci(*values.single[at], clsid)) ++count;
    if (values.composite[at]) {
      for (const std::wstring& entry : *values.composite[at]) {
        if (equal_ci(entry, clsid)) ++count;
      }
    }
  }
  for (int at = 0; at < kLegacyCount; ++at) {
    if (values.legacy[at] && equal_ci(*values.legacy[at], clsid)) ++count;
  }
  return count;
}

bool vendor_values_kept(const FxValues& before, const FxValues& after) {
  for (int at = 0; at < kSlotCount; ++at) {
    if (before.single[at] != after.single[at]) return false;
  }
  for (int at = 0; at < kLegacyCount; ++at) {
    if (before.legacy[at] != after.legacy[at]) return false;
  }
  return true;
}

bool holds_slot(const std::vector<Slot>& slots, Slot slot) {
  for (const Slot each : slots) {
    if (each == slot) return true;
  }
  return false;
}

void a_wired_headset_in_the_lists() {
  std::printf("the engine in a list: THX and Nahimic out of the lists\n");
  FxValues before;
  before.single[kSfx] = kVendorSfx;
  before.composite[kMfx] = list({kNahimic});
  before.composite[kEfx] = list({kThx, kOurs});
  before.composite_was_sz[kMfx] = true;
  before.modes[kMfx] = list({kDefaultProcessingMode});
  before.modes[kEfx] = list({kDefaultProcessingMode});
  const FxPlan off = plan_suspend_output_others(before, kOurs);
  CHECK(off.refused.empty());
  CHECK(off.changed);
  // Lists alone, as on a microphone: the vendor's own values are as found,
  // and the guard has nothing to admit.
  CHECK(vendor_values_kept(before, off.after));
  CHECK(refused_value_change(before, off.after, nullptr) ==
        RefusedValues::None);
  expect_values(off.after, plan_suspend_others(before, kOurs).after,
                "the microphone's edit, in a list");
  CHECK(effects_run(off.after) == list({kOurs}));
  // Control: all three ran before it.
  CHECK(effects_run(before) == list({kVendorSfx, kNahimic, kThx, kOurs}));
  // Back word for word: the list made to shadow pid 5 gone again, and the
  // vendor's one-string list a string again.
  const FxPlan back = plan_restore_output_own(off.after, before, kOurs);
  CHECK(back.changed);
  expect_values(back.after, before, "wired headset back");
  CHECK(!back.after.composite[kSfx].has_value());
  CHECK(back.after.composite_was_sz[kMfx]);
}

void a_g6_in_a_single_value() {
  std::printf("the engine in pid 7: Creative's values removed, no list\n");
  FxValues before;
  before.single[kSfx] = kCreativeSfx;
  before.single[kMfx] = kCreativeMfx;
  before.single[kEfx] = kOurs;
  before.legacy[kLfx] = kCreativeSfx;
  before.legacy[kGfx] = kCreativeMfx;
  before.modes[kSfx] = list({kDefaultProcessingMode, kVendorMode});
  before.modes[kEfx] = list({kDefaultProcessingMode});
  const FxPlan off = plan_suspend_output_others(before, kOurs);
  CHECK(off.changed);
  CHECK(!off.after.single[kSfx].has_value());
  CHECK(!off.after.single[kMfx].has_value());
  CHECK(lists(off.after) == 0);
  CHECK(slot_of(off.after, kOurs) == Slot::EfxSingle);
  CHECK(effects_run(off.after) == list({kOurs}));
  CHECK(effects_run(before) == list({kCreativeSfx, kCreativeMfx, kOurs}));
  // The pre-8.1 pair is not read while pid 7 holds the engine: as found.
  CHECK(off.after.legacy[kLfx] == before.legacy[kLfx]);
  CHECK(off.after.legacy[kGfx] == before.legacy[kGfx]);
  // The vendor's modes are the vendor's.
  CHECK(off.after.modes[kSfx] == before.modes[kSfx]);
  // Control: the microphone's edit on this output makes three lists and
  // puts the engine in one — the generation this driver does not read.
  const FxValues mic_way = plan_suspend_others(before, kOurs).after;
  CHECK(lists(mic_way) == 3);
  CHECK(slot_of(mic_way, kOurs) == Slot::Efx);
  // The writer lets a vendor's value go only under the record of it.
  CHECK(refused_value_change(before, off.after, nullptr) ==
        RefusedValues::Single);
  CHECK(refused_value_change(before, off.after, &before) ==
        RefusedValues::None);
  const FxPlan back = plan_restore_output_own(off.after, before, kOurs);
  expect_values(back.after, before, "G6 back");
  CHECK(refused_value_change(off.after, back.after, nullptr) ==
        RefusedValues::Single);
  CHECK(refused_value_change(off.after, back.after, &before) ==
        RefusedValues::None);
}

void a_bluetooth_headset_with_windows_own() {
  std::printf("Windows' own two effects beside the engine in pid 7\n");
  FxValues before;
  before.single[kSfx] = kWindowsLfx;
  before.single[kMfx] = kWindowsGfx;
  before.single[kEfx] = kOurs;
  const FxPlan off = plan_suspend_output_others(before, kOurs);
  CHECK(off.changed);
  CHECK(effects_run(off.after) == list({kOurs}));
  CHECK(lists(off.after) == 0);
  expect_values(plan_restore_output_own(off.after, before, kOurs).after,
                before, "bluetooth back");
}

void an_rme_in_the_old_pair() {
  std::printf("the engine in GFX: the other old value removed, no list\n");
  FxValues before;
  before.legacy[kLfx] = kLegacyLfx;
  before.legacy[kGfx] = kOurs;
  const FxPlan off = plan_suspend_output_others(before, kOurs);
  CHECK(off.changed);
  CHECK(!off.after.legacy[kLfx].has_value());
  CHECK(lists(off.after) == 0);
  CHECK(is_legacy_only(off.after));
  CHECK(effects_run(off.after) == list({kOurs}));
  CHECK(effects_run(before) == list({kLegacyLfx, kOurs}));
  CHECK(refused_value_change(before, off.after, nullptr) ==
        RefusedValues::Legacy);
  CHECK(refused_value_change(before, off.after, &before) ==
        RefusedValues::None);
  expect_values(plan_restore_output_own(off.after, before, kOurs).after,
                before, "RME back");
  // And an output the ladder walked to the bottom of, its driver's newer
  // values still there: by Windows' rule the engine did not even run.
  FxValues walked = before;
  walked.single[kSfx] = kVendorSfx;
  walked.single[kMfx] = kVendorMfx;
  CHECK(effects_run(walked) == list({kVendorSfx, kVendorMfx}));
  const FxPlan alone = plan_suspend_output_others(walked, kOurs);
  CHECK(effects_run(alone.after) == list({kOurs}));
  CHECK(lists(alone.after) == 0);
  expect_values(plan_restore_output_own(alone.after, walked, kOurs).after,
                walked, "walked back");
}

void a_vendors_list_stays_a_list() {
  std::printf("a vendor's own list beside a one-value engine: emptied\n");
  FxValues before;
  before.single[kSfx] = kVendorSfx;
  before.single[kMfx] = kOurs;
  before.single[kEfx] = kVendorEfx;
  before.composite[kEfx] = list({kThx});
  const FxPlan off = plan_suspend_output_others(before, kOurs);
  CHECK(off.changed);
  // Emptied, not deleted — and the value under it, which the list shadows,
  // is as found. Pid 5 has no list in front of it and is removed.
  CHECK(off.after.composite[kEfx].has_value() &&
        off.after.composite[kEfx]->empty());
  CHECK(off.after.single[kEfx] == before.single[kEfx]);
  CHECK(!off.after.single[kSfx].has_value());
  CHECK(lists(off.after) == lists(before));
  CHECK(effects_run(off.after) == list({kOurs}));
  expect_values(plan_restore_output_own(off.after, before, kOurs).after,
                before, "vendor list back");
}

void an_output_without_the_engine_is_refused() {
  std::printf("no engine on the output: refused, nothing planned\n");
  FxValues before;
  before.composite[kEfx] = list({kThx});
  const FxPlan off = plan_suspend_output_others(before, kOurs);
  CHECK(!off.refused.empty());
  CHECK(!off.changed);
  expect_values(off.after, before, "refused");
  // Control: with the engine beside it the same output is planned.
  before.composite[kEfx] = list({kThx, kOurs});
  CHECK(plan_suspend_output_others(before, kOurs).refused.empty());
  CHECK(plan_suspend_output_others(before, kOurs).changed);
}

void nothing_but_ours_is_left_alone() {
  std::printf("nothing but the engine: nothing to write\n");
  FxValues single;
  single.single[kEfx] = kOursLower;
  single.single[kSfx] = std::wstring();
  CHECK(!plan_suspend_output_others(single, kOurs).changed);
  expect_values(plan_suspend_output_others(single, kOurs).after, single,
                "ours alone, one value");
  FxValues legacy;
  legacy.legacy[kGfx] = kOurs;
  CHECK(!plan_suspend_output_others(legacy, kOurs).changed);
  FxValues listed;
  listed.composite[kEfx] = list({kOurs});
  CHECK(!plan_suspend_output_others(listed, kOurs).changed);
}

void the_guard_admits_only_the_record() {
  std::printf("the writer's guard: removal and return under the record only\n");
  FxValues record;
  record.single[kSfx] = kCreativeSfx;
  record.single[kEfx] = kOurs;
  FxValues without = record;
  without.single[kSfx].reset();
  // Removed under its record, and put back from it.
  CHECK(refused_value_change(record, without, &record) == RefusedValues::None);
  CHECK(refused_value_change(without, record, &record) == RefusedValues::None);
  // A record that holds another value there admits neither.
  FxValues other = record;
  other.single[kSfx] = kCreativeMfx;
  CHECK(refused_value_change(record, without, &other) ==
        RefusedValues::Single);
  CHECK(refused_value_change(without, record, &other) ==
        RefusedValues::Single);
  // Nor a record that holds nothing there.
  FxValues blank = record;
  blank.single[kSfx].reset();
  CHECK(refused_value_change(record, without, &blank) ==
        RefusedValues::Single);
  // A value replaced is refused whatever the record says.
  FxValues replaced = record;
  replaced.single[kSfx] = kThx;
  CHECK(refused_value_change(record, replaced, &record) ==
        RefusedValues::Single);
  // The engine written over a vendor's value is refused, record or not.
  FxValues taken = record;
  taken.single[kSfx] = kOurs;
  CHECK(refused_value_change(record, taken, &record) == RefusedValues::Single);
  // Controls — what the guard always let through, it still does: Equalizer
  // APO's own id out of a value, and ours over Windows' default effect.
  FxValues apo;
  apo.single[kMfx] = kApoMfx;
  CHECK(refused_value_change(apo, FxValues(), nullptr) == RefusedValues::None);
  FxValues windows;
  windows.legacy[kGfx] = kWindowsGfx;
  FxValues ours = windows;
  ours.legacy[kGfx] = kOurs;
  CHECK(refused_value_change(windows, ours, nullptr) == RefusedValues::None);
  // And lists are free to change: the guard is about one-value slots.
  FxValues listed;
  listed.composite[kEfx] = list({kThx, kOurs});
  FxValues emptied;
  emptied.composite[kEfx] = list({kOurs});
  CHECK(refused_value_change(listed, emptied, nullptr) == RefusedValues::None);
}

void equalizer_apo_added_since_is_kept() {
  std::printf("Equalizer APO put itself on the output since: kept\n");
  FxValues before;
  before.single[kSfx] = kVendorSfx;
  before.composite[kEfx] = list({kThx, kOurs});
  FxValues now = plan_suspend_output_others(before, kOurs).after;
  // Its Device Selector appended to both lists, the shadow one included.
  now.composite[kSfx]->push_back(kApoMfx);
  now.composite[kEfx]->push_back(kApoEfx);
  const FxPlan back = plan_restore_output_own(now, before, kOurs);
  // The vendor's back in the recorded order, Equalizer APO after them; pid
  // 5's effect goes into the list that now stands in front of it.
  CHECK(back.after.composite[kEfx] == list({kThx, kOurs, kApoEfx}));
  CHECK(back.after.composite[kSfx] == list({kVendorSfx, kApoMfx}));
  CHECK(vendor_values_kept(now, back.after));
  CHECK(effects_run(back.after) ==
        list({kVendorSfx, kApoMfx, kThx, kOurs, kApoEfx}));
  // Control: the record written word for word would have dropped it.
  CHECK(places(before, kApoEfx) == 0 && places(back.after, kApoEfx) == 1);
}

void a_value_written_since_is_not_overwritten() {
  std::printf("somebody wrote where a value was removed: theirs stays\n");
  FxValues before;
  before.single[kSfx] = kCreativeSfx;
  before.single[kMfx] = kCreativeMfx;
  before.single[kEfx] = kOurs;
  FxValues now = plan_suspend_output_others(before, kOurs).after;
  now.single[kSfx] = kThx;
  const FxPlan back = plan_restore_output_own(now, before, kOurs);
  CHECK(back.after.single[kSfx] == std::optional<std::wstring>(kThx));
  CHECK(back.after.single[kMfx] == before.single[kMfx]);
  CHECK(places(back.after, kOurs) == 1);
  // The one value it writes is the one the record holds.
  CHECK(refused_value_change(now, back.after, &before) == RefusedValues::None);
}

void a_vendor_uninstalled_since_is_not_brought_back() {
  std::printf("the vendor took its own value away since: not resurrected\n");
  FxValues before;
  before.single[kSfx] = kVendorSfx;
  before.composite[kEfx] = list({kThx, kOurs});
  FxValues now = plan_suspend_output_others(before, kOurs).after;
  // Its uninstaller removed pid 5, and something else joined the EFX list.
  now.single[kSfx].reset();
  now.composite[kEfx]->push_back(kNahimic);
  const FxPlan back = plan_restore_output_own(now, before, kOurs);
  CHECK(!back.after.single[kSfx].has_value());
  CHECK(places(back.after, kVendorSfx) == 0);
  // Control: the switch never touched that value, so the guard would have
  // refused to write it back anyway.
  FxValues forced = back.after;
  forced.single[kSfx] = kVendorSfx;
  CHECK(refused_value_change(now, forced, nullptr) == RefusedValues::Single);
}

void a_moved_engine_is_not_registered_twice() {
  std::printf("the engine in another slot since: back once, where it is\n");
  FxValues before;
  before.composite[kEfx] = list({kThx, kOurs});
  before.modes[kEfx] = list({kDefaultProcessingMode});
  FxValues now = plan_suspend_output_others(before, kOurs).after;
  now.composite[kEfx] = list({});
  now.composite[kMfx] = list({kOurs});
  now.modes[kMfx] = list({kDefaultProcessingMode});
  const FxPlan back = plan_restore_output_own(now, before, kOurs);
  CHECK(back.after.composite[kEfx] == list({kThx}));
  CHECK(back.after.composite[kMfx] == list({kOurs}));
  CHECK(places(back.after, kOurs) == 1);
  // Control: the microphone's way back names the engine in both lists.
  CHECK(places(plan_restore_own(now, before, kOurs).after, kOurs) == 2);
}

/**
 * Why an attach puts an output's own effects back before it plans: as the
 * switch left it, the value it removed reads as a rung the engine may take.
 */
void a_removed_value_is_still_the_vendors_rung() {
  std::printf("the slot ladder judges the output with its effects back\n");
  FxValues found;
  found.single[kSfx] = kCreativeSfx;
  found.single[kMfx] = kCreativeMfx;
  FxValues before = plan_attach(found, kOurs, Slot::EfxSingle).after;
  const FxValues off = plan_suspend_output_others(before, kOurs).after;
  const FxValues with_own_back =
      plan_restore_output_own(off, before, kOurs).after;
  expect_values(with_own_back, before, "with its own back");
  CHECK(!plan_move(with_own_back, found, kOurs, Slot::MfxSingle)
             .refused.empty());
  CHECK(holds_slot(held_slots(with_own_back, found, kOurs), Slot::MfxSingle));
  // Control: judged as the switch left it, the same move is planned.
  CHECK(plan_move(off, found, kOurs, Slot::MfxSingle).refused.empty());
  CHECK(!holds_slot(held_slots(off, found, kOurs), Slot::MfxSingle));
}

/** The record is compared with what was written before anything changes. */
void a_record_reads_back_as_written() {
  std::printf("a record reads back exactly, absent and empty apart\n");
  FxValues before;
  before.single[kSfx] = kCreativeSfx;
  before.single[kMfx] = std::wstring();
  before.single[kEfx] = kOurs;
  before.composite[kMfx] = list({});
  before.composite[kEfx] = list({kThx});
  before.composite_was_sz[kEfx] = true;
  before.legacy[kGfx] = kLegacyGfx;
  before.modes[kEfx] = list({kDefaultProcessingMode, kVendorMode});
  const std::optional<FxValues> read = from_json(to_json(before));
  CHECK(read.has_value());
  if (read.has_value()) {
    expect_values(*read, before, "record round trip");
  }
  // Control: a record cut short is no record.
  const std::wstring text = to_json(before);
  CHECK(!from_json(text.substr(0, text.size() / 2)).has_value());
}

}  // namespace

int main() {
  a_wired_headset_in_the_lists();
  a_g6_in_a_single_value();
  a_bluetooth_headset_with_windows_own();
  an_rme_in_the_old_pair();
  a_vendors_list_stays_a_list();
  an_output_without_the_engine_is_refused();
  nothing_but_ours_is_left_alone();
  the_guard_admits_only_the_record();
  equalizer_apo_added_since_is_kept();
  a_value_written_since_is_not_overwritten();
  a_vendor_uninstalled_since_is_not_brought_back();
  a_moved_engine_is_not_registered_twice();
  a_removed_value_is_still_the_vendors_rung();
  a_record_reads_back_as_written();
  if (g_failures == 0) {
    std::printf("\nall checks passed\n");
    return 0;
  }
  std::printf("\n%d check(s) failed\n", g_failures);
  return 1;
}
