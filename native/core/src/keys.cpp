/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "keys.h"

#include <cmath>

namespace feq::core {
namespace {

constexpr unsigned kEveryModifier = kKeyAlt | kKeyControl | kKeyShift | kKeyWin;

// Windows' virtual-key codes: the digits and the letters are their own
// ASCII, the function keys run on from VK_F1.
constexpr unsigned kDigit0 = 0x30;
constexpr unsigned kDigit9 = 0x39;
constexpr unsigned kLetterA = 0x41;
constexpr unsigned kLetterZ = 0x5A;
constexpr unsigned kF1 = 0x70;
constexpr unsigned kF13 = 0x7C;
constexpr unsigned kF24 = 0x87;

/** A whole number from 0 up to `most`, as JSON holds one; else nothing. */
std::optional<unsigned> whole_at(const json::Value& record,
                                 std::string_view key, unsigned most) {
  const json::Value* found = record.get(key);
  if (found == nullptr || !found->is_number()) {
    return std::nullopt;
  }
  const double value = found->as_number();
  if (!(value >= 0.0) || value > static_cast<double>(most) ||
      std::floor(value) != value) {
    return std::nullopt;
  }
  return static_cast<unsigned>(value);
}

bool is_key_message(const json::Value& message) {
  const std::string* type = json::string_at(message, "type");
  return type != nullptr && *type == "key";
}

}  // namespace

bool is_key_name(const std::string& name) {
  if (name.empty() || name.size() > 16) {
    return false;
  }
  for (const char c : name) {
    if (c < 'a' || c > 'z') {
      return false;
    }
  }
  return true;
}

bool may_hold(unsigned modifiers, unsigned key) {
  if ((modifiers & ~kEveryModifier) != 0) {
    return false;
  }
  const bool is_letter_or_digit = (key >= kDigit0 && key <= kDigit9) ||
                                  (key >= kLetterA && key <= kLetterZ);
  const bool is_function_key = key >= kF1 && key <= kF24;
  if (!is_letter_or_digit && !is_function_key) {
    return false;
  }
  const bool is_lone = modifiers == 0 || modifiers == kKeyShift;
  if (is_lone && key < kF13) {
    return false;
  }
  const bool is_alt_gr =
      (modifiers & kKeyControl) != 0 && (modifiers & kKeyAlt) != 0;
  return !(is_letter_or_digit && is_alt_gr);
}

std::string key_name_of(const json::Value& message) {
  if (!is_key_message(message)) {
    return std::string();
  }
  const std::string* name = json::string_at(message, "name");
  return name != nullptr && is_key_name(*name) ? *name : std::string();
}

std::optional<KeyAsk> parse_key(const json::Value& message) {
  KeyAsk ask;
  ask.name = key_name_of(message);
  if (ask.name.empty()) {
    return std::nullopt;
  }
  const auto modifiers = whole_at(message, "modifiers", kEveryModifier);
  const auto key = whole_at(message, "key", 0xFF);
  if (!modifiers || !key) {
    return std::nullopt;
  }
  ask.modifiers = *modifiers;
  ask.key = *key;
  // No key at all lets this name's key go; any other must be one that may
  // be held.
  if (ask.key != 0 && !may_hold(ask.modifiers, ask.key)) {
    return std::nullopt;
  }
  return ask;
}

}  // namespace feq::core
