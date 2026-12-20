/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A wake can ask whether the configuration changed again, and loses nothing
 * by asking.
 *
 * An edit's level is worked out inside a wake, on up to ten seconds of music,
 * and gives way to a newer edit (`Engine::give_way_to`). The question is a
 * read of the same queue the watch waits on, so what it finds is taken off
 * that queue: this proves the watch still answers it — a write seen by the
 * question wakes the watch once more — and that with nothing written the
 * answer is no.
 */
#include <unistd.h>

#include <atomic>
#include <cstdlib>
#include <filesystem>
#include <fstream>
#include <future>
#include <stdexcept>
#include <string>

#include "dir_watch.h"
#include "graph_test_support.h"

using fluideq_engine_test::report;

namespace {

struct Directory {
  std::filesystem::path root;
  Directory() {
    std::string pattern =
        (std::filesystem::temp_directory_path() / "fluideq-mac-watch-XXXXXX")
            .string();
    const char* made = ::mkdtemp(pattern.data());
    if (made == nullptr) throw std::runtime_error("could not create test folder");
    root = made;
  }
  ~Directory() { std::filesystem::remove_all(root); }
};

void a_write_made_during_a_wake_is_seen_and_still_wakes() {
  Directory directory;
  std::atomic<int> wakes{0};
  bool quiet_before = false;
  bool seen_after = false;
  bool quiet_again = false;
  bool stopping_seen = false;
  std::promise<void> second;
  fluideq_mac::DirWatch* self = nullptr;
  fluideq_mac::DirWatch watch(
      directory.root.string(), 0,
      [&] {
        const int wake = ++wakes;
        if (wake == 1) {
          // The wake `start` makes: nothing has been written.
          quiet_before = !self->change_pending();
          stopping_seen = self->stop_requested();
          std::ofstream(directory.root / "config.txt") << "Preamp: -3 dB\n";
          seen_after = self->change_pending();
        } else if (wake == 2) {
          // The write the first wake asked about, answered by a wake of its
          // own, and asked about no longer.
          quiet_again = !self->change_pending();
          second.set_value();
        }
      },
      [] {});
  self = &watch;
  std::string error;
  CHECK(watch.start(error));
  // No clock: the second wake is what is waited for. Were the write lost to
  // the question, this would wait until the test's own time limit.
  second.get_future().wait();
  // Asked from another thread it answers no, and takes nothing off the queue.
  CHECK(!watch.change_pending());
  watch.stop();
  CHECK(quiet_before);
  CHECK(!stopping_seen);
  CHECK(seen_after);
  CHECK(quiet_again);
  CHECK(watch.stop_requested());
}

}  // namespace

int main() {
  a_write_made_during_a_wake_is_seen_and_still_wakes();
  return report();
}
