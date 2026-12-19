/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "gpu_counters.h"

#define WIN32_LEAN_AND_MEAN
#include <windows.h>

#include <pdh.h>
#include <pdhmsg.h>

#include <vector>

#include "gpu_instance.h"

namespace feq_meter {

namespace {

/*
 * Every instance of one wildcard counter as of the last collection, raw.
 *
 * The array is sized by asking first. Instances can appear between that ask
 * and the read, which PDH answers with PDH_MORE_DATA; asking again with the
 * new size is the documented way through, and a few rounds are always enough
 * — a process that started in the gap is one more instance, not a stream.
 */
template <typename Visit>
void each_raw(PDH_HCOUNTER counter, Visit visit) {
  std::vector<unsigned char> buffer;
  for (int attempt = 0; attempt < 4; ++attempt) {
    DWORD size = static_cast<DWORD>(buffer.size());
    DWORD count = 0;
    const PDH_STATUS status = PdhGetRawCounterArrayW(
        counter, &size, &count,
        buffer.empty() ? nullptr
                       : reinterpret_cast<PDH_RAW_COUNTER_ITEM_W*>(buffer.data()));
    if (status == static_cast<PDH_STATUS>(PDH_MORE_DATA)) {
      buffer.assign(static_cast<size_t>(size) + 4096, 0);
      continue;
    }
    if (status != ERROR_SUCCESS || buffer.empty()) {
      return;
    }
    const auto* items = reinterpret_cast<const PDH_RAW_COUNTER_ITEM_W*>(buffer.data());
    for (DWORD i = 0; i < count; ++i) {
      if (items[i].szName != nullptr &&
          (items[i].RawValue.CStatus == PDH_CSTATUS_VALID_DATA ||
           items[i].RawValue.CStatus == PDH_CSTATUS_NEW_DATA)) {
        visit(std::wstring(items[i].szName), items[i].RawValue.FirstValue);
      }
    }
    return;
  }
}

uint64_t positive(LONGLONG value) {
  return value > 0 ? static_cast<uint64_t>(value) : 0;
}

}  // namespace

GpuCounters::~GpuCounters() {
  if (query_ != nullptr) {
    PdhCloseQuery(static_cast<PDH_HQUERY>(query_));
  }
}

bool GpuCounters::open() {
  if (tried_) {
    return query_ != nullptr;
  }
  tried_ = true;
  PDH_HQUERY query = nullptr;
  if (PdhOpenQueryW(nullptr, 0, &query) != ERROR_SUCCESS) {
    return false;
  }
  // English paths, so a German or Japanese Windows finds the same counters:
  // PdhAddCounterW takes the machine's own language.
  PDH_HCOUNTER engines = nullptr;
  PDH_HCOUNTER dedicated = nullptr;
  PDH_HCOUNTER shared = nullptr;
  const bool added =
      PdhAddEnglishCounterW(query, L"\\GPU Engine(*)\\Utilization Percentage", 0,
                            &engines) == ERROR_SUCCESS &&
      PdhAddEnglishCounterW(query, L"\\GPU Process Memory(*)\\Dedicated Usage", 0,
                            &dedicated) == ERROR_SUCCESS &&
      PdhAddEnglishCounterW(query, L"\\GPU Process Memory(*)\\Shared Usage", 0,
                            &shared) == ERROR_SUCCESS;
  if (!added) {
    PdhCloseQuery(query);
    return false;
  }
  query_ = query;
  engines_ = engines;
  dedicated_ = dedicated;
  shared_ = shared;
  return true;
}

std::map<unsigned long, GpuReading> GpuCounters::sample(
    const std::set<unsigned long>& pids) {
  std::map<unsigned long, GpuReading> readings;
  if (pids.empty() || !open() ||
      PdhCollectQueryData(static_cast<PDH_HQUERY>(query_)) != ERROR_SUCCESS) {
    return readings;
  }
  unsigned long pid = 0;
  std::string key;
  each_raw(static_cast<PDH_HCOUNTER>(engines_), [&](const std::wstring& name, LONGLONG ticks) {
    if (split_gpu_instance(name, &pid, &key) && pids.count(pid) != 0) {
      readings[pid].engine_ticks[key] += positive(ticks);
    }
  });
  each_raw(static_cast<PDH_HCOUNTER>(dedicated_), [&](const std::wstring& name, LONGLONG bytes) {
    if (split_gpu_instance(name, &pid, &key) && pids.count(pid) != 0) {
      GpuReading& reading = readings[pid];
      reading.has_memory = true;
      reading.dedicated_bytes += positive(bytes);
    }
  });
  each_raw(static_cast<PDH_HCOUNTER>(shared_), [&](const std::wstring& name, LONGLONG bytes) {
    if (split_gpu_instance(name, &pid, &key) && pids.count(pid) != 0) {
      GpuReading& reading = readings[pid];
      reading.has_memory = true;
      reading.shared_bytes += positive(bytes);
    }
  });
  return readings;
}

}  // namespace feq_meter
