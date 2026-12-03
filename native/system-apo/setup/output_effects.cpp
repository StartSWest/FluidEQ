/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "output_effects.h"

#include <algorithm>
#include <optional>
#include <string>
#include <vector>

#include "own_effects.h"

namespace fluideq_engine::setup {

namespace {

bool holds(const std::optional<std::wstring>& value) {
  return value.has_value() && !value->empty();
}

bool names(const std::optional<std::wstring>& value, std::wstring_view clsid) {
  return holds(value) && equal_ci(*value, clsid);
}

bool has(const std::vector<std::wstring>& list, std::wstring_view clsid) {
  return std::any_of(list.begin(), list.end(),
                     [clsid](const std::wstring& entry) {
                       return equal_ci(entry, clsid);
                     });
}

/** Every effect but `keep` out of one list; whether any came out. */
bool drop_others(std::vector<std::wstring>& entries, std::wstring_view keep) {
  const size_t was = entries.size();
  entries.erase(std::remove_if(entries.begin(), entries.end(),
                               [keep](const std::wstring& entry) {
                                 return !entry.empty() &&
                                        !equal_ci(entry, keep);
                               }),
                entries.end());
  return entries.size() != was;
}

/**
 * The switch-off where the engine sits in a value that holds one class id.
 * No list is made and none is deleted — a list is the newer generation, and
 * this endpoint is read from the older one — so a vendor's value with no
 * list in front of it can only be taken off by removing it.
 */
FxPlan suspend_beside_one_value(const FxValues& before, std::wstring_view keep,
                                bool engine_in_legacy) {
  FxPlan plan;
  plan.after = before;
  FxValues& after = plan.after;
  bool removed = false;
  for (int at = 0; at < kSlotCount; ++at) {
    if (after.composite[at].has_value()) {
      // A list is what Windows reads in its slot, and it stays a list, empty
      // if need be: the value under it is not read and is left as found.
      if (drop_others(*after.composite[at], keep)) {
        removed = true;
        after.composite_was_sz[at] = false;
      }
    } else if (holds(after.single[at]) && !names(after.single[at], keep)) {
      after.single[at].reset();
      removed = true;
    }
  }
  // The pre-8.1 pair is read only by a driver that reads nothing newer, and
  // the engine sitting in it is what says this is one. With the engine in
  // pids 5 to 7 the pair is not read and is left as found.
  if (engine_in_legacy) {
    for (int at = 0; at < kLegacyCount; ++at) {
      if (holds(after.legacy[at]) && !names(after.legacy[at], keep)) {
        after.legacy[at].reset();
        removed = true;
      }
    }
  }
  plan.changed = removed;
  return plan;
}

/**
 * One list with what the switch took back in it, beside what is there now:
 * the recorded entries in their recorded order, then anything added since.
 * `keep` goes back only where it still is — an engine moved to another slot
 * since is not registered twice.
 */
std::optional<std::vector<std::wstring>> list_with_own_back(
    const FxValues& current, const FxValues& saved, int at,
    std::wstring_view keep) {
  const std::optional<std::vector<std::wstring>>& now = current.composite[at];
  const std::optional<std::vector<std::wstring>>& was = saved.composite[at];
  if (!now.has_value() && !was.has_value()) {
    return std::nullopt;
  }
  std::vector<std::wstring> recorded;
  if (was.has_value()) {
    recorded = *was;
  } else if (holds(current.single[at]) && !names(current.single[at], keep)) {
    // A list nobody recorded stands where the switch made an empty one, or
    // where another program made its own: the value under it is shadowed,
    // and goes into the list as an attach would mirror it.
    recorded.push_back(*current.single[at]);
  }
  std::vector<std::wstring> merged;
  for (const std::wstring& entry : recorded) {
    if (entry.empty() || has(merged, entry)) {
      continue;
    }
    if (equal_ci(entry, keep) && !(now.has_value() && has(*now, keep))) {
      continue;
    }
    merged.push_back(entry);
  }
  if (now.has_value()) {
    for (const std::wstring& entry : *now) {
      if (!entry.empty() && !has(merged, entry)) {
        merged.push_back(entry);
      }
    }
  }
  return merged;
}

}  // namespace

FxPlan plan_suspend_output_others(const FxValues& before,
                                  std::wstring_view keep) {
  const std::optional<Slot> ours = slot_of(before, keep);
  if (!ours.has_value()) {
    FxPlan plan;
    plan.after = before;
    plan.refused = L"the FluidEQ Engine is not on this output, and without "
                   L"its own effects nothing would process it";
    return plan;
  }
  if (is_single_slot(*ours) || is_legacy_slot(*ours)) {
    return suspend_beside_one_value(before, keep, is_legacy_slot(*ours));
  }
  return plan_suspend_others(before, keep);
}

FxPlan plan_restore_output_own(const FxValues& current, const FxValues& saved,
                               std::wstring_view keep) {
  FxPlan plan;
  const FxValues left = plan_suspend_output_others(saved, keep).after;
  if (current == left) {
    plan.after = saved;
    plan.changed = saved != current;
    return plan;
  }
  plan.after = current;
  FxValues& after = plan.after;
  for (int at = 0; at < kSlotCount; ++at) {
    if (current.composite[at] == left.composite[at] &&
        current.composite_was_sz[at] == left.composite_was_sz[at]) {
      // This slot's list is as the switch left it: back as recorded, its
      // value type and its absence included.
      after.composite[at] = saved.composite[at];
      after.composite_was_sz[at] = saved.composite_was_sz[at];
    } else {
      after.composite[at] = list_with_own_back(current, saved, at, keep);
      after.composite_was_sz[at] =
          saved.composite_was_sz[at] && after.composite[at].has_value() &&
          saved.composite[at].has_value() &&
          *after.composite[at] == *saved.composite[at];
    }
    // A value goes back only where the switch removed it and nothing has
    // been written there since. One the switch never touched is not this
    // program's to write, whatever became of it.
    if (left.single[at] != saved.single[at] &&
        current.single[at] == left.single[at]) {
      after.single[at] = saved.single[at];
    }
  }
  for (int at = 0; at < kLegacyCount; ++at) {
    if (left.legacy[at] != saved.legacy[at] &&
        current.legacy[at] == left.legacy[at]) {
      after.legacy[at] = saved.legacy[at];
    }
  }
  plan.changed = after != current;
  return plan;
}

}  // namespace fluideq_engine::setup
