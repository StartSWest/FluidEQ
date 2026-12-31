/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "effects_key.h"

#include <winternl.h>

#include <string>

#include "privilege.h"

// Exported by ntdll and in its import library, and declared by no user-mode
// header. `RegDeleteKeyExW` opens the key again by its permissions, which is
// the very thing that refuses; this deletes the one already open.
extern "C" NTSYSAPI NTSTATUS NTAPI NtDeleteKey(HANDLE key);

namespace fluideq_engine::setup {

namespace {

constexpr wchar_t kRestore[] = L"SeRestorePrivilege";

/**
 * `name` under `parent` opened, or made, past the parent's permissions.
 * Windows ignores the access asked for and gives write and delete.
 */
LSTATUS restore_child(HKEY parent, const std::wstring& name, RegKey& key) {
  return RegCreateKeyExW(parent, name.c_str(), 0, nullptr,
                         REG_OPTION_NON_VOLATILE | REG_OPTION_BACKUP_RESTORE,
                         KEY_SET_VALUE | KEY_WOW64_64KEY, nullptr,
                         key.receive(), nullptr);
}

LSTATUS open_child(HKEY parent, const std::wstring& name, REGSAM access,
                   RegKey& key) {
  return RegOpenKeyExW(parent, name.c_str(), 0, access | KEY_WOW64_64KEY,
                       key.receive());
}

/** The parent, which is only ever opened: `RegCreateKeyExW` given a whole
 * path makes every key on it that is missing. */
LSTATUS open_parent(HKEY root, const std::wstring& path, RegKey& key) {
  return RegOpenKeyExW(root, path.c_str(), 0, KEY_READ | KEY_WOW64_64KEY,
                       key.receive());
}

}  // namespace

LSTATUS open_or_make_child(HKEY root, const std::wstring& parent,
                           const std::wstring& name, RegKey& key) {
  RegKey above;
  LSTATUS status = open_parent(root, parent, above);
  if (status != ERROR_SUCCESS) {
    return status;
  }
  status = open_child(above.get(), name, KEY_SET_VALUE, key);
  if (status != ERROR_FILE_NOT_FOUND) {
    return status;
  }
  status = RegCreateKeyExW(above.get(), name.c_str(), 0, nullptr,
                           REG_OPTION_NON_VOLATILE,
                           KEY_SET_VALUE | KEY_WOW64_64KEY, nullptr,
                           key.receive(), nullptr);
  if (status != ERROR_ACCESS_DENIED) {
    return status;
  }
  {
    const ScopedPrivilege restore(kRestore);
    if (!restore.held()) {
      return status;
    }
    RegKey made;
    status = restore_child(above.get(), name, made);
  }
  // Written through an ordinary handle, never the one above: whatever comes
  // next is refused exactly as it would be on a key that was always there.
  return status == ERROR_SUCCESS
             ? open_child(above.get(), name, KEY_SET_VALUE, key)
             : status;
}

LSTATUS delete_child_if_empty(HKEY root, const std::wstring& parent,
                              const std::wstring& name) {
  RegKey above;
  LSTATUS status = open_parent(root, parent, above);
  RegKey key;
  if (status == ERROR_SUCCESS) {
    status = open_child(above.get(), name, KEY_QUERY_VALUE, key);
  }
  if (status != ERROR_SUCCESS) {
    return status == ERROR_FILE_NOT_FOUND ? ERROR_SUCCESS : status;
  }
  DWORD keys = 0;
  DWORD values = 0;
  status = RegQueryInfoKeyW(key.get(), nullptr, nullptr, nullptr, &keys,
                            nullptr, nullptr, &values, nullptr, nullptr,
                            nullptr, nullptr);
  key.reset();
  if (status != ERROR_SUCCESS || keys != 0 || values != 0) {
    return status;
  }
  status =
      RegDeleteKeyExW(above.get(), name.c_str(), KEY_WOW64_64KEY, 0);
  if (status != ERROR_ACCESS_DENIED) {
    return status;
  }
  const ScopedPrivilege restore(kRestore);
  if (!restore.held()) {
    return status;
  }
  status = restore_child(above.get(), name, key);
  if (status != ERROR_SUCCESS) {
    return status;
  }
  const NTSTATUS deleted = NtDeleteKey(key.get());
  return NT_SUCCESS(deleted)
             ? ERROR_SUCCESS
             : static_cast<LSTATUS>(RtlNtStatusToDosError(deleted));
}

}  // namespace fluideq_engine::setup
