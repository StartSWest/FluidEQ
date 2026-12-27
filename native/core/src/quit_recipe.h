/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#pragma once

/**
 * What taking FluidEQ's sound off every output is, as data: main's own quit
 * (`engineQuitReset.ts`) handed over, so the core can do it with nobody left
 * to ask. A crash and End task run none of main's code, and Windows ending
 * the session may never reach a window that is not there.
 */

#include <optional>
#include <string>
#include <string_view>
#include <vector>

#include "json.h"

namespace feq::core {

/**
 * `resetEngineForQuit` as data: the engine root that means "nothing to do",
 * and the files a quit takes away, by name, and every per-output file whose
 * name is one of `remove_prefixes` and a canonical endpoint GUID
 * (`isOutputConfigFileName`).
 */
struct QuitRecipe {
  std::wstring config_dir;
  std::wstring root_name;
  std::string root_text;
  std::vector<std::wstring> remove_names;
  std::vector<std::wstring> remove_prefixes;
};

/**
 * A `recipe` message: the recipe from now on, or none while main has
 * written no engine folder yet, and then a quit has nothing to undo.
 */
struct RecipeMessage {
  std::optional<QuitRecipe> recipe;
};

/** A `recipe` message from main; nothing for one that is not. */
std::optional<RecipeMessage> parse_recipe(const json::Value& message);

/** `isOutputConfigFileName` for one of the recipe's prefixes. */
bool is_output_file(std::wstring_view name,
                    const std::vector<std::wstring>& prefixes);

/** Every file in `config_dir` the recipe takes away, as full paths. */
std::vector<std::wstring> files_to_remove(const QuitRecipe& recipe);

/**
 * Writes the root (through a file beside it and a rename, so the engine
 * never reads half of one) and removes the files. Each failure is reported
 * and the rest carry on; true when nothing failed.
 */
bool apply_recipe(const QuitRecipe& recipe,
                  std::vector<std::string>* failures = nullptr);

/** UTF-8 to UTF-16, and back, for what the wire carries. */
std::wstring wide(std::string_view text);
std::string narrow(std::wstring_view text);

}  // namespace feq::core
