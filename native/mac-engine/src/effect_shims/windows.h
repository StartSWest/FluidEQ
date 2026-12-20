/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * NOT Windows' header: the one question the effect's `chain_signature.cpp`
 * asks of Windows, answered by macOS.
 *
 * That file says whether a chain is the one already playing, and the level an
 * edit plays at is worked out against it (`level_prediction.h`). It is
 * compiled here exactly as `main` wrote it (`CMakeLists.txt`), so a setting
 * main adds to the signature — Punch, in 3.0 — is in the Mac's the same day.
 * All it wants from `<windows.h>` is an impulse file's size and write time,
 * which is what tells a rewritten `fluideq-convolution-*.wav` from the one
 * before it. This directory is on the include path of that one file and no
 * other, so nothing else in the Mac engine can mistake this for Windows.
 */
#ifndef FLUIDEQ_MAC_ENGINE_EFFECT_SHIMS_WINDOWS_H
#define FLUIDEQ_MAC_ENGINE_EFFECT_SHIMS_WINDOWS_H

#include <sys/stat.h>

#include <cstdint>
#include <string>

#include "posix_path.h"

struct FILETIME {
  uint32_t dwLowDateTime;
  uint32_t dwHighDateTime;
};

struct WIN32_FILE_ATTRIBUTE_DATA {
  uint32_t nFileSizeHigh;
  uint32_t nFileSizeLow;
  FILETIME ftLastWriteTime;
};

enum GET_FILEEX_INFO_LEVELS { GetFileExInfoStandard };

/**
 * Nonzero when the file is there, as Windows answers. The write time is the
 * file system's own, seconds and nanoseconds: it is only ever compared with
 * the same file's earlier answer, never read as a date.
 */
inline int GetFileAttributesExW(const wchar_t* path, GET_FILEEX_INFO_LEVELS,
                                WIN32_FILE_ATTRIBUTE_DATA* data) {
  if (path == nullptr || data == nullptr) {
    return 0;
  }
  struct stat info {};
  if (::stat(fluideq_engine::posix_path(std::wstring(path)).c_str(), &info) !=
      0) {
    return 0;
  }
  const auto size = static_cast<uint64_t>(info.st_size);
  data->nFileSizeHigh = static_cast<uint32_t>(size >> 32);
  data->nFileSizeLow = static_cast<uint32_t>(size & 0xFFFFFFFFu);
  data->ftLastWriteTime.dwHighDateTime =
      static_cast<uint32_t>(info.st_mtimespec.tv_nsec);
  data->ftLastWriteTime.dwLowDateTime =
      static_cast<uint32_t>(static_cast<uint64_t>(info.st_mtimespec.tv_sec) &
                            0xFFFFFFFFu);
  return 1;
}

#endif  // FLUIDEQ_MAC_ENGINE_EFFECT_SHIMS_WINDOWS_H
