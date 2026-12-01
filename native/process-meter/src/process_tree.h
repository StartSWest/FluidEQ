/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/*
 * Which processes a process started, and which those started in turn.
 *
 * Who started whom is only on offer machine-wide: a snapshot of every process
 * (`CreateToolhelp32Snapshot`), which took 19 ms here with 567 processes
 * running — at four questions a second, the meter spending a twelfth of a
 * core to measure a list where the app's own processes cost less. The tree
 * can only change when a process starts or ends, and the machine's list of
 * process ids (`EnumProcesses`, 0.3 ms) says whether one did, so the snapshot
 * is taken again only when that list differs from the one the last snapshot
 * was taken beside.
 *
 * An id reused in between would leave the list the same with a different
 * process behind one of its ids. Every process the tree hands out is held to
 * the creation time it had when it was found, and one that no longer matches
 * sends the tree back to a fresh snapshot. What that cannot see is a new
 * child taking the very id of a process that ended since the last question,
 * leaving the list unchanged: that child joins at the next start or end of
 * any process on the machine, which on a working machine is seconds away.
 */

#pragma once

#include <cstdint>
#include <map>
#include <vector>

namespace feq_meter {

class ProcessTree {
 public:
  /* Reads the machine's process list, and the snapshot if that list moved. */
  void refresh();

  /*
   * Everything `root` started, and everything those started, in the order
   * found. Only a process created after its parent counts as its child:
   * Windows reuses ids, and a process whose own parent died long ago still
   * names that id — which may by now be FluidEQ's.
   */
  std::vector<unsigned long> descendants_of(unsigned long root);

  /* Who started `pid`, as of the last snapshot. */
  bool parent_of(unsigned long pid, unsigned long* parent) const;

 private:
  struct Found {
    unsigned long pid;
    uint64_t created;
  };

  void snapshot();
  std::vector<Found> walk(unsigned long root);
  bool still_the_same(const std::vector<Found>& found) const;

  std::vector<unsigned long> listed_;
  std::map<unsigned long, unsigned long> parents_;
  std::multimap<unsigned long, unsigned long> children_;
  /* Each root's descendants as of the current snapshot. */
  std::map<unsigned long, std::vector<Found>> walked_;
};

/* When the process was created, in 100 ns ticks; false when it is gone. */
bool creation_time(unsigned long pid, uint64_t* created_at);

}  // namespace feq_meter
