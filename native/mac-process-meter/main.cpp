/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/*
 * The Processes list's measuring tape on a Mac: what `process-meter` is on
 * Windows, speaking its protocol (documented there), so the app's side
 * (`processMeter.ts`) is one and the same.
 *
 * Every figure is the one Activity Monitor shows. Memory is the process's
 * physical footprint, which counts each page once, so the rows add up; the
 * processor is user plus kernel time; reads and writes are what reached the
 * disk. The graphics processor is the running time its driver keeps per
 * program in the I/O registry. There is no graphics memory of its own to
 * report: the chip shares the computer's, and the footprint already counts
 * it, so both of those figures are left unread.
 *
 * It answers when asked and exits when its input closes. Nothing polls.
 */

#include <CoreFoundation/CoreFoundation.h>
#include <IOKit/IOKitLib.h>
#include <libproc.h>
#include <mach/mach_time.h>
#include <sys/proc_info.h>
#include <sys/resource.h>

#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <iostream>
#include <map>
#include <set>
#include <sstream>
#include <string>
#include <vector>

namespace {

/** Which process started each one on this machine. */
std::map<pid_t, pid_t> read_parents() {
  std::map<pid_t, pid_t> parents;
  const int expected = proc_listallpids(nullptr, 0);
  if (expected <= 0) {
    return parents;
  }
  // Room for the ones that start between the two calls.
  std::vector<pid_t> pids(static_cast<std::size_t>(expected) + 64);
  const int count = proc_listallpids(
      pids.data(), static_cast<int>(pids.size() * sizeof(pid_t)));
  pids.resize(static_cast<std::size_t>(std::max(count, 0)));
  for (const pid_t pid : pids) {
    proc_bsdshortinfo info{};
    if (proc_pidinfo(pid, PROC_PIDT_SHORTBSDINFO, 0, &info, sizeof(info)) ==
        static_cast<int>(sizeof(info))) {
      parents[pid] = static_cast<pid_t>(info.pbsi_ppid);
    }
  }
  return parents;
}

void add_started_by(pid_t parent, const std::map<pid_t, pid_t>& parents,
                    std::set<pid_t>* into) {
  for (const auto& [pid, started_by] : parents) {
    if (started_by == parent && pid != parent && into->insert(pid).second) {
      add_started_by(pid, parents, into);
    }
  }
}

std::uint64_t to_ticks(std::uint64_t mach_time) {
  static const mach_timebase_info_data_t base = [] {
    mach_timebase_info_data_t read{1, 1};
    mach_timebase_info(&read);
    return read;
  }();
  // 100 ns, through a double: the product overflows 64 bits after days.
  return static_cast<std::uint64_t>(static_cast<double>(mach_time) *
                                    base.numer / base.denom / 100.0);
}

/** "pid 123, Some Program" as 123, or 0. */
pid_t creator_of(CFTypeRef value) {
  if (value == nullptr || CFGetTypeID(value) != CFStringGetTypeID()) {
    return 0;
  }
  char text[256]{};
  if (!CFStringGetCString(static_cast<CFStringRef>(value), text, sizeof(text),
                          kCFStringEncodingUTF8)) {
    return 0;
  }
  int pid = 0;
  return std::sscanf(text, "pid %d,", &pid) == 1 ? static_cast<pid_t>(pid) : 0;
}

std::uint64_t gpu_nanoseconds(CFTypeRef usage) {
  if (usage == nullptr || CFGetTypeID(usage) != CFArrayGetTypeID()) {
    return 0;
  }
  const auto list = static_cast<CFArrayRef>(usage);
  std::uint64_t total = 0;
  for (CFIndex at = 0; at < CFArrayGetCount(list); ++at) {
    const auto entry = CFArrayGetValueAtIndex(list, at);
    if (entry == nullptr || CFGetTypeID(entry) != CFDictionaryGetTypeID()) {
      continue;
    }
    const auto time = CFDictionaryGetValue(static_cast<CFDictionaryRef>(entry),
                                           CFSTR("accumulatedGPUTime"));
    std::int64_t nanoseconds = 0;
    if (time != nullptr && CFGetTypeID(time) == CFNumberGetTypeID() &&
        CFNumberGetValue(static_cast<CFNumberRef>(time), kCFNumberSInt64Type,
                         &nanoseconds) &&
        nanoseconds > 0) {
      total += static_cast<std::uint64_t>(nanoseconds);
    }
  }
  return total;
}

/**
 * How long the graphics processor has worked for each program. Its driver
 * keeps one entry for every client that opened it, named after the process.
 */
std::map<pid_t, std::uint64_t> read_gpu_time() {
  std::map<pid_t, std::uint64_t> found;
  io_iterator_t accelerators = 0;
  if (IOServiceGetMatchingServices(kIOMainPortDefault,
                                   IOServiceMatching("IOAccelerator"),
                                   &accelerators) != KERN_SUCCESS) {
    return found;
  }
  while (const io_object_t accelerator = IOIteratorNext(accelerators)) {
    io_iterator_t clients = 0;
    if (IORegistryEntryGetChildIterator(accelerator, kIOServicePlane,
                                        &clients) == KERN_SUCCESS) {
      while (const io_object_t client = IOIteratorNext(clients)) {
        const CFTypeRef creator = IORegistryEntryCreateCFProperty(
            client, CFSTR("IOUserClientCreator"), kCFAllocatorDefault, 0);
        const CFTypeRef usage = IORegistryEntryCreateCFProperty(
            client, CFSTR("AppUsage"), kCFAllocatorDefault, 0);
        const pid_t pid = creator_of(creator);
        const std::uint64_t time = gpu_nanoseconds(usage);
        if (pid > 0 && time > 0) {
          found[pid] += time;
        }
        if (creator != nullptr) {
          CFRelease(creator);
        }
        if (usage != nullptr) {
          CFRelease(usage);
        }
        IOObjectRelease(client);
      }
      IOObjectRelease(clients);
    }
    IOObjectRelease(accelerator);
  }
  IOObjectRelease(accelerators);
  return found;
}

/** The program's file name, safe inside the reply. */
std::string name_of(pid_t pid) {
  char buffer[PROC_PIDPATHINFO_MAXSIZE]{};
  if (proc_pidpath(pid, buffer, sizeof(buffer)) <= 0) {
    return "-";
  }
  const std::string path(buffer);
  // Claude Code's own installer names each program after its version.
  if (path.find("/claude/versions/") != std::string::npos) {
    return "claude";
  }
  const std::size_t slash = path.find_last_of('/');
  std::string name = slash == std::string::npos ? path : path.substr(slash + 1);
  for (char& value : name) {
    if (value == ';' || value == '\n' || value == '\r') {
      value = ' ';
    }
  }
  return name.empty() ? "-" : name;
}

void append_entry(pid_t pid, pid_t parent,
                  const std::map<pid_t, std::uint64_t>& gpu,
                  std::string* line) {
  rusage_info_v4 used{};
  const bool known =
      proc_pid_rusage(pid, RUSAGE_INFO_V4,
                      reinterpret_cast<rusage_info_t*>(&used)) == 0;
  const auto figure = [line, known](std::uint64_t value) {
    line->push_back(' ');
    line->append(known ? std::to_string(value) : "-");
  };
  line->push_back(';');
  line->append(std::to_string(pid));
  line->push_back(' ');
  line->append(std::to_string(parent));
  figure(used.ri_phys_footprint);
  figure(used.ri_resident_size);
  figure(to_ticks(used.ri_user_time + used.ri_system_time));
  figure(used.ri_diskio_bytesread);
  figure(used.ri_diskio_byteswritten);
  // No graphics memory of its own, dedicated or shared.
  line->append(" - - ");
  const auto worked = gpu.find(pid);
  line->append(worked == gpu.end()
                   ? "-"
                   : "gpu=" + std::to_string(worked->second / 100));
  line->push_back(' ');
  line->append(name_of(pid));
}

/** One question: pids, and `c<pid>` for everything that one started too. */
std::string answer(const std::string& question) {
  const std::map<pid_t, pid_t> parents = read_parents();
  std::set<pid_t> asked;
  std::istringstream words(question);
  std::string word;
  while (words >> word) {
    const bool with_children = word.front() == 'c';
    const std::string digits = with_children ? word.substr(1) : word;
    if (digits.empty() || digits.size() > 10 ||
        digits.find_first_not_of("0123456789") != std::string::npos) {
      continue;
    }
    const auto pid = static_cast<pid_t>(std::strtoll(digits.c_str(), nullptr, 10));
    if (with_children) {
      add_started_by(pid, parents, &asked);
    } else {
      asked.insert(pid);
    }
  }
  const std::map<pid_t, std::uint64_t> gpu = read_gpu_time();
  std::string line = "v2";
  for (const pid_t pid : asked) {
    const auto parent = parents.find(pid);
    // Gone already: the list shows a dash for what was not answered.
    if (parent != parents.end()) {
      append_entry(pid, parent->second, gpu, &line);
    }
  }
  return line;
}

}  // namespace

int main() {
  std::string question;
  while (std::getline(std::cin, question)) {
    const std::string line = answer(question);
    if (std::fputs(line.c_str(), stdout) < 0 ||
        std::fputc('\n', stdout) == EOF || std::fflush(stdout) != 0) {
      break;
    }
  }
  return 0;
}
