/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The effect's log, as the Mac engine has one.
 *
 * The Windows effect appends to `engine.log` through Win32, from inside
 * somebody else's process. This engine is a child of FluidEQ, which reads
 * its standard error into the app's own log, so a line is written there.
 * The effect's sources compiled here unchanged (`CMakeLists.txt`) include
 * "log.h" and find this in its place: the same two names, and nothing of
 * Windows behind them.
 */
#ifndef FLUIDEQ_MAC_ENGINE_MAC_EFFECT_LOG_H
#define FLUIDEQ_MAC_ENGINE_MAC_EFFECT_LOG_H

#include <string>
#include <string_view>

namespace fluideq_engine {

class Log {
 public:
  /** One line to the app's log. Never throws, never fails loudly. */
  void write(std::string_view message) noexcept;
};

/** Wide text as UTF-8; on a Mac a wide character is one code point. */
std::string to_utf8(const std::wstring& text);

}  // namespace fluideq_engine

#endif  // FLUIDEQ_MAC_ENGINE_MAC_EFFECT_LOG_H
