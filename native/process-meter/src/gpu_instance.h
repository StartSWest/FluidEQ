/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/*
 * How the GPU performance counters name what they count, read without any
 * Windows in it so the reading can be tested anywhere.
 *
 * "GPU Engine" has one instance per process per engine of every adapter:
 *
 *   pid_21632_luid_0x00000000_0x0001866E_phys_0_eng_0_engtype_3D
 *
 * and "GPU Process Memory" one per process per adapter:
 *
 *   pid_21632_luid_0x00000000_0x0001866E_phys_0
 *
 * The process is the number after `pid_`; what follows it names the engine
 * (or the adapter), and is what two readings of the same engine have in
 * common. When two instances end up with one name, PDH tells them apart with
 * `#1`, `#2` on the end — the same engine counted twice, so the suffix is
 * dropped here and the caller adds the two together.
 */

#pragma once

#include <cstdint>
#include <string>

namespace feq_meter {

/*
 * Splits an instance name into its process id and the rest. False for a name
 * that does not start with `pid_<digits>_`, which is every instance that is
 * not a process's (none today, but a counter set may grow one).
 */
inline bool split_gpu_instance(const std::wstring& name, unsigned long* pid,
                               std::string* key) {
  static const wchar_t kPrefix[] = L"pid_";
  constexpr size_t kPrefixLength = 4;
  if (name.compare(0, kPrefixLength, kPrefix) != 0) {
    return false;
  }
  size_t at = kPrefixLength;
  uint64_t value = 0;
  while (at < name.size() && name[at] >= L'0' && name[at] <= L'9') {
    value = value * 10 + static_cast<uint64_t>(name[at] - L'0');
    if (value > 0xFFFFFFFFull) {
      return false;
    }
    ++at;
  }
  if (at == kPrefixLength || at >= name.size() || name[at] != L'_') {
    return false;
  }
  ++at;
  size_t end = name.size();
  const size_t hash = name.rfind(L'#');
  if (hash != std::wstring::npos && hash >= at && hash + 1 < name.size()) {
    bool digits = true;
    for (size_t i = hash + 1; i < name.size(); ++i) {
      digits = digits && name[i] >= L'0' && name[i] <= L'9';
    }
    if (digits) {
      end = hash;
    }
  }
  if (end <= at) {
    return false;
  }
  // The key travels inside a reply whose separators are space, comma, `=`
  // and `;`, and engine type names are the driver's to choose. Anything
  // outside plain ASCII is replaced too: the key is compared, never shown,
  // except for the type at its end, which is ASCII on every driver seen.
  key->clear();
  key->reserve(end - at);
  for (size_t i = at; i < end; ++i) {
    const wchar_t c = name[i];
    const bool plain = c > L' ' && c < 0x7F && c != L',' && c != L';' &&
                       c != L'=';
    key->push_back(plain ? static_cast<char>(c) : '_');
  }
  *pid = static_cast<unsigned long>(value);
  return true;
}

}  // namespace feq_meter
