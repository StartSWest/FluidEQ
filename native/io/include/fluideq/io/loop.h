/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#pragma once

/**
 * A FluidEQ helper's one thread of work: an I/O completion port, the way
 * Node's own loop is one on Windows. Every socket, pipe and child of the
 * helper completes here, and everything it decides runs on this thread, in
 * order — so logic ported from TypeScript keeps the ordering it was written
 * against, with no lock anywhere in it. The core runs one.
 *
 * `defer` is JavaScript's microtask: work that runs once the event being
 * handled has finished, before the next one is taken.
 *
 * Nothing here waits on a clock. The loop sleeps in
 * `GetQueuedCompletionStatusEx` until Windows completes something or another
 * thread posts work.
 */

#ifndef NOMINMAX
#define NOMINMAX
#endif
#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#include <windows.h>

#include <cstdint>
#include <deque>
#include <functional>
#include <memory>
#include <mutex>
#include <optional>
#include <string>
#include <utility>
#include <variant>
#include <vector>

namespace feq::io {

/**
 * Why something failed: `code` and `syscall` are the system's words for it
 * (EADDRINUSE, listen), the ones Node puts on its errors.
 */
struct Failure {
  std::string message;
  std::string code;
  std::string syscall;
};

/** libuv's name for a Windows or Winsock error, as Node reports it. */
std::string error_name(DWORD error);

/** A failure from a system error, named the way Node names it. */
Failure system_failure(DWORD error, std::string syscall);

/** One overlapped operation in flight; the loop runs `done` when it ends. */
struct Operation : OVERLAPPED {
  explicit Operation(std::function<void(DWORD error, DWORD bytes)> then)
      : OVERLAPPED{}, done(std::move(then)) {}
  std::function<void(DWORD error, DWORD bytes)> done;
};

class Loop {
 public:
  Loop();
  ~Loop();
  Loop(const Loop&) = delete;
  Loop& operator=(const Loop&) = delete;

  /** Completions for `handle` arrive here from now on. */
  bool attach(HANDLE handle);

  /** After the event being handled: a microtask. Loop thread only. */
  void defer(std::function<void()> task);

  /** From any thread: `task` runs on the loop, as an event of its own. */
  void post(std::function<void()> task);

  /**
   * An overlapped call that was issued with `operation`: when Windows said it
   * is pending or done, its completion arrives as usual; when it failed at
   * once, nothing will arrive, so its failure is delivered as an event of its
   * own, never inside the caller (Node never reports an I/O error from inside
   * the call that started it).
   */
  void issued(Operation* operation, bool succeeded);

  /** Runs until `stop`; the exit code `stop` was given. */
  int run();
  void stop(int code);

  /**
   * Every microtask waiting, and every one they defer in turn. The loop
   * does this after each event; a test with no I/O does it by hand.
   */
  void drain_deferred();

 private:
  HANDLE port_ = nullptr;
  std::deque<std::function<void()>> deferred_;
  bool stopping_ = false;
  int code_ = 0;
};

/** The loop this thread runs; a helper has one. */
Loop& loop();
void set_loop(Loop* loop);

}  // namespace feq::io
