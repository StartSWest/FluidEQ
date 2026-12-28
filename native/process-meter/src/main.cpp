/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/*
 * The Processes list's measuring tape: what each of FluidEQ's processes costs,
 * in the terms Task Manager uses.
 *
 * Electron reports a working set, and a working set counts every shared page
 * — Chromium's own DLLs, mapped into every one of its processes — once per
 * process that touches it. Summed over nine processes that overstated the
 * app's memory by 800 MB of a measured 2.8 GB: the total the list exists to
 * give was forty percent fiction. The private working set is what each
 * process alone holds in RAM, it sums without counting anything twice, and it
 * is what Task Manager's Memory column shows. Node cannot ask for it, so this
 * does.
 *
 * CPU comes from the same call for every row — kernel plus user time from
 * `GetProcessTimes` — so the column adds up across processes Electron measures,
 * processes it does not (the DSP host, the lighting helper) and Windows' own
 * audio service, instead of mixing three clocks.
 *
 * Reads and writes come from `GetProcessIoCounters`, the same figures as Task
 * Manager's "I/O read bytes" and "I/O write bytes" columns. They are NOT its
 * Disk column: that one is the file systems' own count of what reached the
 * disk, which Windows hands only to a program running as administrator (Task
 * Manager raises itself; `SystemFullProcessInformation` answers this one
 * ACCESS_DENIED), and these count every read and write the process makes —
 * files, but also pipes, so the app's processes talking to each other.
 *
 * The graphics card's figures come from the counters behind Task Manager's
 * GPU columns (`gpu_counters.h`).
 *
 * Every figure of one question is read at one moment, and every rate is left
 * to the list as a running total, so the list works out CPU, reads and writes
 * and each GPU engine over the one same span.
 *
 * It also answers which programs a process started, and which those started
 * in turn. The app starts helpers of its own — the output and game watchers,
 * the audio sharing capture under its helper, the console host
 * Windows gives every console program, a chat's Claude Code and whatever that
 * runs — that nothing in Electron knows about, and a list that only shows the
 * processes somebody remembered to register misses the next one added.
 *
 * The protocol is one line each way, and nothing happens between them:
 *
 *   in:  pid pid c<pid> ...\n        c<pid>: also everything <pid> started,
 *                                    and everything those started
 *   out: v2;entry;entry...\n
 *   entry: pid parent private working cpu read write dedicated shared gpu name
 *
 * `v2` is the version of the line: an app that does not find it is talking to
 * an older meter and keeps Electron's own figures rather than misreading
 * columns. `parent` is the pid that started it; `private`, `working`, `read`,
 * `write` (all I/O since the process started), `dedicated` and `shared` (GPU
 * memory) are bytes; `cpu` is 100 ns ticks since the process started; `gpu` is
 * `-` or `key=ticks,key=ticks`, each engine's running time in 100 ns ticks;
 * `name` is the executable's file name and runs to the end of the entry. Any
 * figure that could not be read is `-`. Each process appears once. The
 * process exits when its input closes, which is also what happens when
 * FluidEQ ends however it ends — no parent watching, no timer.
 */

#define WIN32_LEAN_AND_MEAN
#include <windows.h>

#include <psapi.h>

#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <map>
#include <set>
#include <string>
#include <vector>

#include "../../common/inherited_pipes.h"
#include "gpu_counters.h"
#include "process_tree.h"

namespace {

uint64_t ticks(const FILETIME& time) {
  return (static_cast<uint64_t>(time.dwHighDateTime) << 32) | time.dwLowDateTime;
}

void append_figure(std::string* line, bool known, uint64_t value) {
  line->push_back(' ');
  if (known) {
    line->append(std::to_string(value));
  } else {
    line->push_back('-');
  }
}

/*
 * A file name as UTF-8, safe inside the reply: the entry and line separators
 * are the only characters it could otherwise break the protocol with, and a
 * file name may legally contain a semicolon.
 */
std::string reply_name(const wchar_t* name) {
  if (name == nullptr || name[0] == L'\0') {
    return "-";
  }
  const int size = WideCharToMultiByte(CP_UTF8, 0, name, -1, nullptr, 0, nullptr, nullptr);
  if (size <= 1) {
    return "-";
  }
  std::string text(static_cast<size_t>(size), '\0');
  WideCharToMultiByte(CP_UTF8, 0, name, -1, text.data(), size, nullptr, nullptr);
  text.resize(static_cast<size_t>(size - 1));
  for (char& character : text) {
    if (character == ';' || character == '\n' || character == '\r') {
      character = '_';
    }
  }
  return text;
}

std::string executable_name(HANDLE process) {
  wchar_t path[MAX_PATH]{};
  DWORD length = MAX_PATH;
  if (QueryFullProcessImageNameW(process, 0, path, &length) == 0 || length == 0) {
    return "-";
  }
  const wchar_t* name = path;
  for (const wchar_t* at = path; *at != L'\0'; ++at) {
    if (*at == L'\\' || *at == L'/') {
      name = at + 1;
    }
  }
  return reply_name(name);
}

void append_gpu(std::string* line, const feq_meter::GpuReading* gpu) {
  if (gpu == nullptr || !gpu->has_memory) {
    line->append(" - -");
  } else {
    append_figure(line, true, gpu->dedicated_bytes);
    append_figure(line, true, gpu->shared_bytes);
  }
  line->push_back(' ');
  // Only engines that have run anything. A process holds an instance for
  // every engine of every adapter it opened — 28 for the GPU process on a
  // machine with two adapters, nearly all at zero — and an engine's running
  // time starts at zero, so an engine missing from one answer and present in
  // the next is read by the list as having been at zero before.
  bool first = true;
  static const std::map<std::string, uint64_t> kNone;
  for (const auto& [key, running] : gpu == nullptr ? kNone : gpu->engine_ticks) {
    if (running == 0) {
      continue;
    }
    if (!first) {
      line->push_back(',');
    }
    first = false;
    line->append(key);
    line->push_back('=');
    line->append(std::to_string(running));
  }
  if (first) {
    line->push_back('-');
  }
}

void measure(unsigned long pid, unsigned long parent, bool has_parent,
             const feq_meter::GpuReading* gpu, std::string* line) {
  line->append(std::to_string(pid));
  append_figure(line, has_parent, parent);
  const HANDLE process = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, FALSE, pid);
  if (process == nullptr) {
    line->append(" - - - - -");
    append_gpu(line, gpu);
    line->append(" -");
    return;
  }

  // The private working set needs the EX2 counters, which Windows 10 before
  // 21H2 does not fill in; there the call fails and the figure is a dash
  // rather than a working set passed off as private.
  PROCESS_MEMORY_COUNTERS_EX2 extended{};
  extended.cb = sizeof(extended);
  const bool has_private =
      GetProcessMemoryInfo(process, reinterpret_cast<PPROCESS_MEMORY_COUNTERS>(&extended),
                           sizeof(extended)) != 0;
  PROCESS_MEMORY_COUNTERS basic{};
  basic.cb = sizeof(basic);
  const bool has_working = has_private ||
      GetProcessMemoryInfo(process, &basic, sizeof(basic)) != 0;
  append_figure(line, has_private, static_cast<uint64_t>(extended.PrivateWorkingSetSize));
  append_figure(line, has_working,
                static_cast<uint64_t>(has_private ? extended.WorkingSetSize : basic.WorkingSetSize));

  FILETIME created{}, exited{}, kernel{}, user{};
  const bool has_cpu = GetProcessTimes(process, &created, &exited, &kernel, &user) != 0;
  append_figure(line, has_cpu, has_cpu ? ticks(kernel) + ticks(user) : 0);

  IO_COUNTERS io{};
  const bool has_io = GetProcessIoCounters(process, &io) != 0;
  append_figure(line, has_io, io.ReadTransferCount);
  append_figure(line, has_io, io.WriteTransferCount);

  append_gpu(line, gpu);
  line->push_back(' ');
  line->append(executable_name(process));
  CloseHandle(process);
}

}  // namespace

int main() {
  feq::close_inherited_pipes();
  feq_meter::GpuCounters gpu;
  feq_meter::ProcessTree tree;
  std::string request;
  std::string reply;
  int character = 0;
  while ((character = std::fgetc(stdin)) != EOF) {
    if (character != '\n') {
      if (request.size() < 4096) {
        request.push_back(static_cast<char>(character));
      }
      continue;
    }
    tree.refresh();
    std::vector<unsigned long> pids;
    const char* cursor = request.c_str();
    while (*cursor != '\0') {
      const bool children = *cursor == 'c';
      const char* digits = children ? cursor + 1 : cursor;
      char* end = nullptr;
      const unsigned long pid = std::strtoul(digits, &end, 10);
      if (end == digits) {
        ++cursor;
        continue;
      }
      if (children) {
        const std::vector<unsigned long> found = tree.descendants_of(pid);
        pids.insert(pids.end(), found.begin(), found.end());
      } else {
        pids.push_back(pid);
      }
      cursor = end;
    }
    const std::set<unsigned long> asked(pids.begin(), pids.end());
    // The graphics counters first and the per-process figures straight after,
    // so all of one answer describes one moment.
    const std::map<unsigned long, feq_meter::GpuReading> graphics = gpu.sample(asked);
    reply.assign("v2");
    std::set<unsigned long> answered;
    for (const unsigned long pid : pids) {
      if (!answered.insert(pid).second) {
        continue;
      }
      reply.push_back(';');
      unsigned long parent = 0;
      const bool has_parent = tree.parent_of(pid, &parent);
      const auto reading = graphics.find(pid);
      measure(pid, parent, has_parent, reading == graphics.end() ? nullptr : &reading->second,
              &reply);
    }
    reply.push_back('\n');
    std::fwrite(reply.data(), 1, reply.size(), stdout);
    std::fflush(stdout);
    request.clear();
  }
  return 0;
}
