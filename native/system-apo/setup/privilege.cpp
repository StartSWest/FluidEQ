/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "privilege.h"

namespace fluideq_engine::setup {

ScopedPrivilege::ScopedPrivilege(const wchar_t* name) {
  if (OpenProcessToken(GetCurrentProcess(),
                       TOKEN_ADJUST_PRIVILEGES | TOKEN_QUERY, &token_) == 0) {
    token_ = nullptr;
    return;
  }
  TOKEN_PRIVILEGES wanted = {};
  wanted.PrivilegeCount = 1;
  wanted.Privileges[0].Attributes = SE_PRIVILEGE_ENABLED;
  DWORD size = sizeof(before_);
  held_ =
      LookupPrivilegeValueW(nullptr, name, &wanted.Privileges[0].Luid) != 0 &&
      AdjustTokenPrivileges(token_, FALSE, &wanted, sizeof(before_), &before_,
                            &size) != 0 &&
      // Succeeds without having assigned anything; this is how it says so.
      GetLastError() == ERROR_SUCCESS;
}

ScopedPrivilege::~ScopedPrivilege() {
  if (token_ == nullptr) {
    return;
  }
  // `before_` names the privilege only if it was switched here: one that was
  // on already is left on.
  if (held_ && before_.PrivilegeCount != 0) {
    AdjustTokenPrivileges(token_, FALSE, &before_, 0, nullptr, nullptr);
  }
  CloseHandle(token_);
}

}  // namespace fluideq_engine::setup
