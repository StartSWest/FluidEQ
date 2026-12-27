/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "links.h"

#include <algorithm>

namespace feq::core {

std::shared_ptr<EngineLine> EngineLine::hold(const std::wstring& name,
                                             std::function<void()> taken_over) {
  auto line = std::make_shared<EngineLine>(name, std::move(taken_over));
  if (!line->serve()) {
    line->wait_for_the_other();
  }
  return line;
}

EngineLine::EngineLine(std::wstring name, std::function<void()> taken_over)
    : name_(std::move(name)), taken_over_(std::move(taken_over)) {}

bool EngineLine::serve() {
  auto listening = io::PipeServer::listen(name_);
  if (listening.index() == 1) {
    return false;
  }
  server_ = std::get<0>(listening);
  std::weak_ptr<EngineLine> weak = shared_from_this();
  server_->start([weak](std::shared_ptr<io::PipeStream> connection) {
    if (const auto self = weak.lock()) {
      self->connected(connection);
    } else {
      connection->destroy();
    }
  });
  return true;
}

void EngineLine::wait_for_the_other() {
  const auto taken = [this] {
    if (taken_over_) {
      taken_over_();
    }
  };
  auto connecting = io::connect_pipe(name_);
  if (connecting.index() == 1) {
    // Gone between the listen that found it and this: free to be served.
    // Anything else (a program that holds the name and answers nobody, or
    // every instance of the other's taken this instant) leaves the engine
    // as blind to this FluidEQ as it was before the line existed.
    if (serve()) {
      taken();
    }
    return;
  }
  other_ = std::get<0>(connecting);
  std::weak_ptr<EngineLine> weak = shared_from_this();
  // The other FluidEQ sends nothing; its end closing is all that is heard.
  other_->start(io::PipeStream::Events{
      [](std::span<const std::uint8_t>) {},
      {},
      [weak, taken](const std::optional<io::Failure>&) {
        const auto self = weak.lock();
        if (!self || self->closed_) {
          return;
        }
        self->other_.reset();
        if (self->serve()) {
          taken();
        } else {
          // A third FluidEQ had it first: waited out in its turn.
          self->wait_for_the_other();
        }
      }});
}

void EngineLine::connected(const std::shared_ptr<io::PipeStream>& connection) {
  connections_.insert(connection);
  std::weak_ptr<EngineLine> weak = shared_from_this();
  std::weak_ptr<io::PipeStream> weak_connection = connection;
  // The engine never writes; whatever arrives is dropped. A connection that
  // ends (an engine unloading mid-read) ends alone.
  connection->start(io::PipeStream::Events{
      [](std::span<const std::uint8_t>) {},
      {},
      [weak, weak_connection](const std::optional<io::Failure>&) {
        const auto self = weak.lock();
        const auto gone = weak_connection.lock();
        if (self && gone) {
          self->connections_.erase(gone);
        }
      }});
}

void EngineLine::close() {
  closed_ = true;
  if (server_) {
    server_->close();
    server_.reset();
  }
  if (other_) {
    const auto other = std::move(other_);
    other->replace_events(io::PipeStream::Events{});
    other->destroy();
  }
  auto connections = std::move(connections_);
  connections_.clear();
  for (const auto& connection : connections) {
    connection->destroy();
  }
}

std::variant<std::shared_ptr<MainLink>, io::Failure> MainLink::serve(
    const std::wstring& name, Events events) {
  auto listening = io::PipeServer::listen(name);
  if (listening.index() == 1) {
    return std::get<1>(listening);
  }
  auto link = std::make_shared<MainLink>(std::get<0>(listening), std::move(events));
  std::weak_ptr<MainLink> weak = link;
  link->server_->start([weak](std::shared_ptr<io::PipeStream> connection) {
    if (const auto self = weak.lock()) {
      self->accepted(connection);
    } else {
      connection->destroy();
    }
  });
  return link;
}

MainLink::MainLink(std::shared_ptr<io::PipeServer> server, Events events)
    : server_(std::move(server)), events_(std::move(events)) {}

void MainLink::accepted(const std::shared_ptr<io::PipeStream>& connection) {
  // One main to a core (`main.cpp`): a second connection is not it, and is
  // turned away without a word to the first.
  if (main_) {
    connection->destroy();
    return;
  }
  main_ = connection;
  pending_.clear();
  std::weak_ptr<MainLink> weak = shared_from_this();
  std::weak_ptr<io::PipeStream> weak_connection = connection;
  connection->start(io::PipeStream::Events{
      [weak, weak_connection](std::span<const std::uint8_t> data) {
        const auto self = weak.lock();
        const auto open = weak_connection.lock();
        if (self && open) {
          self->heard(open, data);
        }
      },
      {},
      [weak, weak_connection](const std::optional<io::Failure>&) {
        const auto self = weak.lock();
        const auto closed = weak_connection.lock();
        if (self && closed && self->main_ == closed) {
          self->main_.reset();
          self->pending_.clear();
          if (self->events_.gone) {
            self->events_.gone();
          }
        }
      }});
  if (events_.arrived) {
    events_.arrived();
  }
}

void MainLink::heard(const std::shared_ptr<io::PipeStream>& connection,
                     std::span<const std::uint8_t> data) {
  if (connection != main_) {
    return;
  }
  pending_.append(data.begin(), data.end());
  std::size_t start = 0;
  for (;;) {
    const std::size_t end = pending_.find('\n', start);
    if (end == std::string::npos) {
      break;
    }
    const auto message =
        json::parse(std::string_view(pending_).substr(start, end - start));
    start = end + 1;
    if (message && message->is_object() && events_.message) {
      events_.message(*message);
    }
    if (connection != main_) {
      // A message that ended the link takes what followed it along.
      return;
    }
  }
  pending_.erase(0, start);
  if (pending_.size() > kMaxLineBytes) {
    connection->destroy();
  }
}

void MainLink::send(const json::Value& message) {
  if (!main_) {
    return;
  }
  std::string line = json::stringify(message);
  line.push_back('\n');
  main_->write(io::Bytes(line.begin(), line.end()));
}

void MainLink::close() {
  server_->close();
  if (main_) {
    const auto old = std::move(main_);
    old->replace_events(io::PipeStream::Events{});
    old->destroy();
  }
}

}  // namespace feq::core
