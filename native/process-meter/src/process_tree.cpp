/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "process_tree.h"

#define WIN32_LEAN_AND_MEAN
#include <windows.h>

#include <psapi.h>
#include <tlhelp32.h>

#include <algorithm>
#include <set>

namespace feq_meter {

namespace {

uint64_t ticks(const FILETIME& time) {
  return (static_cast<uint64_t>(time.dwHighDateTime) << 32) | time.dwLowDateTime;
}

/* Every process id on the machine, sorted; empty if Windows would not say. */
std::vector<unsigned long> listed_now() {
  std::vector<DWORD> ids(1024);
  for (int attempt = 0; attempt < 8; ++attempt) {
    DWORD bytes = 0;
    if (EnumProcesses(ids.data(), static_cast<DWORD>(ids.size() * sizeof(DWORD)),
                      &bytes) == 0) {
      return {};
    }
    const size_t count = bytes / sizeof(DWORD);
    // A full buffer may have been cut short; the documented answer is to ask
    // again with more room.
    if (count < ids.size()) {
      std::vector<unsigned long> listed(ids.begin(), ids.begin() + static_cast<ptrdiff_t>(count));
      std::sort(listed.begin(), listed.end());
      return listed;
    }
    ids.resize(ids.size() * 2);
  }
  return {};
}

}  // namespace

bool creation_time(unsigned long pid, uint64_t* created_at) {
  const HANDLE process = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, FALSE, pid);
  if (process == nullptr) {
    return false;
  }
  FILETIME created{}, exited{}, kernel{}, user{};
  const bool known = GetProcessTimes(process, &created, &exited, &kernel, &user) != 0;
  CloseHandle(process);
  *created_at = ticks(created);
  return known;
}

void ProcessTree::snapshot() {
  parents_.clear();
  children_.clear();
  walked_.clear();
  const HANDLE snapshot = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
  if (snapshot == INVALID_HANDLE_VALUE) {
    return;
  }
  PROCESSENTRY32W entry{};
  entry.dwSize = sizeof(entry);
  for (BOOL more = Process32FirstW(snapshot, &entry); more != FALSE;
       more = Process32NextW(snapshot, &entry)) {
    parents_[entry.th32ProcessID] = entry.th32ParentProcessID;
    if (entry.th32ProcessID != entry.th32ParentProcessID) {
      children_.emplace(entry.th32ParentProcessID, entry.th32ProcessID);
    }
  }
  CloseHandle(snapshot);
}

void ProcessTree::refresh() {
  std::vector<unsigned long> listed = listed_now();
  // An empty list is Windows refusing, not a machine with no processes; the
  // snapshot is the only answer left then, every time.
  if (listed.empty() || listed != listed_) {
    listed_ = std::move(listed);
    snapshot();
  }
}

bool ProcessTree::still_the_same(const std::vector<Found>& found) const {
  return std::all_of(found.begin(), found.end(), [](const Found& one) {
    uint64_t created = 0;
    return creation_time(one.pid, &created) && created == one.created;
  });
}

std::vector<ProcessTree::Found> ProcessTree::walk(unsigned long root) {
  std::vector<Found> found;
  uint64_t root_created = 0;
  if (!creation_time(root, &root_created)) {
    return found;
  }
  // The visited set is for creation times that tie, where the rule above
  // cannot keep a reused id from closing the tree into a loop.
  std::set<unsigned long> visited{root};
  std::vector<Found> pending{{root, root_created}};
  while (!pending.empty()) {
    const Found parent = pending.back();
    pending.pop_back();
    const auto range = children_.equal_range(parent.pid);
    for (auto it = range.first; it != range.second; ++it) {
      const unsigned long child = it->second;
      uint64_t created = 0;
      if (visited.count(child) == 0 && creation_time(child, &created) &&
          created >= parent.created) {
        visited.insert(child);
        found.push_back({child, created});
        pending.push_back({child, created});
      }
    }
  }
  return found;
}

std::vector<unsigned long> ProcessTree::descendants_of(unsigned long root) {
  auto known = walked_.find(root);
  if (known != walked_.end() && !still_the_same(known->second)) {
    // An id in the tree now belongs to another process: the list matched
    // only by chance, and the snapshot is out of date.
    snapshot();
    known = walked_.end();
  }
  if (known == walked_.end()) {
    known = walked_.emplace(root, walk(root)).first;
  }
  std::vector<unsigned long> pids;
  pids.reserve(known->second.size());
  for (const Found& one : known->second) {
    pids.push_back(one.pid);
  }
  return pids;
}

bool ProcessTree::parent_of(unsigned long pid, unsigned long* parent) const {
  const auto found = parents_.find(pid);
  if (found == parents_.end()) {
    return false;
  }
  *parent = found->second;
  return true;
}

}  // namespace feq_meter
