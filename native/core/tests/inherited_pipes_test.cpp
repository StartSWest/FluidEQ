/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * No helper keeps somebody else's pipe alive (`common/inherited_pipes.h`).
 *
 * Each real helper is started as Node starts one: every inheritable handle of
 * the starter's goes with it, and among them here is one end of a pipe that is
 * none of its business, as Chromium's is in FluidEQ's main. The starter then
 * closes its own copy of that end and reads the other: the read ends, the pipe
 * broken, once the helper has let go, and never while it has not.
 *
 *   fluideq-inherited-pipes-test <helper.exe> [arguments, "@pid" for this process]
 *   fluideq-inherited-pipes-test            the control, on this program itself
 *
 * The control: a child that lets nothing go does keep the pipe, seen after it
 * has said it is up. Without that, "the pipe broke" would say nothing. The same
 * child then lets go when told, and still hears and speaks on its own three.
 *
 * A helper that keeps the pipe leaves the read waiting: the test's own TIMEOUT
 * is what fails it. One that ended by itself also lets go, and proves nothing:
 * that is 77, which only the helpers Windows can turn away have as skipped (a
 * build server has no media sessions and no output).
 */

#include "../../common/inherited_pipes.h"

#include <cstdio>
#include <string>

namespace {

constexpr int kEnded = 77;

int failures = 0;

void check(bool ok, const char* what) {
  std::printf("%s %s\n", ok ? "ok  " : "FAIL", what);
  if (!ok) {
    ++failures;
  }
}

struct Pipe {
  HANDLE read = nullptr;
  HANDLE write = nullptr;
};

/** Both ends private but the one named, which any child started takes along. */
Pipe pipe_with_inheritable(bool write_end) {
  Pipe pipe;
  if (CreatePipe(&pipe.read, &pipe.write, nullptr, 0) == FALSE ||
      SetHandleInformation(write_end ? pipe.write : pipe.read,
                           HANDLE_FLAG_INHERIT, HANDLE_FLAG_INHERIT) == FALSE) {
    std::printf("FAIL no pipe: %lu\n", GetLastError());
    ExitProcess(1);
  }
  return pipe;
}

class Child {
 public:
  explicit Child(std::wstring command) {
    Pipe in = pipe_with_inheritable(false);
    Pipe out = pipe_with_inheritable(true);
    Pipe foreign = pipe_with_inheritable(true);
    STARTUPINFOW startup{};
    startup.cb = sizeof(startup);
    startup.dwFlags = STARTF_USESTDHANDLES;
    startup.hStdInput = in.read;
    startup.hStdOutput = out.write;
    startup.hStdError = out.write;
    started = CreateProcessW(nullptr, command.data(), nullptr, nullptr, TRUE,
                             CREATE_NO_WINDOW, nullptr, nullptr, &startup,
                             &process_) != FALSE;
    CloseHandle(in.read);
    CloseHandle(out.write);
    CloseHandle(foreign.write);
    input_ = in.write;
    output_ = out.read;
    foreign_ = foreign.read;
  }
  ~Child() {
    CloseHandle(input_);
    if (started) {
      TerminateProcess(process_.hProcess, 0);
      WaitForSingleObject(process_.hProcess, INFINITE);
      CloseHandle(process_.hThread);
      CloseHandle(process_.hProcess);
    }
    CloseHandle(output_);
    CloseHandle(foreign_);
  }
  Child(const Child&) = delete;
  Child& operator=(const Child&) = delete;

  /** Waits for the last holder of the foreign end to let go of it. */
  bool foreign_breaks() const {
    char byte = 0;
    DWORD count = 0;
    return ReadFile(foreign_, &byte, 1, &count, nullptr) == FALSE &&
           GetLastError() == ERROR_BROKEN_PIPE;
  }
  bool foreign_is_held() const {
    return PeekNamedPipe(foreign_, nullptr, 0, nullptr, nullptr, nullptr) != FALSE;
  }
  bool runs() const {
    return WaitForSingleObject(process_.hProcess, 0) == WAIT_TIMEOUT;
  }
  char hear() const {
    char byte = 0;
    DWORD count = 0;
    return ReadFile(output_, &byte, 1, &count, nullptr) != FALSE && count == 1
               ? byte
               : '\0';
  }
  void tell(char byte) const {
    DWORD count = 0;
    WriteFile(input_, &byte, 1, &count, nullptr);
  }

  bool started = false;

 private:
  PROCESS_INFORMATION process_{};
  HANDLE input_ = nullptr;
  HANDLE output_ = nullptr;
  HANDLE foreign_ = nullptr;
};

/** The control's child: says it is up, lets go when told, says it again. */
int keeps_until_told() {
  const HANDLE input = GetStdHandle(STD_INPUT_HANDLE);
  const HANDLE output = GetStdHandle(STD_OUTPUT_HANDLE);
  char byte = 'a';
  DWORD count = 0;
  WriteFile(output, &byte, 1, &count, nullptr);
  ReadFile(input, &byte, 1, &count, nullptr);
  feq::close_inherited_pipes();
  byte = 'b';
  WriteFile(output, &byte, 1, &count, nullptr);
  ReadFile(input, &byte, 1, &count, nullptr);
  return 0;
}

std::wstring quoted(const std::wstring& text) { return L"\"" + text + L"\""; }

void control(const wchar_t* self) {
  const Child child(quoted(self) + L" --keep");
  check(child.started && child.hear() == 'a', "the control's child is up");
  check(child.foreign_is_held(), "a child that lets nothing go keeps the pipe");
  child.tell('x');
  check(child.foreign_breaks(), "and it breaks once the child lets go");
  check(child.hear() == 'b' && child.runs(), "whose own pipes still work");
}

/** Whether the helper was still there to be judged. */
bool helper(int argc, wchar_t** argv) {
  std::wstring command = quoted(argv[1]);
  for (int at = 2; at < argc; ++at) {
    const std::wstring argument = argv[at];
    command += L" " + (argument == L"@pid" ? std::to_wstring(GetCurrentProcessId())
                                           : argument);
  }
  const Child child(command);
  check(child.started, "the helper starts");
  if (!child.started) {
    return true;
  }
  check(child.foreign_breaks(), "it lets go of a pipe that is not its own");
  if (!child.runs()) {
    std::printf("the helper ended by itself, so this says nothing\n");
    return false;
  }
  return true;
}

}  // namespace

int wmain(int argc, wchar_t** argv) {
  if (argc == 2 && std::wstring(argv[1]) == L"--keep") {
    return keeps_until_told();
  }
  if (argc == 1) {
    control(argv[0]);
  } else if (!helper(argc, argv)) {
    return kEnded;
  }
  return failures == 0 ? 0 : 1;
}
