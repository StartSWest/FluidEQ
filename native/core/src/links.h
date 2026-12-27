/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#pragma once

/**
 * The two pipes the core serves, on its loop thread.
 *
 * The engine's: `\\.\pipe\FluidEQ-Engine-Owner`, the line the FluidEQ
 * Engine holds to know FluidEQ is running (`owner_link.h`). Nothing is sent
 * either way; the connection existing is the whole message, and the core
 * ending, however it ends, is the engine hearing FluidEQ gone.
 *
 * Main's: the core's own pipe, where main hands over what a quit has to
 * undo and the core says what it holds. One JSON message a line each way.
 */

#include <functional>
#include <memory>
#include <optional>
#include <set>
#include <span>
#include <string>
#include <variant>

#include "fluideq/io/pipes.h"
#include "json.h"

namespace feq::core {

namespace io = feq::io;

class EngineLine : public std::enable_shared_from_this<EngineLine> {
 public:
  /**
   * Holds `name` for the engine: served at once or, where another FluidEQ
   * serves it (somebody signed in beside this person, each with a FluidEQ of
   * their own), once that one has let go. Given up on instead, the first of
   * two people to close FluidEQ took the engine's sight of it away from the
   * other. `taken_over` hears each time the line is taken up after such a
   * wait, for the sound to be written again: the other FluidEQ cleared the
   * engine's folder on its way out.
   */
  static std::shared_ptr<EngineLine> hold(const std::wstring& name,
                                          std::function<void()> taken_over);

  EngineLine(std::wstring name, std::function<void()> taken_over);

  bool serving() const { return server_ != nullptr; }
  std::size_t connections() const { return connections_.size(); }
  void close();

 private:
  bool serve();
  void wait_for_the_other();
  void connected(const std::shared_ptr<io::PipeStream>& connection);

  std::wstring name_;
  std::function<void()> taken_over_;
  std::shared_ptr<io::PipeServer> server_;
  std::set<std::shared_ptr<io::PipeStream>> connections_;
  /** This end of the other FluidEQ's line, while it is waited out. */
  std::shared_ptr<io::PipeStream> other_;
  bool closed_ = false;
};

class MainLink : public std::enable_shared_from_this<MainLink> {
 public:
  struct Events {
    /** Main connected; what it is told first goes here. */
    std::function<void()> arrived;
    /** A message from main, parsed. */
    std::function<void(const json::Value& message)> message;
    /** Main's connection ended, whatever it said before. */
    std::function<void()> gone;
  };

  static std::variant<std::shared_ptr<MainLink>, io::Failure> serve(
      const std::wstring& name, Events events);

  MainLink(std::shared_ptr<io::PipeServer> server, Events events);

  bool connected() const { return main_ != nullptr; }
  /** One message to main; nothing when main is not there. */
  void send(const json::Value& message);
  void close();

 private:
  void accepted(const std::shared_ptr<io::PipeStream>& connection);
  void heard(const std::shared_ptr<io::PipeStream>& connection,
             std::span<const std::uint8_t> data);

  std::shared_ptr<io::PipeServer> server_;
  Events events_;
  std::shared_ptr<io::PipeStream> main_;
  std::string pending_;
};

/** A line longer than this is not main's; the connection is dropped. */
inline constexpr std::size_t kMaxLineBytes = 1024 * 1024;

}  // namespace feq::core
