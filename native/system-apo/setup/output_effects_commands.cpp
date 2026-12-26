/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * `suspend-output-effects` and `restore-output-effects`
 * (`output_effects.h`): an output's own effects taken off, recorded first,
 * and put back exactly. Beside the microphone's pair rather than in it: an
 * output's edit can remove a vendor's own value, so its record is verified
 * before anything is written and handed to the writer's guard.
 */

#include <algorithm>
#include <optional>
#include <string>
#include <vector>

#include "backup.h"
#include "com_paths.h"
#include "commands.h"
#include "endpoints.h"
#include "output_effects.h"
#include "registry.h"

namespace fluideq_engine::setup {

namespace {

/** Only an output Windows has now: a microphone has a switch of its own. */
bool is_output(const std::wstring& guid, std::wstring& error) {
  std::vector<Endpoint> outputs;
  if (!list_render_endpoints(outputs, error)) {
    return false;
  }
  const bool found = std::any_of(
      outputs.begin(), outputs.end(),
      [&guid](const Endpoint& each) { return equal_ci(each.guid, guid); });
  if (!found) {
    error = guid + L" is not an output";
  }
  return found;
}

}  // namespace

bool output_own_is_off(const std::wstring& guid) {
  return load_output_own_off(guid).has_value();
}

bool restore_output_own_one(const std::wstring& guid, std::wstring& error) {
  const std::optional<FxValues> saved = load_output_own_off(guid);
  if (!saved.has_value()) {
    return true;
  }
  if (endpoint_is_gone(guid)) {
    // Gone from Windows: nothing to put them back on, and never will be.
    remove_output_own_off(guid);
    return true;
  }
  FxValues current;
  if (!read_fx_values(guid, current, error)) {
    return false;
  }
  const FxPlan plan = plan_restore_output_own(current, *saved, kEngineClsid);
  if (plan.changed &&
      !write_fx_values(guid, current, plan.after, error, &*saved)) {
    return false;
  }
  // Only once it is back: a record kept after a failed write is the next
  // attempt's chance at it.
  remove_output_own_off(guid);
  return true;
}

bool suspend_output_own_one(const std::wstring& guid, std::wstring& error) {
  // A record already here is of an earlier switch-off, and what is on the
  // output now may be more than it holds (a driver update that registered
  // its effects again). It goes back first, so the one record written below
  // is of everything this run takes off.
  if (!restore_output_own_one(guid, error)) {
    return false;
  }
  FxValues before;
  if (!read_fx_values(guid, before, error)) {
    return false;
  }
  const FxPlan plan = plan_suspend_output_others(before, kEngineClsid);
  if (!plan.refused.empty()) {
    error = plan.refused;
    return false;
  }
  if (!plan.changed) {
    // Nothing but the FluidEQ Engine is here: nothing is written, and
    // nothing recorded that a restore would later "put back".
    return true;
  }
  // Recorded, and read back, before anything is written: a run that dies
  // between the two leaves an output whose effects can still be put back.
  if (!save_output_own_off(guid, before, error)) {
    return false;
  }
  return write_fx_values(guid, before, plan.after, error, &before);
}

void suspend_output_own(const std::vector<std::wstring>& guids,
                        CommandResult& result) {
  for (const std::wstring& guid : guids) {
    EndpointResult one;
    one.guid = guid;
    one.attached = true;
    if (!is_output(guid, one.error) ||
        !suspend_output_own_one(guid, one.error)) {
      if (one.error.empty()) {
        one.error = L"the output's own effects could not be taken off";
      }
      result.ok = false;
      result.error = one.error;
    }
    result.endpoints.push_back(one);
  }
}

void restore_output_own(const std::vector<std::wstring>& guids,
                        CommandResult& result) {
  for (const std::wstring& guid : guids) {
    EndpointResult one;
    one.guid = guid;
    one.attached = true;
    // Not asked whether it is an output Windows has now: one unplugged since
    // still has its registration, and its record is all that can restore it.
    if (!restore_output_own_one(guid, one.error)) {
      if (one.error.empty()) {
        one.error = L"the output's own effects could not be put back";
      }
      result.ok = false;
      result.error = one.error;
    }
    result.endpoints.push_back(one);
  }
}

void restore_output_own_all(CommandResult& result) {
  restore_output_own(output_own_off_endpoints(), result);
}

}  // namespace fluideq_engine::setup
