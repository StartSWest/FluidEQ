/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The `FxProperties` key itself, on a device that never had one.
 *
 * Windows lets an administrator change the values in a device's keys and not
 * add a key to them, nor delete one: under `MMDevices\Audio`, Administrators
 * have "set value" and nothing more. So a microphone whose driver registers
 * no effects, which has no `FxProperties` at all, refused the engine with
 * "Access denied" (a HyperX QuadCast S, issue 114), while every device that
 * has the key takes it without a word.
 *
 * Equalizer APO makes itself the device's owner and gives Administrators full
 * control over it, for good. This asks for less: an administrator may restore
 * a registry key from a backup whatever its permissions say
 * (`SeRestorePrivilege` with `REG_OPTION_BACKUP_RESTORE`), and that is enough
 * to add the one missing key and to delete it again. No owner and no
 * permission of the device changes, and the new key gets the permissions
 * Windows' own would have, from the device it is under. Only for a key that
 * is not there: one that is and cannot be opened was locked by somebody, and
 * stays locked.
 *
 * The root is a parameter so the test can run all of it in a key of its own.
 */
#ifndef FLUIDEQ_ENGINE_SETUP_EFFECTS_KEY_H
#define FLUIDEQ_ENGINE_SETUP_EFFECTS_KEY_H

#include <string>

#include "reg_key.h"

namespace fluideq_engine::setup {

/**
 * `parent\name` open for setting values, made first when it is not there.
 *
 * `ERROR_FILE_NOT_FOUND` when `parent` is not there either: it is a device
 * Windows no longer has, and is not made up.
 */
LSTATUS open_or_make_child(HKEY root, const std::wstring& parent,
                           const std::wstring& name, RegKey& key);

/**
 * Deletes `parent\name` if there is nothing in it, neither value nor key.
 * One that holds something, or that is already gone, is left and is no error.
 */
LSTATUS delete_child_if_empty(HKEY root, const std::wstring& parent,
                              const std::wstring& name);

}  // namespace fluideq_engine::setup

#endif  // FLUIDEQ_ENGINE_SETUP_EFFECTS_KEY_H
