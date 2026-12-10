// saferun [--tree] <exe> [args...]
//
// Runs a native test as this process's debuggee, so a crash is reported here
// and never reaches the just-in-time debugger registered on the machine
// (a crashing test once put "Choose Just-In-Time Debugger" on its user's screen).
// SetErrorMode and job flags do not cover fail-fast crashes; being the
// debugger does.
//
//   --tree  also debug every process the test starts (a script that runs the
//           engine tools, the DSP receipts): a crash in any of them is caught.
//
// Below-normal priority (children inherit it); the debug heap is off so
// timings match a bare run. Exit code: the test's own, or 0xC0DE0001 when a
// process crashed (its exception code is printed).
#define WIN32_LEAN_AND_MEAN
#include <windows.h>

#include <cstdio>
#include <cwchar>
#include <map>
#include <string>

int wmain(int argc, wchar_t** argv) {
  int first = 1;
  bool tree = false;
  if (argc > 1 && std::wcscmp(argv[1], L"--tree") == 0) {
    tree = true;
    first = 2;
  }
  if (argc <= first) {
    std::fwprintf(stderr, L"usage: saferun [--tree] <exe> [args...]\n");
    return 2;
  }
  std::wstring line;
  for (int i = first; i < argc; ++i) {
    if (i > first) line += L' ';
    line += L'"';
    line += argv[i];
    line += L'"';
  }
  SetEnvironmentVariableW(L"_NO_DEBUG_HEAP", L"1");
  STARTUPINFOW startup{};
  startup.cb = sizeof(startup);
  PROCESS_INFORMATION process{};
  const DWORD flags = (tree ? DEBUG_PROCESS : DEBUG_ONLY_THIS_PROCESS) | BELOW_NORMAL_PRIORITY_CLASS;
  if (!CreateProcessW(nullptr, line.data(), nullptr, nullptr, TRUE, flags, nullptr, nullptr, &startup,
                      &process)) {
    std::fwprintf(stderr, L"saferun: cannot start (%lu)\n", GetLastError());
    return 2;
  }
  std::map<DWORD, HANDLE> debuggees;  // pid -> process handle the debugger was given
  DWORD exit_code = 1;
  bool crashed = false;
  bool running = true;
  while (running) {
    DEBUG_EVENT event{};
    if (!WaitForDebugEvent(&event, INFINITE)) break;
    DWORD status = DBG_CONTINUE;
    switch (event.dwDebugEventCode) {
      case CREATE_PROCESS_DEBUG_EVENT:
        if (event.u.CreateProcessInfo.hFile != nullptr) CloseHandle(event.u.CreateProcessInfo.hFile);
        debuggees[event.dwProcessId] = event.u.CreateProcessInfo.hProcess;
        break;
      case LOAD_DLL_DEBUG_EVENT:
        if (event.u.LoadDll.hFile != nullptr) CloseHandle(event.u.LoadDll.hFile);
        break;
      case EXCEPTION_DEBUG_EVENT: {
        const EXCEPTION_RECORD& record = event.u.Exception.ExceptionRecord;
        if (record.ExceptionCode == EXCEPTION_BREAKPOINT || record.ExceptionCode == 0x4000001F /* WOW64 */) {
          break;  // each process's loader breakpoint
        }
        if (event.u.Exception.dwFirstChance != 0) {
          status = DBG_EXCEPTION_NOT_HANDLED;  // let the process's own handlers run first
          break;
        }
        std::fwprintf(stderr, L"saferun: process %lu crashed with 0x%08lX\n", event.dwProcessId,
                      record.ExceptionCode);
        crashed = true;
        auto found = debuggees.find(event.dwProcessId);
        TerminateProcess(found != debuggees.end() ? found->second : process.hProcess, 0xC0DE0001);
        break;
      }
      case EXIT_PROCESS_DEBUG_EVENT:
        debuggees.erase(event.dwProcessId);
        if (event.dwProcessId == process.dwProcessId) {
          exit_code = event.u.ExitProcess.dwExitCode;
          running = false;
        }
        break;
      default:
        break;
    }
    ContinueDebugEvent(event.dwProcessId, event.dwThreadId, status);
  }
  CloseHandle(process.hThread);
  CloseHandle(process.hProcess);
  return crashed ? static_cast<int>(0xC0DE0001) : static_cast<int>(exit_code);
}
