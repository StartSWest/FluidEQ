/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/*
 * What each process has asked of the graphics card, read from the counters
 * Task Manager's own GPU columns come from.
 *
 * Per engine, the running time: "GPU Engine(*)\Utilization Percentage" is a
 * PERF_100NSEC_TIMER, whose first raw value is how long that engine has run
 * this process's work, in 100 ns ticks, since the process first used it. A
 * running total, like CPU time, so the list can work out a share over the
 * same span it works out CPU over — instead of whatever span lay between two
 * of PDH's own collections. Measured against PDH's formatted value on the
 * same two collections: identical to three decimals.
 *
 * Per adapter, the memory: "GPU Process Memory(*)\Dedicated Usage" and
 * "Shared Usage", in bytes, which are Task Manager's "Dedicated GPU memory"
 * and "Shared GPU memory" columns.
 *
 * One collection costs about a millisecond for a thousand instances, which is
 * every process on the machine: the counter set has no way to ask for a few.
 */

#pragma once

#include <cstdint>
#include <map>
#include <set>
#include <string>

namespace feq_meter {

struct GpuReading {
  bool has_memory = false;
  uint64_t dedicated_bytes = 0;
  uint64_t shared_bytes = 0;
  /* Running time per engine, 100 ns ticks, keyed by `split_gpu_instance`. */
  std::map<std::string, uint64_t> engine_ticks;
};

class GpuCounters {
 public:
  GpuCounters() = default;
  GpuCounters(const GpuCounters&) = delete;
  GpuCounters& operator=(const GpuCounters&) = delete;
  ~GpuCounters();

  /*
   * One collection, kept for the processes in `pids`. A process missing from
   * the answer used no GPU at all, or the machine has no counters for it (no
   * WDDM 2.0 driver, or the counter set refused): both read as a dash.
   */
  std::map<unsigned long, GpuReading> sample(const std::set<unsigned long>& pids);

 private:
  bool open();

  void* query_ = nullptr;
  void* engines_ = nullptr;
  void* dedicated_ = nullptr;
  void* shared_ = nullptr;
  bool tried_ = false;
};

}  // namespace feq_meter
