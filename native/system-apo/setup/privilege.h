/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * One of an administrator's privileges, switched on for as long as this
 * object lives and put back as it was after.
 *
 * An elevated token holds the ones this program uses switched off. Left on,
 * one of them would go on answering for every later call in the same run,
 * including those that are meant to be refused.
 */
#ifndef FLUIDEQ_ENGINE_SETUP_PRIVILEGE_H
#define FLUIDEQ_ENGINE_SETUP_PRIVILEGE_H

#define WIN32_LEAN_AND_MEAN
#include <windows.h>

namespace fluideq_engine::setup {

class ScopedPrivilege {
 public:
  /** `name` spelled wide (`L"SeRestorePrivilege"`): the SDK's own macros
   * follow UNICODE, which this tree does not define. */
  explicit ScopedPrivilege(const wchar_t* name);
  ~ScopedPrivilege();
  ScopedPrivilege(const ScopedPrivilege&) = delete;
  ScopedPrivilege& operator=(const ScopedPrivilege&) = delete;

  /** False on a token that has no such privilege: one that is not elevated,
   * or a machine whose policy took it from administrators. */
  bool held() const noexcept { return held_; }

 private:
  HANDLE token_ = nullptr;
  TOKEN_PRIVILEGES before_ = {};
  bool held_ = false;
};

}  // namespace fluideq_engine::setup

#endif  // FLUIDEQ_ENGINE_SETUP_PRIVILEGE_H
