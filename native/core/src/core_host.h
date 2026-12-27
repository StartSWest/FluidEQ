/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#pragma once

/**
 * What the core does, on its loop thread, with the window and the files
 * handed in as parts so a test can stand in for both.
 *
 * It holds the engine's line for as long as FluidEQ runs, whatever becomes
 * of the window: the engine's sight of FluidEQ is here from the first
 * moment, so nothing about it changes hands when a window is minimised,
 * closed to the tray or let go.
 *
 * Main connects and is told what the core holds; main sends the quit recipe
 * whenever its engine folder changes. Main ending is FluidEQ ending (a quit,
 * a crash, End task), heard as its connection closing or its process gone,
 * whichever Windows says first: the core then does what main's own quit does
 * (`engineQuitReset.ts`), which a crash and End task never ran, and ends.
 * The engine hears its line break, and passes every output through.
 *
 * It also holds FluidEQ's system-wide keys (`keys.h`): main says which, the
 * core says each time one is pressed, and what a press does is main's.
 */

#include <functional>
#include <memory>
#include <mutex>
#include <optional>
#include <string>
#include <variant>

#include "keys.h"
#include "links.h"
#include "quit_recipe.h"

namespace feq::core {

/**
 * The quit recipe, for whichever thread has to carry it out: the loop
 * thread when main has gone, or the window's thread when Windows ends the
 * session, where it has to be done before the handler returns. One at a
 * time, and each time it is asked: a main that wrote its sound once more
 * between the session ending and its own end is undone again.
 */
class QuitDuty {
 public:
  void set(std::optional<QuitRecipe> recipe);
  /** The recipe to `apply`; nothing if none was ever set. */
  void carry_out(const std::function<void(const QuitRecipe&)>& apply);

 private:
  std::mutex lock_;
  std::optional<QuitRecipe> recipe_;
};

struct HostParts {
  /** The core is ending: the window's loop ends, and the loop after it. */
  std::function<void()> close;
  std::function<void(const QuitRecipe&)> apply;
  /**
   * Holds a key system-wide under its name, in place of whatever that name
   * held; a key of 0 only lets it go. False when Windows refuses the key:
   * another program holds it.
   */
  std::function<bool(const KeyAsk&)> hold_key;
};

class CoreHost : public std::enable_shared_from_this<CoreHost> {
 public:
  /**
   * Serving main's pipe and, when `owner_pipe` is not empty, holding the
   * engine's. A failure to serve main's is the core's end; the engine's
   * line not held is told to main, which then holds it as it always did.
   */
  static std::variant<std::shared_ptr<CoreHost>, io::Failure> start(
      const std::wstring& link_pipe, const std::wstring& owner_pipe,
      std::shared_ptr<QuitDuty> duty, HostParts parts);

  CoreHost(std::shared_ptr<QuitDuty> duty, HostParts parts);

  /** Main's process ended, connected or not. Loop thread. */
  void main_ended();
  /** A key held under this name was pressed. Loop thread. */
  void key_pressed(const std::string& name);
  bool holds_engine_line() const { return line_ && line_->serving(); }
  bool main_is_here() const { return main_here_; }

 private:
  void arrived();
  void heard(const json::Value& message);
  void asked_for_key(const std::string& name, const json::Value& message);
  void engine_line_taken();
  /** What main's quit does, then the core's own end. */
  void finish();

  std::shared_ptr<QuitDuty> duty_;
  HostParts parts_;
  std::shared_ptr<EngineLine> line_;
  std::shared_ptr<MainLink> link_;
  bool ending_ = false;
  bool main_here_ = false;
};

}  // namespace feq::core
