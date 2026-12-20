/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Microsoft's names for C library calls the shared engine uses, spelled with
 * what glibc has. Force-included ahead of the shared source that calls them
 * (see CMakeLists.txt), because that source cannot be edited here: it is part
 * of the fingerprint the recorded music measurements are held to, and one
 * changed byte in it makes every one of them stale.
 */
#ifndef FLUIDEQ_LINUX_COMPAT_MSVC_NAMES_H
#define FLUIDEQ_LINUX_COMPAT_MSVC_NAMES_H

#include <wchar.h>

/** Only ever handed ASCII file endings, so the locale's folding is enough. */
inline int _wcsicmp(const wchar_t* left, const wchar_t* right) noexcept {
  return ::wcscasecmp(left, right);
}

#endif  // FLUIDEQ_LINUX_COMPAT_MSVC_NAMES_H
