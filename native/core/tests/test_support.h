/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#pragma once

/** What the core's tests share: the checks, and a folder of their own. */

#ifndef NOMINMAX
#define NOMINMAX
#endif
#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#include <windows.h>

#include <cstdio>
#include <optional>
#include <string>
#include <vector>

namespace feq::core::testing {

inline int g_failures = 0;

inline void check_impl(bool ok, const char* expr, const char* file, int line) {
  if (!ok) {
    std::printf("  FAIL %s:%d: %s\n", file, line, expr);
    ++g_failures;
  }
}

#define CHECK(...) \
  ::feq::core::testing::check_impl((__VA_ARGS__), #__VA_ARGS__, __FILE__, __LINE__)

inline int finished() {
  if (g_failures > 0) {
    std::printf("%d failure(s)\n", g_failures);
    return 1;
  }
  std::printf("all passed\n");
  return 0;
}

/** A folder under the temporary one, emptied and removed when it goes. */
class Folder {
 public:
  Folder() {
    wchar_t temp[MAX_PATH + 1] = {};
    GetTempPathW(MAX_PATH, temp);
    static int made = 0;
    made += 1;
    path_ = std::wstring(temp) + L"fluideq-core-test-" +
            std::to_wstring(GetCurrentProcessId()) + L"-" + std::to_wstring(made);
    CreateDirectoryW(path_.c_str(), nullptr);
  }
  ~Folder() {
    for (const auto& name : names()) {
      DeleteFileW(at(name).c_str());
    }
    RemoveDirectoryW(path_.c_str());
  }
  Folder(const Folder&) = delete;
  Folder& operator=(const Folder&) = delete;

  const std::wstring& path() const { return path_; }
  std::wstring at(const std::wstring& name) const { return path_ + L"\\" + name; }

  void put(const std::wstring& name, const std::string& text) const {
    const HANDLE file = CreateFileW(at(name).c_str(), GENERIC_WRITE, 0, nullptr,
                                    CREATE_ALWAYS, FILE_ATTRIBUTE_NORMAL, nullptr);
    DWORD written = 0;
    WriteFile(file, text.data(), static_cast<DWORD>(text.size()), &written, nullptr);
    CloseHandle(file);
  }

  /** The file's text, or nothing when it is not there. */
  std::optional<std::string> read(const std::wstring& name) const {
    const HANDLE file = CreateFileW(at(name).c_str(), GENERIC_READ, FILE_SHARE_READ,
                                    nullptr, OPEN_EXISTING, 0, nullptr);
    if (file == INVALID_HANDLE_VALUE) {
      return std::nullopt;
    }
    std::string text(static_cast<std::size_t>(GetFileSize(file, nullptr)), '\0');
    DWORD taken = 0;
    ReadFile(file, text.data(), static_cast<DWORD>(text.size()), &taken, nullptr);
    CloseHandle(file);
    text.resize(taken);
    return text;
  }

  bool has(const std::wstring& name) const {
    return GetFileAttributesW(at(name).c_str()) != INVALID_FILE_ATTRIBUTES;
  }

  std::vector<std::wstring> names() const {
    std::vector<std::wstring> out;
    WIN32_FIND_DATAW found{};
    const HANDLE search = FindFirstFileW(at(L"*").c_str(), &found);
    if (search == INVALID_HANDLE_VALUE) {
      return out;
    }
    do {
      if ((found.dwFileAttributes & FILE_ATTRIBUTE_DIRECTORY) == 0) {
        out.emplace_back(found.cFileName);
      }
    } while (FindNextFileW(search, &found) != FALSE);
    FindClose(search);
    return out;
  }

 private:
  std::wstring path_;
};

}  // namespace feq::core::testing
