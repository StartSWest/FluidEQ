/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "mac_effect_log.h"

#include <cstdint>
#include <cstdio>

namespace fluideq_engine {

void Log::write(std::string_view message) noexcept {
  // The prefix every other line of this process carries, so the app's log
  // reads as one voice.
  std::fprintf(stderr, "FluidEQ-Engine: %.*s\n",
               static_cast<int>(message.size()), message.data());
  std::fflush(stderr);
}

std::string to_utf8(const std::wstring& text) {
  std::string out;
  out.reserve(text.size());
  for (const wchar_t wide : text) {
    const auto code = static_cast<uint32_t>(wide);
    if (code < 0x80u) {
      out.push_back(static_cast<char>(code));
    } else if (code < 0x800u) {
      out.push_back(static_cast<char>(0xC0u | (code >> 6)));
      out.push_back(static_cast<char>(0x80u | (code & 0x3Fu)));
    } else if (code < 0x10000u) {
      out.push_back(static_cast<char>(0xE0u | (code >> 12)));
      out.push_back(static_cast<char>(0x80u | ((code >> 6) & 0x3Fu)));
      out.push_back(static_cast<char>(0x80u | (code & 0x3Fu)));
    } else if (code <= 0x10FFFFu) {
      out.push_back(static_cast<char>(0xF0u | (code >> 18)));
      out.push_back(static_cast<char>(0x80u | ((code >> 12) & 0x3Fu)));
      out.push_back(static_cast<char>(0x80u | ((code >> 6) & 0x3Fu)));
      out.push_back(static_cast<char>(0x80u | (code & 0x3Fu)));
    }
    // Past U+10FFFF is not a character, and is left out.
  }
  return out;
}

}  // namespace fluideq_engine
