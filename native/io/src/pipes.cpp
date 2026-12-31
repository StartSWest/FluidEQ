/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "fluideq/io/pipes.h"

#include <bcrypt.h>

#include <algorithm>
#include <array>
#include <cstdlib>

namespace feq::io {
namespace {

constexpr DWORD kPipeBytes = 64 * 1024;
/** Instances kept waiting, as libuv keeps them: a client that connects
 * while the last one is being replaced finds another, never none. */
constexpr std::size_t kWaitingInstances = 4;

struct ReadOperation : Operation {
  using Operation::Operation;
  std::array<std::uint8_t, kPipeBytes> buffer{};
};

struct WriteOperation : Operation {
  using Operation::Operation;
  Bytes bytes;
};

HANDLE new_instance(const std::wstring& name, bool first) {
  return CreateNamedPipeW(
      name.c_str(),
      PIPE_ACCESS_DUPLEX | FILE_FLAG_OVERLAPPED |
          (first ? FILE_FLAG_FIRST_PIPE_INSTANCE : 0),
      PIPE_TYPE_BYTE | PIPE_READMODE_BYTE | PIPE_WAIT |
          PIPE_REJECT_REMOTE_CLIENTS,
      PIPE_UNLIMITED_INSTANCES, kPipeBytes, kPipeBytes, 0, nullptr);
}

}  // namespace

std::wstring unique_pipe_name(const std::wstring& prefix) {
  std::array<std::uint8_t, 16> bytes{};
  if (BCryptGenRandom(nullptr, bytes.data(), static_cast<ULONG>(bytes.size()),
                      BCRYPT_USE_SYSTEM_PREFERRED_RNG) < 0) {
    // A name nobody can guess is the pipe's whole lock; without the
    // system's randomness there is no safe name to give.
    std::abort();
  }
  constexpr std::wstring_view kHex = L"0123456789abcdef";
  std::wstring name = L"\\\\.\\pipe\\" + prefix;
  for (const std::uint8_t byte : bytes) {
    name.push_back(kHex[byte >> 4]);
    name.push_back(kHex[byte & 0x0F]);
  }
  return name;
}

PipeStream::PipeStream(HANDLE handle) : handle_(handle) {}

PipeStream::~PipeStream() {
  if (!closed_handle_) {
    CloseHandle(handle_);
  }
}

void PipeStream::start(Events events) {
  events_ = std::move(events);
  read();
}

void PipeStream::read() {
  if (reading_ || closed_handle_) {
    return;
  }
  reading_ = true;
  auto self = shared_from_this();
  auto* operation = new ReadOperation(nullptr);
  operation->done = [self, operation](DWORD error, DWORD bytes) {
    self->reading_ = false;
    if (self->closed_handle_) {
      return;
    }
    if (error == ERROR_BROKEN_PIPE || error == ERROR_PIPE_NOT_CONNECTED ||
        error == ERROR_NO_DATA) {
      if (const auto ended = self->events_.end) {
        ended();
      }
      self->close_with(std::nullopt);
      return;
    }
    if (error != ERROR_SUCCESS) {
      self->close_with(system_failure(error, "read"));
      return;
    }
    if (bytes > 0) {
      const Bytes data(operation->buffer.begin(),
                       operation->buffer.begin() + bytes);
      if (const auto heard = self->events_.data) {
        heard(data);
      }
    }
    self->read();
  };
  loop().issued(operation,
                ReadFile(handle_, operation->buffer.data(),
                         static_cast<DWORD>(operation->buffer.size()), nullptr,
                         operation) != FALSE);
}

void PipeStream::write(
    Bytes bytes, std::function<void(const std::optional<Failure>&)> done) {
  if (closed_handle_ || ending_) {
    if (done) {
      loop().post([done] { done(system_failure(ERROR_NO_DATA, "write")); });
    }
    return;
  }
  const std::size_t size = bytes.size();
  pending_bytes_ += size;
  writes_in_flight_ += 1;
  auto self = shared_from_this();
  auto* operation = new WriteOperation(nullptr);
  operation->bytes = std::move(bytes);
  operation->done = [self, size, done](DWORD error, DWORD) {
    self->pending_bytes_ -= size;
    self->writes_in_flight_ -= 1;
    const std::optional<Failure> failure =
        error == ERROR_SUCCESS ? std::nullopt
                               : std::optional(system_failure(error, "write"));
    if (done) {
      done(failure);
    }
    if (failure) {
      self->close_with(failure);
      return;
    }
    self->close_when_written();
  };
  loop().issued(operation,
                WriteFile(handle_, operation->bytes.data(),
                          static_cast<DWORD>(operation->bytes.size()), nullptr,
                          operation) != FALSE);
}

void PipeStream::end(Bytes last) {
  if (ending_ || closed_handle_) {
    return;
  }
  if (!last.empty()) {
    write(std::move(last));
  }
  ending_ = true;
  close_when_written();
}

void PipeStream::close_when_written() {
  if (ending_ && writes_in_flight_ == 0 && !closed_handle_) {
    close_with(std::nullopt);
  }
}

void PipeStream::destroy() { close_with(std::nullopt); }

void PipeStream::close_with(std::optional<Failure> failure) {
  if (closed_handle_) {
    return;
  }
  closed_handle_ = true;
  CancelIoEx(handle_, nullptr);
  CloseHandle(handle_);
  if (announced_) {
    return;
  }
  announced_ = true;
  auto self = shared_from_this();
  loop().post([self, failure = std::move(failure)] {
    if (const auto closed = self->events_.closed) {
      closed(failure);
    }
    self->events_ = Events{};
  });
}

std::variant<std::shared_ptr<PipeServer>, Failure> PipeServer::listen(
    const std::wstring& name) {
  std::vector<HANDLE> waiting;
  for (std::size_t made = 0; made < kWaitingInstances; made += 1) {
    const HANDLE instance = new_instance(name, made == 0);
    if (instance == INVALID_HANDLE_VALUE || !loop().attach(instance)) {
      const DWORD error = GetLastError();
      if (instance != INVALID_HANDLE_VALUE) {
        CloseHandle(instance);
      }
      for (const HANDLE made_instance : waiting) {
        CloseHandle(made_instance);
      }
      return system_failure(error, "listen");
    }
    waiting.push_back(instance);
  }
  return std::make_shared<PipeServer>(name, std::move(waiting));
}

PipeServer::PipeServer(std::wstring name, std::vector<HANDLE> waiting)
    : name_(std::move(name)), waiting_(std::move(waiting)) {}

PipeServer::~PipeServer() { close(); }

void PipeServer::start(Connected connected) {
  connected_ = std::move(connected);
  const auto instances = waiting_;
  for (const HANDLE instance : instances) {
    wait_on(instance);
  }
}

void PipeServer::wait_on(HANDLE instance) {
  std::weak_ptr<PipeServer> weak = shared_from_this();
  auto* operation = new Operation([weak, instance](DWORD error, DWORD) {
    const auto self = weak.lock();
    if (!self || self->closed_) {
      return;
    }
    std::erase(self->waiting_, instance);
    if (error != ERROR_SUCCESS && error != ERROR_PIPE_CONNECTED) {
      CloseHandle(instance);
      self->replenish();
      return;
    }
    self->replenish();
    if (self->connected_) {
      self->connected_(std::make_shared<PipeStream>(instance));
    } else {
      CloseHandle(instance);
    }
  });
  loop().issued(operation, ConnectNamedPipe(instance, operation) != FALSE);
}

void PipeServer::replenish() {
  if (closed_) {
    return;
  }
  const HANDLE instance = new_instance(name_, false);
  if (instance == INVALID_HANDLE_VALUE || !loop().attach(instance)) {
    if (instance != INVALID_HANDLE_VALUE) {
      CloseHandle(instance);
    }
    return;
  }
  waiting_.push_back(instance);
  wait_on(instance);
}

void PipeServer::close() {
  if (closed_) {
    return;
  }
  closed_ = true;
  for (const HANDLE instance : waiting_) {
    CancelIoEx(instance, nullptr);
    CloseHandle(instance);
  }
  waiting_.clear();
}

std::variant<std::shared_ptr<PipeStream>, Failure> connect_pipe(
    const std::wstring& name) {
  const HANDLE handle =
      CreateFileW(name.c_str(), GENERIC_READ, 0, nullptr, OPEN_EXISTING,
                  FILE_FLAG_OVERLAPPED, nullptr);
  if (handle == INVALID_HANDLE_VALUE) {
    return system_failure(GetLastError(), "connect");
  }
  if (!loop().attach(handle)) {
    const DWORD error = GetLastError();
    CloseHandle(handle);
    return system_failure(error, "connect");
  }
  return std::make_shared<PipeStream>(handle);
}

}  // namespace feq::io
