/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/*
 * The GPU counters' instance names, read the way the meter reads them.
 *
 * The names are the ones this machine's counters gave on 2026-11-30 (an
 * NVIDIA adapter and an Intel one): a key that came out different for the
 * same engine would split one engine's running time into two series, and a
 * pid read wrong would hand one process's GPU to another.
 */

#include "gpu_instance.h"

#include <cstdio>
#include <string>

namespace {

int failures = 0;

void check(bool condition, const char* description) {
  std::printf("  %s %s\n", condition ? "ok  " : "FAIL", description);
  if (!condition) {
    ++failures;
  }
}

bool reads(const wchar_t* name, unsigned long expected_pid, const char* expected_key) {
  unsigned long pid = 0;
  std::string key;
  return feq_meter::split_gpu_instance(name, &pid, &key) && pid == expected_pid &&
         key == expected_key;
}

bool refuses(const wchar_t* name) {
  unsigned long pid = 0;
  std::string key;
  return !feq_meter::split_gpu_instance(name, &pid, &key);
}

}  // namespace

int main() {
  std::printf("gpu instance names\n");
  check(reads(L"pid_21632_luid_0x00000000_0x0001866E_phys_0_eng_0_engtype_3D", 21632,
              "luid_0x00000000_0x0001866E_phys_0_eng_0_engtype_3D"),
        "an engine's instance gives its process and the engine");
  check(reads(L"pid_21632_luid_0x00000000_0x00016FC1_phys_0", 21632,
              "luid_0x00000000_0x00016FC1_phys_0"),
        "a memory instance gives its process and the adapter");
  check(reads(L"pid_8_luid_0x00000000_0x0001866E_phys_0_eng_4_engtype_Copy#1", 8,
              "luid_0x00000000_0x0001866E_phys_0_eng_4_engtype_Copy"),
        "PDH's #1 for a repeated name is dropped, so both are one engine");
  check(reads(L"pid_8_luid_0x0_0x1_phys_0_eng_9_engtype_High Priority 3D", 8,
              "luid_0x0_0x1_phys_0_eng_9_engtype_High_Priority_3D"),
        "a space in a driver's engine name cannot break the reply");
  check(reads(L"pid_8_eng_engtype_a,b;c=d", 8, "eng_engtype_a_b_c_d"),
        "the reply's own separators are replaced");
  check(reads(L"pid_8_engtype_Video#Decode", 8, "engtype_Video#Decode"),
        "a # that is not PDH's counter stays");
  check(reads(L"pid_4294967295_x", 4294967295ul, "x"), "the largest pid");

  check(refuses(L"pid_4294967296_x"), "a pid past 32 bits is refused");
  check(refuses(L"_Total"), "an instance that is not a process's is refused");
  check(refuses(L"pid__luid_0x0"), "no digits after pid_ is refused");
  check(refuses(L"pid_12luid"), "digits not followed by _ are refused");
  check(refuses(L"pid_12_"), "nothing after the pid is refused");
  check(refuses(L"pid_12_#3"), "nothing but a counter after the pid is refused");
  check(refuses(L"PID_12_x"), "the prefix is matched exactly");

  if (failures != 0) {
    std::printf("%d failed\n", failures);
    return 1;
  }
  std::printf("all passed\n");
  return 0;
}
