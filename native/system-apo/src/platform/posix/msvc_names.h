/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The names Microsoft's C library has and no other does, for the shared
 * engine sources that use one.
 *
 * `main` is written and built on Windows, where `_wcsicmp` is simply there,
 * so a shared file can start using it and Windows' build says nothing
 * (`config.cpp`'s layer names, 3.0). This header is put in front of those
 * sources on every other platform (`-include`, in `CMakeLists.txt`), so the
 * file itself stays main's, byte for byte.
 *
 * Letters A to Z only, whatever the process locale says: every string these
 * are asked about is one FluidEQ wrote, and the engine reads its files the
 * same way in a comma-decimal locale as in any other (`number_parse.cpp`).
 */
#ifndef FLUIDEQ_ENGINE_MSVC_NAMES_H
#define FLUIDEQ_ENGINE_MSVC_NAMES_H

#ifndef _MSC_VER

inline int _wcsicmp(const wchar_t* left, const wchar_t* right) noexcept {
  const auto lower = [](wchar_t c) {
    return (c >= L'A' && c <= L'Z') ? static_cast<wchar_t>(c - L'A' + L'a') : c;
  };
  for (;; ++left, ++right) {
    const wchar_t a = lower(*left);
    const wchar_t b = lower(*right);
    if (a != b) {
      return a < b ? -1 : 1;
    }
    if (a == L'\0') {
      return 0;
    }
  }
}

#endif  // _MSC_VER

#endif  // FLUIDEQ_ENGINE_MSVC_NAMES_H
