/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * An old C++ runtime in the process is found by the version it carries.
 *
 * Windows' own kernel stands in for the module, since every machine has it and
 * its version is known to be past 10; the runtimes that fault are Microsoft's
 * files and are not kept here. This test has its runtime inside, so nothing
 * has brought one in until it does.
 */

#include "../src/foreign_runtime.h"

#include <cstdio>

using fluideq_engine::module_version;
using fluideq_engine::old_runtime_in_process;
using fluideq_engine::RuntimeVersion;
using fluideq_engine::too_old_for_voice;

namespace {

int g_failures = 0;

void check_impl(bool ok, const char* expr, const char* file, int line) {
  if (!ok) {
    std::printf("  FAIL %s:%d: %s\n", file, line, expr);
    ++g_failures;
  }
}

#define CHECK(...) check_impl((__VA_ARGS__), #__VA_ARGS__, __FILE__, __LINE__)

}  // namespace

int main() {
  std::printf("foreign runtime\n\n");

  const auto kernel = module_version(GetModuleHandleW(L"kernel32.dll"));
  CHECK(kernel.has_value());
  CHECK(kernel && kernel->first >= 6);
  // The test program has no version resource at all.
  CHECK(!module_version(GetModuleHandleW(nullptr)).has_value());

  for (const unsigned minor : {0u, 25u, 29u, 30u, 39u}) {
    CHECK(too_old_for_voice(RuntimeVersion{14, minor}));
  }
  for (const unsigned minor : {40u, 44u, 52u}) {
    CHECK(!too_old_for_voice(RuntimeVersion{14, minor}));
  }
  CHECK(!too_old_for_voice(RuntimeVersion{15, 0}));

  // Nothing brought one: this program carries its own.
  CHECK(GetModuleHandleW(L"msvcp140.dll") == nullptr);
  CHECK(!old_runtime_in_process().has_value());

  std::printf(g_failures == 0 ? "all checks passed\n" : "%d failed\n",
              g_failures);
  return g_failures == 0 ? 0 : 1;
}
