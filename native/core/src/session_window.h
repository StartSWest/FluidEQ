/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#pragma once

/**
 * The window nobody sees, which is how Windows tells a program that the
 * session is ending: a shutdown, a restart, a sign-out. Electron hears it
 * only through a window of its own, and FluidEQ's can be gone; this one is
 * there for as long as the core is.
 *
 * It is also where FluidEQ's system-wide keys are held (`keys.h`): Windows
 * gives a held key to a window, tells that window's thread of each press,
 * and takes a key only from the thread that owns the window.
 */

#ifndef NOMINMAX
#define NOMINMAX
#endif
#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#include <windows.h>

#include <functional>
#include <memory>
#include <string>
#include <vector>

#include "keys.h"

namespace feq::core {

class SessionWindow {
 public:
  /**
   * The window, or null when Windows would not make one. `session_ending`
   * runs on this thread, inside the message Windows sends, before it returns:
   * after that the process can be ended at any moment.
   */
  static std::unique_ptr<SessionWindow> create(
      HINSTANCE instance, std::function<void()> session_ending,
      std::function<void(const std::string&)> key_pressed = {});
  ~SessionWindow();
  SessionWindow(const SessionWindow&) = delete;
  SessionWindow& operator=(const SessionWindow&) = delete;

  /** From any thread: the window goes and its message loop ends. */
  void close();

  /**
   * From any thread, and back only once it is done: holds the key under its
   * name in place of whatever that name held, or lets it go for a key of 0.
   * False when Windows refuses the key (another program holds it), when
   * there are already as many keys as the core holds, after some fifty
   * thousand keys held in one run, and once the window has gone. `key_pressed` then runs on the window's thread at each press
   * of it, once however long the key is held down.
   */
  bool hold_key(const KeyAsk& ask);

 private:
  SessionWindow(std::function<void()> session_ending,
                std::function<void(const std::string&)> key_pressed);
  /** On the window's thread. */
  bool hold_here(const KeyAsk& ask);
  void let_go(const std::string& name);

  struct HeldKey {
    std::string name;
    int id = 0;
  };
  static LRESULT CALLBACK procedure(HWND window, UINT message, WPARAM w,
                                    LPARAM l);

  /** The window while it lives; its own thread only. */
  HWND window_ = nullptr;
  /** The same handle, set before any other thread exists and never cleared,
   * for posting: a post to a window already gone simply fails. */
  HWND target_ = nullptr;
  std::function<void()> session_ending_;
  std::function<void(const std::string&)> key_pressed_;
  /** The window's own thread only. */
  std::vector<HeldKey> held_;
  int next_id_ = 1;
};

}  // namespace feq::core
