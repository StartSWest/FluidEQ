/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "foreign_runtime.h"

#include <cstring>

namespace fluideq_engine {
namespace {

/**
 * `VS_VERSIONINFO` up to its fixed part: three words, the key
 * "VS_VERSION_INFO" with its terminator, and padding to a multiple of four.
 */
constexpr DWORD kFixedInfoAt = 40;

/** From this one a mutex needs no call to set itself up (Visual Studio 17.10). */
constexpr RuntimeVersion kSelfMadeMutexes{14, 40};

}  // namespace

std::optional<RuntimeVersion> module_version(HMODULE module) {
  // Read from the module as it is loaded, not from its file: the file may
  // have been replaced since, and what runs is what was loaded.
  const HRSRC found = FindResourceW(module, MAKEINTRESOURCEW(VS_VERSION_INFO),
                                    MAKEINTRESOURCEW(16));  // RT_VERSION
  if (found == nullptr ||
      SizeofResource(module, found) < kFixedInfoAt + sizeof(VS_FIXEDFILEINFO)) {
    return std::nullopt;
  }
  const HGLOBAL loaded = LoadResource(module, found);
  const auto* bytes = loaded == nullptr
      ? nullptr
      : static_cast<const unsigned char*>(LockResource(loaded));
  if (bytes == nullptr) return std::nullopt;
  VS_FIXEDFILEINFO info{};
  std::memcpy(&info, bytes + kFixedInfoAt, sizeof(info));
  if (info.dwSignature != VS_FFI_SIGNATURE) return std::nullopt;
  return RuntimeVersion{HIWORD(info.dwFileVersionMS),
                        LOWORD(info.dwFileVersionMS)};
}

bool too_old_for_voice(RuntimeVersion version) {
  return version < kSelfMadeMutexes;
}

std::optional<RuntimeVersion> old_runtime_in_process() {
  const HMODULE runtime = GetModuleHandleW(L"msvcp140.dll");
  if (runtime == nullptr) return std::nullopt;
  const auto version = module_version(runtime);
  return version && too_old_for_voice(*version) ? version : std::nullopt;
}

}  // namespace fluideq_engine
