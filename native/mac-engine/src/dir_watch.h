/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The engine's one control thread, woken by the things that change the sound.
 *
 * The Windows effect waits on `FindFirstChangeNotification` and a stop event,
 * and nothing else. This is the same shape on kqueue: the configuration
 * directory changing (the app writes every file by renaming a finished copy
 * into place, which is a write to the directory), the parent process exiting,
 * and a user event any thread can raise — the output device changing, which
 * Core Audio reports on a thread of its own where nothing heavy may run.
 *
 * No timeout, no poll, no sleep: a Mac whose configuration does not change
 * pays nothing for having the engine running.
 */
#ifndef FLUIDEQ_MAC_ENGINE_DIR_WATCH_H
#define FLUIDEQ_MAC_ENGINE_DIR_WATCH_H

#include <sys/event.h>
#include <sys/types.h>

#include <atomic>
#include <functional>
#include <string>
#include <thread>

namespace fluideq_mac {

class DirWatch {
 public:
  /**
   * `on_wake` runs on the watch thread for every change and every `wake()`;
   * `on_parent_exit` once, when `parent_pid` exits.
   */
  DirWatch(std::string directory, pid_t parent_pid,
           std::function<void()> on_wake,
           std::function<void()> on_parent_exit);
  ~DirWatch();
  DirWatch(const DirWatch&) = delete;
  DirWatch& operator=(const DirWatch&) = delete;

  /** Opens the queue and starts the thread; the first wake is immediate. */
  bool start(std::string& error);

  /** Any thread, including a Core Audio notification. Never blocks. */
  void wake() noexcept;

  /** Any thread but the watch thread. Returns once the thread has ended. */
  void stop() noexcept;

  /**
   * The watch thread, from inside `on_wake`: whether the directory has
   * changed again since this wake began. Asked, never waited for — the
   * effect's own `change_pending`, a zero wait on its change notification.
   * A level being worked out gives way to it, because a newer edit makes
   * that level worthless and is about to be heard. Whatever is found is kept
   * and answered by the next wake, so nothing asked here is ever lost. False
   * from any other thread.
   */
  bool change_pending() noexcept;

  /**
   * The watch thread, likewise: `stop()` has been asked for, or the parent
   * has gone — either way there is nobody left to finish the work for.
   */
  bool stop_requested() noexcept;

 private:
  void run();
  bool open_directory() noexcept;
  /** Takes what the queue already holds, without waiting, into `carried_`. */
  void look() noexcept;

  std::string directory_;
  pid_t parent_pid_;
  std::function<void()> on_wake_;
  std::function<void()> on_parent_exit_;
  int queue_ = -1;
  int directory_fd_ = -1;
  std::atomic<bool> stopping_{false};
  std::thread thread_;
  /**
   * The watch thread, said by itself as it starts. `thread_` cannot be asked:
   * the thread may already be running while `start` is still assigning it.
   */
  std::atomic<std::thread::id> watching_thread_{};
  /**
   * Events `look` took off the queue while a wake was running, for the next
   * turn of `run` to answer; watch thread only. Sixteen is more than the
   * three kinds there are — each is reported once however often it fires —
   * and a full array simply stops `look` taking more.
   */
  static constexpr int kCarried = 16;
  struct kevent carried_[kCarried] {};
  int carried_count_ = 0;
  bool carried_change_ = false;
  bool carried_exit_ = false;
};

}  // namespace fluideq_mac

#endif  // FLUIDEQ_MAC_ENGINE_DIR_WATCH_H
