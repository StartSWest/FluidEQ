/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#pragma once

/**
 * A key held system-wide for FluidEQ, by a name: the on/off key.
 *
 * Main says which key, in the numbers Windows knows a key by
 * (`common/engineKey.ts` turns the listener's choice into them, and its
 * test holds the two sides to the same table); the core holds it for as
 * long as FluidEQ runs, whatever its window is doing, and says when it is
 * pressed. Electron held it before, for a window, and the press went to
 * that window to be acted on: a key that did nothing while the window was
 * reloading, hung or gone.
 *
 * What may be held is decided here a second time, and not taken on main's
 * word: a key held system-wide is taken from every other program, and this
 * pipe must never be a way to take the keys somebody types with.
 */

#include <optional>
#include <string>

#include "json.h"

namespace feq::core {

/** Windows' own bits for the keys held down with a key (`RegisterHotKey`). */
constexpr unsigned kKeyAlt = 0x0001;
constexpr unsigned kKeyControl = 0x0002;
constexpr unsigned kKeyShift = 0x0004;
constexpr unsigned kKeyWin = 0x0008;

struct KeyAsk {
  std::string name;
  /** `kKeyAlt | kKeyControl | kKeyShift | kKeyWin`, any of them. */
  unsigned modifiers = 0;
  /** A virtual-key code; 0 lets the key of this name go. */
  unsigned key = 0;
};

/** A name a key is held under: one to sixteen lowercase letters. */
bool is_key_name(const std::string& name);

/**
 * Whether this key may be held system-wide, by the rule the window offers
 * keys by (`engineKeyProblem`): a letter, a digit or F1 to F24; a letter
 * or digit never alone or with Shift alone (that is typing), and never
 * with Control and Alt together (that is AltGr, which types the euro sign
 * and the brackets on half the keyboards of Europe); F1 to F12 never
 * alone or with Shift alone, F13 to F24 as they come.
 */
bool may_hold(unsigned modifiers, unsigned key);

/**
 * `{"type":"key","name":...,"modifiers":...,"key":...}` as main sends it.
 * Nothing when the message is not one, or names no key, or asks for one
 * that may not be held: main is then told nothing was held.
 */
std::optional<KeyAsk> parse_key(const json::Value& message);

/** The name in a message of this type, whatever else it holds; else empty. */
std::string key_name_of(const json::Value& message);

}  // namespace feq::core
