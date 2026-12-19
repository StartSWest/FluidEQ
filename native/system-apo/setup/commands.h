/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What each command actually does, once the process is running elevated.
 *
 * Nothing in here asks for elevation or decides whether it is needed — by the
 * time any of it runs, that has already happened. Keeping the decision out of
 * these functions is what makes the elevated half of this program a straight
 * line: read, plan, write, report.
 */
#ifndef FLUIDEQ_ENGINE_SETUP_COMMANDS_H
#define FLUIDEQ_ENGINE_SETUP_COMMANDS_H

#include <optional>
#include <string>
#include <vector>

#include "attach_outcome.h"
#include "fx_list.h"

namespace fluideq_engine::setup {

/** The whole command line, once it has been understood. */
struct Options {
  std::wstring command;
  std::vector<std::wstring> guids;
  bool attach_all = false;
  bool restart_audio = false;
  bool purge = false;
  /**
   * The slot named on the command line, or none: then each output gets the
   * slot it was last attached to by name, failing that a mode effect where
   * Windows has combined the output with another (it creates no endpoint
   * effect there), failing that an endpoint effect.
   */
  std::optional<Slot> slot;
};

struct CommandResult {
  bool ok = true;
  /** Empty when `ok`. The one place a failure explains itself. */
  std::wstring error;
  std::vector<EndpointResult> endpoints;
};

/** Creates the engine tree and gives it its permissions. Idempotent. */
bool ensure_engine_tree(std::wstring& error);

/** Runs one elevated command. COM is already initialised on this thread. */
void run_command(const Options& options, CommandResult& result);

/**
 * A microphone's own effects off, recorded first, and back from the record
 * (`own_effects_commands.cpp`). Each refuses an endpoint that is not a
 * microphone; restoring one with no record is nothing to do.
 */
void suspend_mic_own(const std::vector<std::wstring>& guids,
                     CommandResult& result);
void restore_mic_own(const std::vector<std::wstring>& guids,
                     CommandResult& result);
/** Every microphone with a record, for the uninstall. */
void restore_mic_own_all(CommandResult& result);
/** One, for the detach, which puts a mic's effects back before it leaves. */
bool restore_mic_own_one(const std::wstring& guid, std::wstring& error);

/**
 * An output's own effects off, recorded first, and back from the record
 * (`output_effects_commands.cpp`). Taking them off refuses anything but an
 * output the FluidEQ Engine is on; restoring one with no record is nothing
 * to do.
 */
void suspend_output_own(const std::vector<std::wstring>& guids,
                        CommandResult& result);
void restore_output_own(const std::vector<std::wstring>& guids,
                        CommandResult& result);
/** Every output with a record, for the uninstall. */
void restore_output_own_all(CommandResult& result);
/** Whether one output's own effects are off under a record. */
bool output_own_is_off(const std::wstring& guid);
/**
 * One output's, for the commands that change what else is registered on it
 * (an attach that moves the engine, a detach, Equalizer APO taken off or put
 * back): its own effects go back before the change, so the change is planned
 * against what the vendor really has there, and come off again after it
 * where the switch is still meant to hold.
 */
bool restore_output_own_one(const std::wstring& guid, std::wstring& error);
bool suspend_output_own_one(const std::wstring& guid, std::wstring& error);

/** The result document, which is both written to disk and printed. */
std::wstring result_json(const std::wstring& command,
                         const CommandResult& result);

}  // namespace fluideq_engine::setup

#endif  // FLUIDEQ_ENGINE_SETUP_COMMANDS_H
