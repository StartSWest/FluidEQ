/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

// FluidEQ-Core: what FluidEQ's sound depends on from the moment FluidEQ
// starts to the moment it ends, in a program of its own (`core_host.h`), so
// none of it lives in a window or changes hands when one is put away.
//
// Main starts it with `--key <key>`, which names this install's core,
// `--main <pid>`, its own process, and `--owner-pipe <name>` when the core
// is to hold the engine's line. It prints `ready` on its standard output
// once main can connect, and main speaks to it on
// `\\.\pipe\FluidEQ-Core-<key>`.
//
// One core to a main. A core started while the one before it is still on
// its way out waits for it to go, then serves in its place; if its own main
// ends first it ends too, having served nothing.
//
// Two threads: the window's, which hears the session end, and the loop's,
// which owns both pipes.

#ifndef NOMINMAX
#define NOMINMAX
#endif
#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#include <windows.h>
#include <shellapi.h>

#include <future>
#include <string>
#include <thread>

#include "../../common/inherited_pipes.h"
#include "core_host.h"
#include "session_window.h"

namespace {

namespace io = feq::io;
namespace core = feq::core;

constexpr int kExitUsage = 1;
constexpr int kExitCannotServe = 3;

struct Arguments {
  std::wstring key;
  std::wstring owner_pipe;
  DWORD main_pid = 0;
};

/** A key names a kernel object and a pipe: letters, digits and dashes only. */
bool is_key(const std::wstring& key) {
  if (key.empty() || key.size() > 64) {
    return false;
  }
  for (const wchar_t c : key) {
    const bool allowed = (c >= L'a' && c <= L'z') || (c >= L'A' && c <= L'Z') ||
                         (c >= L'0' && c <= L'9') || c == L'-';
    if (!allowed) {
      return false;
    }
  }
  return true;
}

/** A process id as main prints it: digits alone, and not nothing. */
DWORD pid_from(const std::wstring& text) {
  if (text.empty() || text.size() > 10) {
    return 0;
  }
  unsigned long long value = 0;
  for (const wchar_t c : text) {
    if (c < L'0' || c > L'9') {
      return 0;
    }
    value = value * 10 + static_cast<unsigned long long>(c - L'0');
  }
  return value > MAXDWORD ? 0 : static_cast<DWORD>(value);
}

bool read_arguments(Arguments* out) {
  int count = 0;
  LPWSTR* values = CommandLineToArgvW(GetCommandLineW(), &count);
  if (values == nullptr) {
    return false;
  }
  for (int at = 1; at + 1 < count; at += 2) {
    const std::wstring name = values[at];
    if (name == L"--key") {
      out->key = values[at + 1];
    } else if (name == L"--owner-pipe") {
      out->owner_pipe = values[at + 1];
    } else if (name == L"--main") {
      out->main_pid = pid_from(values[at + 1]);
    }
  }
  LocalFree(values);
  return is_key(out->key) && out->main_pid != 0;
}

/** The one line main waits for. Nothing to say it to when run by hand. */
void say_ready() {
  const HANDLE output = GetStdHandle(STD_OUTPUT_HANDLE);
  if (output == nullptr || output == INVALID_HANDLE_VALUE) {
    return;
  }
  constexpr char kReady[] = "ready\n";
  DWORD written = 0;
  WriteFile(output, kReady, sizeof(kReady) - 1, &written, nullptr);
  FlushFileBuffers(output);
}

class Handle {
 public:
  explicit Handle(HANDLE handle) : handle_(handle) {}
  ~Handle() {
    if (handle_ != nullptr) {
      CloseHandle(handle_);
    }
  }
  Handle(const Handle&) = delete;
  Handle& operator=(const Handle&) = delete;
  HANDLE get() const { return handle_; }

 private:
  HANDLE handle_;
};

/** Main's process ending, told to the loop once. */
struct MainWatch {
  io::Loop* loop = nullptr;
  std::shared_ptr<core::CoreHost>* host = nullptr;
};

void CALLBACK main_process_ended(PVOID context, BOOLEAN) {
  const auto* watch = static_cast<const MainWatch*>(context);
  std::shared_ptr<core::CoreHost>* host = watch->host;
  watch->loop->post([host] {
    if (*host) {
      (*host)->main_ended();
    }
  });
}

}  // namespace

int WINAPI wWinMain(HINSTANCE instance, HINSTANCE, PWSTR, int) {
  feq::close_inherited_pipes();
  Arguments arguments;
  if (!read_arguments(&arguments)) {
    return kExitUsage;
  }

  // The FluidEQ this core is for. One that has already ended has nothing
  // for a core to hold.
  const Handle main_process(
      OpenProcess(SYNCHRONIZE, FALSE, arguments.main_pid));
  // Local\: the core belongs to the signed-in session FluidEQ runs in.
  const Handle only(CreateMutexW(
      nullptr, FALSE, (L"Local\\FluidEQ-Core-" + arguments.key).c_str()));
  if (main_process.get() == nullptr || only.get() == nullptr) {
    return kExitCannotServe;
  }
  // Until the core before this one has gone, or this one's main has.
  const HANDLE either[] = {only.get(), main_process.get()};
  const DWORD waited = WaitForMultipleObjects(2, either, FALSE, INFINITE);
  if (waited != WAIT_OBJECT_0 && waited != WAIT_ABANDONED_0) {
    return kExitCannotServe;
  }

  io::Loop loop;
  io::set_loop(&loop);
  const auto duty = std::make_shared<core::QuitDuty>();
  std::shared_ptr<core::CoreHost> host;

  auto window = core::SessionWindow::create(
      instance,
      [&duty] {
        duty->carry_out(
            [](const core::QuitRecipe& recipe) { core::apply_recipe(recipe); });
      },
      // Windows tells the window's thread of a press; main is told on the
      // loop's, where its link is written.
      [&loop, &host](const std::string& name) {
        loop.post([&host, name] {
          if (host) {
            host->key_pressed(name);
          }
        });
      });
  if (!window) {
    ReleaseMutex(only.get());
    return kExitCannotServe;
  }

  std::promise<bool> serving;
  std::future<bool> served = serving.get_future();
  std::thread pipes([&] {
    auto started = core::CoreHost::start(
        L"\\\\.\\pipe\\FluidEQ-Core-" + arguments.key, arguments.owner_pipe,
        duty,
        core::HostParts{
            [&window, &loop] {
              window->close();
              loop.stop(0);
            },
            [](const core::QuitRecipe& recipe) { core::apply_recipe(recipe); },
            [&window](const core::KeyAsk& ask) {
              return window->hold_key(ask);
            }});
    if (started.index() == 1) {
      serving.set_value(false);
      return;
    }
    host = std::get<0>(started);
    serving.set_value(true);
    loop.run();
    host.reset();
  });

  if (!served.get()) {
    pipes.join();
    window.reset();
    ReleaseMutex(only.get());
    return kExitCannotServe;
  }

  // From here main ending is heard even if it never connects: a core left
  // holding the engine's line for a FluidEQ that is gone would keep an EQ
  // on every output with nothing to take it off.
  MainWatch watch{&loop, &host};
  HANDLE wait = nullptr;
  if (RegisterWaitForSingleObject(&wait, main_process.get(), &main_process_ended,
                                  &watch, INFINITE, WT_EXECUTEONLYONCE) == FALSE) {
    wait = nullptr;
    loop.post([&host] {
      if (host) {
        host->main_ended();
      }
    });
  }
  say_ready();

  MSG message{};
  while (GetMessageW(&message, nullptr, 0, 0) > 0) {
    TranslateMessage(&message);
    DispatchMessageW(&message);
  }
  if (wait != nullptr) {
    // Waits for a callback already running, so `watch` can go.
    UnregisterWaitEx(wait, INVALID_HANDLE_VALUE);
  }
  // The window ends only after the loop was told to, but a loop left
  // running would hold the join for ever.
  loop.post([&loop] { loop.stop(0); });
  pipes.join();
  window.reset();
  // Last: a core started meanwhile serves the pipes this one has let go of.
  ReleaseMutex(only.get());
  return 0;
}
