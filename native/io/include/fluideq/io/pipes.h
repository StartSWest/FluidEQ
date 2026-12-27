/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#pragma once

/**
 * Named pipes on a helper's loop, as Node gives them to the TypeScript: a
 * stream over an overlapped pipe (its writes queued in order and counted
 * while they wait, `writableLength`), a server that keeps instances waiting
 * so a client never finds none, and this end of a pipe somebody else serves.
 */

#include <cstddef>
#include <cstdint>
#include <functional>
#include <memory>
#include <optional>
#include <span>
#include <string>
#include <variant>
#include <vector>

#include "fluideq/io/loop.h"

namespace feq::io {

using Bytes = std::vector<std::uint8_t>;

class PipeStream : public std::enable_shared_from_this<PipeStream> {
 public:
  struct Events {
    std::function<void(std::span<const std::uint8_t>)> data;
    /** The other end closed (Node's `end`). */
    std::function<void()> end;
    /** Gone, once, with what ended it or nothing. */
    std::function<void(const std::optional<Failure>&)> closed;
  };

  /** An overlapped handle already attached to the loop. */
  explicit PipeStream(HANDLE handle);
  ~PipeStream();
  PipeStream(const PipeStream&) = delete;
  PipeStream& operator=(const PipeStream&) = delete;

  /** Starts reading; a stream that is only written never calls this. */
  void start(Events events);
  void replace_events(Events events) { events_ = std::move(events); }
  /** Hears only when it is gone: for a stream that is written, not read. */
  void watch_closed(std::function<void(const std::optional<Failure>&)> closed) {
    events_.closed = std::move(closed);
  }

  void write(Bytes bytes,
             std::function<void(const std::optional<Failure>&)> done = {});
  /** Bytes written that the other end has not taken yet. */
  std::size_t writable_length() const { return pending_bytes_; }
  /** Writes `last`, then closes this end once everything queued has gone. */
  void end(Bytes last = {});
  void destroy();
  bool destroyed() const { return closed_handle_; }

 private:
  void read();
  void close_with(std::optional<Failure> failure);
  void close_when_written();

  HANDLE handle_;
  Events events_;
  std::size_t pending_bytes_ = 0;
  std::size_t writes_in_flight_ = 0;
  bool reading_ = false;
  bool ending_ = false;
  bool closed_handle_ = false;
  bool announced_ = false;
};

class PipeServer : public std::enable_shared_from_this<PipeServer> {
 public:
  using Connected = std::function<void(std::shared_ptr<PipeStream>)>;

  /** Serves `name`; nothing else may serve it while this does. */
  static std::variant<std::shared_ptr<PipeServer>, Failure> listen(
      const std::wstring& name);

  PipeServer(std::wstring name, std::vector<HANDLE> waiting);
  ~PipeServer();
  PipeServer(const PipeServer&) = delete;
  PipeServer& operator=(const PipeServer&) = delete;

  void start(Connected connected);
  void close();

 private:
  void wait_on(HANDLE instance);
  void replenish();

  std::wstring name_;
  std::vector<HANDLE> waiting_;
  Connected connected_;
  bool closed_ = false;
};

/**
 * This end of a pipe somebody else serves, opened for reading alone: what is
 * wanted of it is to hear it end. A pipe served under another Windows account
 * grants no more than that.
 */
std::variant<std::shared_ptr<PipeStream>, Failure> connect_pipe(
    const std::wstring& name);

/** `"\\.\pipe\" + prefix + 32 random hex digits`. */
std::wstring unique_pipe_name(const std::wstring& prefix);

}  // namespace feq::io
